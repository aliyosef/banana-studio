import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Check, DollarSign, Trash2, BellRing, Send, Download, ImagePlus, Images as ImagesIcon, X, Loader2 } from 'lucide-react';
import { DialogContent, DialogRoot } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Segmented } from '@/components/ui/Segmented';
import { Switch } from '@/components/ui/Switch';
import { useProjectImages, useUploadImage } from '@/lib/hooks/images';
import { fileToBase64, imageExt, isReferenceImage } from '@/lib/file';
import type { GeneratedImage } from '@/lib/types';
import { useAuth } from '@/store/auth';
import {
  PLATFORMS,
  usePostMutations,
  type Campaign,
  type Post,
  type PostStatus,
  type PostResults,
} from '@/lib/hooks/plan';
import { platformLabel, toDatetimeLocal, fromDateInput } from './planShared';
import { cn } from '@/lib/cn';

const STATUSES: PostStatus[] = ['draft', 'scheduled', 'published'];
const METRICS: (keyof PostResults)[] = ['impressions', 'reach', 'likes', 'comments', 'shares', 'clicks', 'spend'];

export function PostDialog({
  projectId,
  post,
  campaigns,
  onClose,
}: {
  projectId: string;
  post: Post | null;
  campaigns: Campaign[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const m = usePostMutations(projectId);
  const { data: images = [] } = useProjectImages(projectId);
  const upload = useUploadImage(projectId);
  const me = useAuth((s) => s.user);

  const [imageId, setImageId] = useState<string | null>(post?.imageId ?? null);
  const [picking, setPicking] = useState(false);
  const [localImg, setLocalImg] = useState<GeneratedImage | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // The single image assigned to this post (from the gallery, or a just-uploaded one).
  const selectedImage: GeneratedImage | null =
    images.find((im) => im.id === imageId) ?? (localImg?.id === imageId ? localImg : null);

  const uploadFile = async (file: File | undefined) => {
    if (!file) return;
    if (!isReferenceImage(file)) {
      toast.error(t('studio.refs.onlyImages'));
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      const img = await upload.mutateAsync({ base64, ext: imageExt(file), prompt: file.name });
      setLocalImg(img);
      setImageId(img.id);
      setPicking(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('studio.refs.uploadFailed'));
    }
  };

  const downloadImage = async () => {
    if (!selectedImage?.url) return;
    try {
      const res = await fetch(selectedImage.url);
      const blob = await res.blob();
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${(title || 'post').replace(/\s+/g, '-')}.png`;
      a.click();
      URL.revokeObjectURL(u);
    } catch {
      toast.error(t('gallery.downloadFailed'));
    }
  };
  const [title, setTitle] = useState(post?.title ?? '');
  const [caption, setCaption] = useState(post?.caption ?? '');
  const [platforms, setPlatforms] = useState<string[]>(post?.platforms ?? []);
  const [campaignId, setCampaignId] = useState<string>(post?.campaignId ?? '');
  const [status, setStatus] = useState<PostStatus>(post?.status ?? 'draft');
  const [scheduledAt, setScheduledAt] = useState(toDatetimeLocal(post?.scheduledAt));
  const [reminderAt, setReminderAt] = useState(toDatetimeLocal(post?.reminderAt));
  const [isPaid, setIsPaid] = useState(post?.isPaid ?? false);
  const [budget, setBudget] = useState(post?.budget != null ? String(post.budget) : '');
  const [results, setResults] = useState<PostResults>(post?.results ?? {});

  const togglePlatform = (p: string) =>
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const save = async () => {
    const patch = {
      imageId: imageId || null,
      campaignId: campaignId || null,
      title,
      caption,
      platforms,
      status,
      isPaid,
      budget: budget ? Number(budget) : null,
      scheduledAt: fromDateInput(scheduledAt),
      reminderAt: fromDateInput(reminderAt),
      results,
    };
    try {
      if (post) await m.update.mutateAsync({ id: post.id, patch });
      else await m.create.mutateAsync(patch);
      toast.success(t('common.saved'));
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('plan.saveFailed'));
    }
  };

  const sendReminder = () => {
    if (!post) return;
    if (!me?.email) {
      toast.error(t('plan.noEmail'));
      return;
    }
    m.remind.mutate(
      { id: post.id, to: me.email },
      {
        onSuccess: () => toast.success(t('plan.reminderSent', { email: me.email })),
        onError: (err) => toast.error(err instanceof Error ? err.message : t('plan.saveFailed')),
      },
    );
  };

  return (
    <DialogRoot open onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="lg" title={post ? t('plan.editPost') : t('plan.newPost')}>
        <div className="flex max-h-[72vh] flex-col gap-5 overflow-y-auto pe-1">
          {/* Image — show ONLY the assigned image (with download + replace),
              or a chooser (upload / pick from gallery) when none is set. */}
          <Field label={t('plan.image')}>
            {selectedImage ? (
              <div className="flex flex-col gap-2.5">
                <div className="relative overflow-hidden rounded-lg border border-border bg-surface-2">
                  {selectedImage.url ? (
                    <img src={selectedImage.url} alt="" className="max-h-64 w-full object-contain" />
                  ) : (
                    <div
                      className="h-40 w-full"
                      style={{ backgroundImage: `linear-gradient(${selectedImage.grad.angle}deg, ${selectedImage.grad.from}, ${selectedImage.grad.to})` }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" iconStart={<Download className="size-3.5" />} onClick={downloadImage} disabled={!selectedImage.url}>
                    {t('plan.downloadImage')}
                  </Button>
                  <Button size="sm" variant="ghost" iconStart={upload.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
                    {t('plan.replaceUpload')}
                  </Button>
                  {images.length > 0 && (
                    <Button size="sm" variant="ghost" iconStart={<ImagesIcon className="size-3.5" />} onClick={() => setPicking((v) => !v)}>
                      {t('plan.replaceGallery')}
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => { setImageId(null); setLocalImg(null); setPicking(false); }}
                    className="ms-auto inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-danger"
                  >
                    <X className="size-3.5" />
                    {t('plan.removeImage')}
                  </button>
                </div>
                {picking && <GalleryGrid images={images} imageId={imageId} onPick={(id) => { setImageId(id); setPicking(false); }} />}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" iconStart={upload.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
                    {t('plan.uploadImage')}
                  </Button>
                  {images.length > 0 && (
                    <Button size="sm" variant="ghost" iconStart={<ImagesIcon className="size-3.5" />} onClick={() => setPicking((v) => !v)}>
                      {t('plan.chooseFromGallery')}
                    </Button>
                  )}
                </div>
                {picking && images.length > 0 && (
                  <GalleryGrid images={images} imageId={imageId} onPick={(id) => { setImageId(id); setPicking(false); }} />
                )}
                {images.length === 0 && !upload.isPending && (
                  <p className="text-xs text-muted">{t('plan.noImages')}</p>
                )}
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif"
              className="hidden"
              onChange={(e) => { void uploadFile(e.target.files?.[0]); e.target.value = ''; }}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('plan.postTitle')}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('plan.postTitlePlaceholder')} />
            </Field>
            <Field label={t('plan.campaign')}>
              <Select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                options={[{ value: '', label: t('plan.noCampaign') }, ...campaigns.map((c) => ({ value: c.id, label: c.name }))]}
              />
            </Field>
          </div>

          <Field label={t('plan.caption')}>
            <Textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} placeholder={t('plan.captionPlaceholder')} />
          </Field>

          {/* Platforms */}
          <Field label={t('plan.platforms')}>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  aria-pressed={platforms.includes(p)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    platforms.includes(p)
                      ? 'border-primary bg-primary-wash text-primary-text'
                      : 'border-border text-muted hover:text-ink',
                  )}
                >
                  {platformLabel(p)}
                </button>
              ))}
            </div>
          </Field>

          {/* Status + schedule */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('plan.col.status')}>
              <Segmented<PostStatus>
                value={status}
                onChange={setStatus}
                ariaLabel={t('plan.col.status')}
                options={STATUSES.map((s) => ({ value: s, label: t(`plan.status.${s}`) }))}
              />
            </Field>
            <Field label={t('plan.scheduleAt')}>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-surface px-2.5 text-sm text-ink outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
              />
            </Field>
          </div>

          {/* Paid */}
          <div className="flex items-center justify-between rounded-lg border border-border p-3">
            <span className="inline-flex items-center gap-2 text-sm text-ink">
              <DollarSign className="size-4 text-warning" />
              {t('plan.paidPromo')}
            </span>
            <div className="flex items-center gap-3">
              {isPaid && (
                <Input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder={t('plan.budget')}
                  className="h-8 w-28"
                />
              )}
              <Switch checked={isPaid} onCheckedChange={setIsPaid} aria-label={t('plan.paidPromo')} />
            </div>
          </div>

          {/* Reminder */}
          <Field
            label={
              <span className="inline-flex items-center gap-1.5">
                <BellRing className="size-3.5" />
                {t('plan.reminder')}
              </span>
            }
          >
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="h-9 flex-1 rounded-md border border-border bg-surface px-2.5 text-sm text-ink outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
              />
              {post && (
                <Button size="sm" variant="secondary" iconStart={<Send className="size-3.5" />} onClick={sendReminder} loading={m.remind.isPending}>
                  {t('plan.remindNow')}
                </Button>
              )}
            </div>
            <p className="mt-1 text-[0.6875rem] text-faint">{t('plan.reminderHint')}</p>
          </Field>

          {/* Results / analytics */}
          <Field label={t('plan.results')}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {METRICS.map((k) => (
                <label key={k} className="flex flex-col gap-1">
                  <span className="text-[0.6875rem] text-muted">{t(`plan.metric.${k}`)}</span>
                  <Input
                    type="number"
                    value={results[k] != null ? String(results[k]) : ''}
                    onChange={(e) =>
                      setResults((r) => ({ ...r, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))
                    }
                    className="h-8"
                  />
                </label>
              ))}
            </div>
          </Field>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
          {post ? (
            <Button
              variant="ghost"
              iconStart={<Trash2 className="size-4" />}
              onClick={() => {
                if (confirm(t('plan.confirmDeletePost'))) {
                  m.remove.mutate(post.id, { onSuccess: onClose });
                }
              }}
            >
              {t('common.remove')}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={save} loading={m.create.isPending || m.update.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}

/**
 * The label was a bare <span>, so every control in this dialog was unnamed.
 * A named group carries the name onto whatever sits inside it, including the
 * chip rows and button clusters a plain <label> can't wrap.
 */
function Field({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-1.5" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="text-xs font-medium text-faint">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Compact gallery grid to pick a replacement image from the project's library. */
function GalleryGrid({
  images,
  imageId,
  onPick,
}: {
  images: GeneratedImage[];
  imageId: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-surface-2/40 p-2 sm:grid-cols-6">
      {images.map((im) => (
        <button
          key={im.id}
          type="button"
          onClick={() => onPick(im.id)}
          className={cn(
            'relative aspect-square overflow-hidden rounded-md border-2 outline-none transition-[border]',
            imageId === im.id ? 'border-primary' : 'border-transparent hover:border-border-strong',
          )}
          style={{
            backgroundImage: im.url ? undefined : `linear-gradient(${im.grad.angle}deg, ${im.grad.from}, ${im.grad.to})`,
          }}
        >
          {im.url && <img src={im.url} alt="" className="h-full w-full object-cover" />}
          {imageId === im.id && (
            <span className="absolute end-1 top-1 grid size-4 place-items-center rounded-full bg-primary text-on-primary">
              <Check className="size-2.5" />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
