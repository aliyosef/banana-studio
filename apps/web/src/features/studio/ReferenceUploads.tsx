import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { useUploadImage } from '@/lib/hooks/images';
import { fileToBase64, imageExt, isReferenceImage } from '@/lib/file';
import { cn } from '@/lib/cn';

export interface RefImage {
  id: string;
  url: string | null;
  name: string;
}

const MAX_REFS = 6;

/**
 * Ad-hoc reference-image uploader for the studio: the user drops/selects their
 * own images, they're stored as GeneratedImages and their ids are attached to
 * the next generation as `referenceImageIds` (so the model edits/uses them).
 */
export function ReferenceUploads({
  projectId,
  refs,
  onChange,
}: {
  projectId: string;
  refs: RefImage[];
  onChange: (next: RefImage[]) => void;
}) {
  const { t } = useTranslation();
  const upload = useUploadImage(projectId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(isReferenceImage);
    if (list.length === 0) {
      toast.error(t('studio.refs.onlyImages'));
      return;
    }
    const room = MAX_REFS - refs.length;
    if (room <= 0) {
      toast.error(t('studio.refs.max', { count: MAX_REFS }));
      return;
    }
    const accepted = list.slice(0, room);
    // Accumulate locally — onChange is async, so re-reading `refs` mid-loop is stale.
    let current = [...refs];
    for (const file of accepted) {
      try {
        const base64 = await fileToBase64(file);
        const img = await upload.mutateAsync({ base64, ext: imageExt(file), prompt: file.name });
        current = [...current, { id: img.id, url: img.url ?? null, name: file.name }];
        onChange(current);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('studio.refs.uploadFailed'));
      }
    }
  };

  const remove = (id: string) => onChange(refs.filter((r) => r.id !== id));

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-xl border border-border bg-surface p-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-faint">
          <ImagePlus className="size-3.5" />
          {t('studio.refs.title')}
        </span>
        <span className="text-[0.6875rem] text-muted">
          {refs.length}/{MAX_REFS}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {refs.map((r) => (
          <div
            key={r.id}
            className="group relative size-16 overflow-hidden rounded-lg border border-border bg-surface-2"
            title={r.name}
          >
            {r.url ? (
              <img src={r.url} alt={r.name} className="h-full w-full object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center text-muted">
                <ImagePlus className="size-5" />
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(r.id)}
              className="absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity hover:bg-danger group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={t('common.remove')}
            >
              <X className="size-3" />
            </button>
          </div>
        ))}

        {refs.length < MAX_REFS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void addFiles(e.dataTransfer.files);
            }}
            disabled={upload.isPending}
            className={cn(
              'grid size-16 place-items-center rounded-lg border border-dashed text-muted transition-colors',
              dragging ? 'border-primary bg-primary-wash text-primary-text' : 'border-border hover:border-border-strong hover:text-ink',
            )}
            aria-label={t('studio.refs.add')}
          >
            {upload.isPending ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          </button>
        )}
      </div>

      <p className="text-[0.6875rem] leading-snug text-muted">{t('studio.refs.hint')}</p>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void addFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
