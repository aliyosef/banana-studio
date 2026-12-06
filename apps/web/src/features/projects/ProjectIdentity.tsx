import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  Image as ImageIcon,
  Palette,
  Shapes,
  UploadCloud,
  FileSpreadsheet,
  FileArchive,
  File as FileIcon,
  Download,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useProjectOutlet } from './ProjectContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { useIdentity, useUploadDocument, useDeleteDocument } from '@/lib/hooks/identity';
import { apiClient } from '@/lib/api';
import { toastError } from '@/lib/toastError';
import { fileSize, shortDate } from '@/lib/format';
import type { IdentityAsset } from '@/lib/types';
import { cn } from '@/lib/cn';

const kindIcon: Record<IdentityAsset['kind'], React.ReactNode> = {
  logo: <Shapes className="size-5" />,
  palette: <Palette className="size-5" />,
  reference: <ImageIcon className="size-5" />,
  guide: <FileText className="size-5" />,
};

function extMeta(ext: string): { icon: React.ReactNode; hue: number } {
  const e = ext.toLowerCase();
  if (e === 'pdf') return { icon: <FileText className="size-5" />, hue: 27 };
  if (['doc', 'docx', 'txt', 'rtf', 'pages'].includes(e))
    return { icon: <FileText className="size-5" />, hue: 230 };
  if (['xls', 'xlsx', 'csv', 'numbers'].includes(e))
    return { icon: <FileSpreadsheet className="size-5" />, hue: 150 };
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ai', 'psd', 'fig', 'sketch'].includes(e))
    return { icon: <ImageIcon className="size-5" />, hue: 300 };
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(e))
    return { icon: <FileArchive className="size-5" />, hue: 70 };
  return { icon: <FileIcon className="size-5" />, hue: 220 };
}

export function ProjectIdentity() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const { data: identity } = useIdentity(project.id);
  const upload = useUploadDocument(project.id);
  const remove = useDeleteDocument(project.id);
  const [dragging, setDragging] = useState(false);

  // Goes through apiClient so an expired access token is refreshed and the
  // request retried — a raw fetch here silently downloaded a 401 body instead.
  const download = async (id: string, name: string) => {
    try {
      const blob = await apiClient.blob(
        `/projects/${project.id}/identity/documents/${id}/download`,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toastError(err, 'identity.downloadFailed');
    }
  };

  const list = identity?.documents ?? [];

  const addFiles = (fl: FileList | null) => {
    if (!fl || fl.length === 0) return;
    Array.from(fl).forEach((f) =>
      upload.mutate(f, {
        onSuccess: () => toast.success(t('identity.uploaded', { name: f.name })),
        onError: (err) => toastError(err, 'identity.uploadFailed'),
      }),
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Brand documents — context for every generation */}
      <section className="mb-10">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-strong">
              <FileText className="size-5 text-primary-text" />
              {t('identity.documents')}
              {list.length > 0 && (
                <span className="text-sm font-normal text-faint">
                  · {t('identity.count', { count: list.length })}
                </span>
              )}
            </h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted">
              {t('identity.documentsHint')}
            </p>
          </div>
          <label className="shrink-0">
            <input
              type="file"
              multiple
              className="sr-only"
              aria-label={t('identity.upload')}
              onChange={(e) => {
                addFiles(e.target.files);
                e.currentTarget.value = '';
              }}
            />
            <span className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-on-primary shadow-[var(--shadow-sm)] transition-colors hover:bg-primary-hover">
              <UploadCloud className="size-4" />
              {t('identity.upload')}
            </span>
          </label>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={cn(
            'mb-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition-colors',
            dragging ? 'border-primary bg-primary-wash' : 'border-border bg-surface/50 hover:border-border-strong',
          )}
        >
          <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-primary-text">
            <UploadCloud className="size-5" />
          </span>
          <span className="text-sm font-medium text-ink">{t('projects.form.uploadCta')}</span>
          <span className="text-xs text-faint">{t('identity.uploadTypes')}</span>
          <input
            type="file"
            multiple
            className="sr-only"
            aria-label={t('projects.form.uploadCta')}
            onChange={(e) => {
              addFiles(e.target.files);
              e.currentTarget.value = '';
            }}
          />
        </label>

        {list.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-6" />}
            title={t('identity.empty')}
            body={t('identity.emptyBody')}
          />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {list.map((f) => {
              const meta = extMeta(f.ext);
              return (
                <li
                  key={f.id}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong"
                >
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-lg"
                    style={{
                      background: `oklch(0.6 0.1 ${meta.hue} / 0.16)`,
                      color: `oklch(0.7 0.13 ${meta.hue})`,
                    }}
                  >
                    {meta.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                    <p className="flex items-center gap-1.5 text-xs text-muted">
                      <span className="uppercase">{f.ext}</span>
                      <span className="text-faint">·</span>
                      <span dir="ltr">{fileSize(f.size)}</span>
                      <span className="text-faint">·</span>
                      <span>{shortDate(new Date(f.addedAt).getTime())}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => download(f.id, f.name)}
                      className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                      aria-label={t('identity.downloadOne', { name: f.name })}
                    >
                      <Download className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        remove.mutate(f.id, {
                          onError: (err) => toastError(err, 'identity.removeFailed'),
                        })
                      }
                      className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-danger-wash hover:text-danger"
                      aria-label={t('identity.removeOne', { name: f.name })}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Visual identity */}
      <section>
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-ink-strong">
          <Palette className="size-5 text-primary-text" />
          {t('identity.visual')}
        </h2>

        <div className="mb-6 overflow-hidden rounded-xl border border-border">
          <div className="flex h-24">
            {project.palette.map((c, i) => (
              <div key={i} className="group relative flex-1" style={{ background: c }}>
                <span className="absolute inset-inline-start-2 bottom-2 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[0.625rem] text-white/90 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100" dir="ltr">
                  {c.replace('oklch(', '').replace(')', '')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {project.identity.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
            >
              <span
                className="grid size-11 place-items-center rounded-lg"
                style={{ background: asset.swatch, color: 'oklch(0.99 0 0)' }}
              >
                {kindIcon[asset.kind]}
              </span>
              <div className="flex flex-col">
                <span className="truncate text-sm font-medium text-ink">{asset.name}</span>
                <span className="text-xs capitalize text-faint">{asset.kind}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
