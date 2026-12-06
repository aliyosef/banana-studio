import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download, Loader2, ImageOff } from 'lucide-react';
import { API_URL } from '@/lib/api';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';

interface SharedImage {
  id: string;
  url: string | null;
  prompt?: string;
  ratio?: { w: number; h: number };
}

/**
 * Public, no-auth page for a shared image link (`/s/:token`). Shows only the
 * image plus a download button — no login, no app chrome.
 */
export function SharePage() {
  const { token } = useParams();
  const { t } = useTranslation();
  const [img, setImg] = useState<SharedImage | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');

  useEffect(() => {
    const base = API_URL.replace(/\/v\d+$/, ''); // version-neutral /api
    let alive = true;
    fetch(`${base}/s/${token}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not found'))))
      .then((j) => {
        if (!alive) return;
        const im: SharedImage = j?.data ?? j;
        setImg(im);
        setState(im?.url ? 'ok' : 'error');
      })
      .catch(() => alive && setState('error'));
    return () => {
      alive = false;
    };
  }, [token]);

  const download = async () => {
    if (!img?.url) return;
    try {
      const res = await fetch(img.url);
      const blob = await res.blob();
      const ext = img.url.split('.').pop()?.split(/[?#]/)[0] || 'png';
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `banana-studio-${img.id}.${ext}`;
      a.click();
      URL.revokeObjectURL(u);
    } catch {
      // If the blob fetch is blocked, fall back to opening the file directly.
      window.open(img.url, '_blank');
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
        <Logo />
        {state === 'ok' && (
          <Button variant="primary" iconStart={<Download className="size-4" />} onClick={download}>
            {t('share.download')}
          </Button>
        )}
      </header>

      <main className="grid flex-1 place-items-center p-4 sm:p-8">
        {state === 'loading' && <Loader2 className="size-6 animate-spin text-muted" />}

        {state === 'error' && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-surface-2 text-muted">
              <ImageOff className="size-6" />
            </span>
            <p className="text-md font-medium text-ink-strong">{t('share.notFoundTitle')}</p>
            <p className="max-w-sm text-sm text-muted">{t('share.notFoundBody')}</p>
          </div>
        )}

        {state === 'ok' && img?.url && (
          <figure className="flex max-h-full max-w-full flex-col items-center gap-4">
            <img
              src={img.url}
              alt={img.prompt ?? ''}
              className="max-h-[78dvh] w-auto max-w-full rounded-xl border border-border object-contain shadow-[var(--shadow-lg)]"
            />
            <Button variant="secondary" iconStart={<Download className="size-4" />} onClick={download}>
              {t('share.download')}
            </Button>
          </figure>
        )}
      </main>
    </div>
  );
}
