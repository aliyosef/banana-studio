import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Check, Link2, Link2Off, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DialogContent, DialogRoot } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useShareImage, useUnshareImage } from '@/lib/hooks/images';
import { toastError } from '@/lib/toastError';
import type { GeneratedImage } from '@/lib/types';

type Expiry = 'never' | '7d' | '30d';

const EXPIRY_DAYS: Record<Expiry, number | undefined> = {
  never: undefined,
  '7d': 7,
  '30d': 30,
};

/** Public URL for a server-issued share token. */
function shareUrl(token: string): string {
  return `${window.location.origin}/s/${token}`;
}

export function ShareDialog({
  image,
  onOpenChange,
}: {
  image: GeneratedImage | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const share = useShareImage();
  const unshare = useUnshareImage();
  const [token, setToken] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<Expiry>('never');
  const [copied, setCopied] = useState(false);
  // The token is minted per (image, expiry); this tracks what we already asked
  // for so re-renders don't create a new link on every keystroke elsewhere.
  const requestedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!image) {
      requestedRef.current = null;
      setToken(null);
      setExpiry('never');
      setCopied(false);
      return;
    }
    const key = `${image.id}:${expiry}`;
    if (requestedRef.current === key) return;
    requestedRef.current = key;
    setToken(null);
    setCopied(false);
    share.mutate(
      { id: image.id, expiresInDays: EXPIRY_DAYS[expiry] },
      {
        onSuccess: (res) => setToken(res.token),
        onError: (err) => {
          requestedRef.current = null; // allow a retry when the user changes expiry
          toastError(err, 'gallery.shareFailed');
        },
      },
    );
    // `share` is a stable mutation object; re-running on it would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, expiry]);

  const link = token ? shareUrl(token) : '';

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
    } catch (err) {
      // Never claim success we didn't achieve — the link stays selectable.
      toastError(err, 'gallery.copyFailed');
      return;
    }
    setCopied(true);
    toast.success(t('gallery.linkCopied'));
    setTimeout(() => setCopied(false), 1600);
  };

  const revoke = () => {
    if (!image) return;
    unshare.mutate(image.id, {
      onSuccess: () => {
        toast.success(t('gallery.unshared'));
        onOpenChange(false);
      },
      onError: (err) => toastError(err, 'gallery.unshareFailed'),
    });
  };

  return (
    <DialogRoot open={!!image} onOpenChange={onOpenChange}>
      {image && (
        <DialogContent title={t('gallery.shareTitle')} description={t('gallery.shareBody')}>
          <div
            className="mb-4 aspect-[3/2] w-full overflow-hidden rounded-lg border border-border"
            style={{
              backgroundImage: `linear-gradient(${image.grad.angle}deg, ${image.grad.from}, ${image.grad.to})`,
            }}
          >
            {image.url && (
              <img src={image.url} alt={image.prompt} className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex flex-col gap-4">
            <Field label={t('gallery.shareLink')}>
              {({ id }) => (
                <div className="flex gap-2">
                  <Input
                    id={id}
                    readOnly
                    dir="ltr"
                    value={link}
                    placeholder={share.isPending ? t('gallery.shareCreating') : ''}
                    iconStart={
                      share.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Link2 className="size-4" />
                      )
                    }
                    onFocus={(e) => e.currentTarget.select()}
                  />
                  <Button
                    variant={copied ? 'primary' : 'secondary'}
                    onClick={copy}
                    disabled={!link}
                    iconStart={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  >
                    {copied ? t('common.copied') : t('common.copy')}
                  </Button>
                </div>
              )}
            </Field>
            <Field label={t('gallery.shareExpiry')} hint={t('gallery.shareExpiryHint')}>
              {({ id, describedBy }) => (
                <Select
                  id={id}
                  aria-describedby={describedBy}
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value as Expiry)}
                  options={[
                    { value: 'never', label: t('gallery.expiry.never') },
                    { value: '7d', label: t('gallery.expiry.7d') },
                    { value: '30d', label: t('gallery.expiry.30d') },
                  ]}
                />
              )}
            </Field>
            <div className="flex justify-end border-t border-border pt-4">
              <Button
                variant="ghost"
                onClick={revoke}
                loading={unshare.isPending}
                iconStart={<Link2Off className="size-4" />}
              >
                {t('gallery.unshare')}
              </Button>
            </div>
          </div>
        </DialogContent>
      )}
    </DialogRoot>
  );
}
