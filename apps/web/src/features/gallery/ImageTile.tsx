import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  Download,
  Share2,
  MoreHorizontal,
  Check,
  Sparkles,
  X,
  Trash2,
  ArrowUpRightSquare,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';
import type { GeneratedImage } from '@/lib/types';
import { aspectRatio, modelLabel } from '@/lib/catalog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DialogContent, DialogClose, DialogRoot } from '@/components/ui/Dialog';
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/Menu';
import { useDeleteImage, useGenerate } from '@/lib/hooks/images';
import { EDIT_INSTRUCTION } from '@/lib/editInstructions';
import { toastError } from '@/lib/toastError';
import { cn } from '@/lib/cn';

export function ImageTile({
  image,
  onShare,
}: {
  image: GeneratedImage;
  onShare: (img: GeneratedImage) => void;
}) {
  const { t } = useTranslation();
  const ar = image.ratio ?? aspectRatio(image.aspect);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const generate = useGenerate(image.projectId);
  const deleteImage = useDeleteImage();

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!image.url) {
      toast.error(t('gallery.downloadUnavailable'));
      return;
    }
    try {
      const res = await fetch(image.url);
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const ext = (image.url.split('.').pop() ?? 'png').split('?')[0];
      const a = document.createElement('a');
      a.href = href;
      a.download = `banana-studio-${image.id}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
      toast.success(t('gallery.downloadStarted'));
    } catch {
      toast.error(t('gallery.downloadFailed'));
    }
  };

  /**
   * Variations and upscales are ordinary generations with this image attached
   * as the reference input — the same path the canvas edit nodes take.
   */
  const runDerived = (op: 'variation' | 'upscale') => {
    const toastId = toast.loading(
      t(op === 'variation' ? 'gallery.variationRunning' : 'gallery.upscaleRunning'),
    );
    generate.mutate(
      {
        prompt: EDIT_INSTRUCTION[op](''),
        model: image.model,
        tier: image.tier,
        count: 1,
        referenceImageIds: [image.id],
        ...(op === 'upscale' ? { resolution: '4K' } : {}),
      },
      {
        onSuccess: () =>
          toast.success(
            t(op === 'variation' ? 'gallery.variationDone' : 'gallery.upscaleDone'),
            { id: toastId },
          ),
        onError: (err) => {
          toast.dismiss(toastId);
          toastError(err, 'studio.error');
        },
      },
    );
  };

  const remove = () => {
    deleteImage.mutate(image.id, {
      onSuccess: () => {
        toast.success(t('gallery.deleted'));
        setConfirmDelete(false);
      },
      onError: (err) => toastError(err),
    });
  };

  return (
    <figure className="group relative overflow-hidden rounded-lg border border-border bg-surface">
      <div
        className={cn('relative w-full', image.url && 'cursor-zoom-in')}
        role={image.url ? 'button' : undefined}
        tabIndex={image.url ? 0 : undefined}
        onClick={() => image.url && setPreview(true)}
        onKeyDown={(e) => {
          if (image.url && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setPreview(true);
          }
        }}
        style={{
          aspectRatio: `${ar.w} / ${ar.h}`,
          backgroundImage: `linear-gradient(${image.grad.angle}deg, ${image.grad.from}, ${image.grad.to})`,
        }}
      >
        {image.url ? (
          <img
            src={image.url}
            alt={image.prompt}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          /* gentle texture so flat gradients read as photographic fields */
          <div className="absolute inset-0 opacity-40 mix-blend-soft-light surface-grid" />
        )}

        {/* A gradient is not a render. Mark it, or an operator with no API key
            scrolls a gallery of placeholders believing the model produced them. */}
        {image.placeholder && (
          <div className="absolute inset-inline-end-2 top-2">
            <Badge tone="warning" icon={<KeyRound className="size-3" />}>
              {t('gallery.placeholder')}
            </Badge>
          </div>
        )}

        {image.shared && (
          <div className="absolute inset-inline-start-2 top-2">
            <Badge tone="accent" icon={<Check className="size-3" />}>
              {t('gallery.shared')}
            </Badge>
          </div>
        )}

        {/* hover overlay */}
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/65 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <p className="line-clamp-2 text-xs leading-relaxed text-white/90">{image.prompt}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[0.6875rem] font-medium text-white backdrop-blur-sm">
              <Sparkles className="size-3" />
              {modelLabel(image.model, t)}
            </span>
            <div className="flex items-center gap-1">
              <TileAction
                label={t('gallery.share')}
                onClick={(e) => {
                  e.stopPropagation();
                  onShare(image);
                }}
                icon={<Share2 className="size-4" />}
              />
              <TileAction
                label={t('gallery.download')}
                onClick={handleDownload}
                icon={<Download className="size-4" />}
              />
              <MenuRoot>
                <MenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="grid size-8 place-items-center rounded-md bg-white/15 text-white outline-none backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/60"
                    aria-label={t('common.more')}
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                </MenuTrigger>
                <MenuContent>
                  <MenuItem
                    icon={<Sparkles className="size-4" />}
                    onSelect={() => runDerived('variation')}
                  >
                    {t('studio.tile.variations')}
                  </MenuItem>
                  <MenuItem
                    icon={<ArrowUpRightSquare className="size-4" />}
                    onSelect={() => runDerived('upscale')}
                  >
                    {t('studio.tile.upscale')}
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem
                    tone="danger"
                    icon={<Trash2 className="size-4" />}
                    onSelect={() => setConfirmDelete(true)}
                  >
                    {t('studio.tile.delete')}
                  </MenuItem>
                </MenuContent>
              </MenuRoot>
            </div>
          </div>
        </div>
      </div>

      <DialogRoot open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent
          size="sm"
          title={t('gallery.deleteConfirm.title')}
          description={t('gallery.deleteConfirm.body')}
        >
          <div className="mt-2 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary">{t('common.cancel')}</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={deleteImage.isPending}
              iconStart={<Trash2 className="size-4" />}
              onClick={remove}
            >
              {t('common.delete')}
            </Button>
          </div>
        </DialogContent>
      </DialogRoot>

      {preview && image.url && (
        <Lightbox url={image.url} alt={image.prompt} onClose={() => setPreview(false)} />
      )}
    </figure>
  );
}

/**
 * Full-bleed image preview. Hand-rolled rather than a Radix dialog so the image
 * can sit on the backdrop with no chrome — which means the focus trap, the
 * Escape handler and focus restoration are this component's job.
 */
function Lightbox({ url, alt, onClose }: { url: string; alt: string; onClose: () => void }) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      // Only the close button is focusable inside, so keep Tab on it.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={panelRef}
      className="fixed inset-0 z-[var(--z-modal)] grid place-items-center bg-black/85 p-4 backdrop-blur-sm animate-[fade-in_150ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
    >
      <img
        src={url}
        alt={alt}
        className="max-h-[92vh] max-w-[92vw] rounded-xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
        onClick={(e) => e.stopPropagation()}
      />
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label={t('gallery.closePreview')}
        className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white outline-none backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <X className="size-5" />
      </button>
    </div>,
    document.body,
  );
}

function TileAction({
  label,
  onClick,
  icon,
}: {
  label: string;
  onClick: (e: React.MouseEvent) => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'grid size-8 place-items-center rounded-md bg-white/15 text-white outline-none backdrop-blur-sm',
        'transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/60',
      )}
    >
      {icon}
    </button>
  );
}
