import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Palette, FileText, ImageIcon, Check, Sparkles, Pencil, RotateCcw, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { apiClient } from '@/lib/api';
import type { FullIdentity, IdentityDoc } from '@/lib/hooks/identity';
import { cn } from '@/lib/cn';

/** Extensions Gemini accepts as reference inputs (mirrors the backend allow-list). */
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif'];
const isImage = (ext: string) => IMAGE_EXTS.includes(ext.toLowerCase());
const isPdf = (ext: string) => ext.toLowerCase() === 'pdf';
const isSupported = (ext: string) => isImage(ext) || isPdf(ext);

export interface IdentitySelection {
  enabled: boolean;
  incClient: boolean;
  incPalette: boolean;
  docIds: string[];
}

export function IdentityPanel({
  projectId,
  data,
  selection,
  onChange,
  finalPrompt,
  override,
  onOverride,
  onResetOverride,
}: {
  projectId: string;
  data: FullIdentity | undefined;
  selection: IdentitySelection;
  onChange: (next: IdentitySelection) => void;
  finalPrompt: string;
  override: string | null;
  onOverride: (text: string) => void;
  onResetOverride: () => void;
}) {
  const { t } = useTranslation();
  const set = (patch: Partial<IdentitySelection>) => onChange({ ...selection, ...patch });

  const documents = data?.documents ?? [];
  const imageDocs = documents.filter((d) => isImage(d.ext));
  const pdfDocs = documents.filter((d) => isPdf(d.ext));
  const hasSupported = documents.some((d) => isSupported(d.ext));
  const palette = data?.palette ?? [];

  const toggleDoc = (id: string) => {
    const has = selection.docIds.includes(id);
    set({ docIds: has ? selection.docIds.filter((x) => x !== id) : [...selection.docIds, id] });
  };

  const refCount = selection.docIds.length;

  return (
    <section className="mt-3 overflow-hidden rounded-xl border border-border bg-surface">
      {/* Header + master toggle */}
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary-wash text-primary-text">
            <Palette className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink">{t('studio.identity.title')}</p>
            <p className="text-xs text-muted">{t('studio.identity.subtitle')}</p>
          </div>
        </div>
        <Switch
          checked={selection.enabled}
          onCheckedChange={(v) => set({ enabled: v })}
          aria-label={t('studio.identity.title')}
        />
      </header>

      {selection.enabled && (
        <div className="flex flex-col gap-4 border-t border-border p-4">
          {/* Brand data toggles */}
          <div className="flex flex-wrap gap-2">
            <SelectChip
              active={selection.incClient}
              onClick={() => set({ incClient: !selection.incClient })}
              icon={<Sparkles className="size-3.5" />}
              label={t('studio.identity.clientText')}
              disabled={!data?.clientName && !data?.clientDetails}
            />
            <SelectChip
              active={selection.incPalette}
              onClick={() => set({ incPalette: !selection.incPalette })}
              icon={<Palette className="size-3.5" />}
              label={t('studio.identity.palette')}
              disabled={palette.length === 0}
            />
            {selection.incPalette && palette.length > 0 && (
              <span className="inline-flex items-center gap-1 self-center">
                {palette.slice(0, 8).map((c, i) => (
                  <span
                    key={i}
                    className="size-4 rounded-[4px] border border-border"
                    style={{ background: c }}
                    title={c}
                  />
                ))}
              </span>
            )}
          </div>

          {/* Reference images */}
          {imageDocs.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-faint">
                {t('studio.identity.referenceImages')}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {imageDocs.map((doc) => (
                  <RefThumb
                    key={doc.id}
                    projectId={projectId}
                    doc={doc}
                    selected={selection.docIds.includes(doc.id)}
                    onToggle={() => toggleDoc(doc.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* PDF guides */}
          {pdfDocs.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-faint">{t('studio.identity.guides')}</p>
              <div className="flex flex-col gap-1.5">
                {pdfDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => toggleDoc(doc.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-start transition-colors',
                      selection.docIds.includes(doc.id)
                        ? 'border-primary bg-primary-wash'
                        : 'border-border hover:border-border-strong',
                    )}
                  >
                    <FileText className="size-4 shrink-0 text-danger" />
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{doc.name}</span>
                    <span
                      className={cn(
                        'grid size-4 shrink-0 place-items-center rounded border',
                        selection.docIds.includes(doc.id)
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-border-strong',
                      )}
                    >
                      {selection.docIds.includes(doc.id) && <Check className="size-3" />}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* No files hint */}
          {!hasSupported && (
            <Link
              to={`/projects/${projectId}/identity`}
              className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted transition-colors hover:border-border-strong hover:text-ink"
            >
              <Upload className="size-4" />
              {t('studio.identity.noFiles')}
            </Link>
          )}

          {/* Composed prompt preview (editable) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-faint">
                <Pencil className="size-3.5" />
                {t('studio.identity.finalPrompt')}
              </span>
              <div className="flex items-center gap-2">
                {refCount > 0 && (
                  <Badge tone="primary" icon={<ImageIcon className="size-3" />}>
                    {t('studio.identity.attached', { count: refCount })}
                  </Badge>
                )}
                {override !== null && (
                  <button
                    type="button"
                    onClick={onResetOverride}
                    className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-ink"
                  >
                    <RotateCcw className="size-3" />
                    {t('studio.identity.reset')}
                  </button>
                )}
              </div>
            </div>
            <Textarea
              value={finalPrompt}
              onChange={(e) => onOverride(e.target.value)}
              rows={4}
              dir="auto"
              className="font-mono text-[0.8125rem] leading-relaxed"
              placeholder={t('studio.identity.finalPromptPlaceholder')}
            />
            {override !== null && (
              <span className="text-[0.6875rem] text-primary-text">
                {t('studio.identity.editedNote')}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function SelectChip({
  active,
  onClick,
  icon,
  label,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-40',
        active && !disabled
          ? 'border-primary bg-primary-wash text-primary-text'
          : 'border-border text-muted hover:border-border-strong hover:text-ink',
      )}
    >
      <span className={cn('grid size-3.5 place-items-center')}>
        {active && !disabled ? <Check className="size-3.5" /> : icon}
      </span>
      {label}
    </button>
  );
}

/** Selectable reference-image thumbnail, loaded via authenticated blob fetch. */
function RefThumb({
  projectId,
  doc,
  selected,
  onToggle,
}: {
  projectId: string;
  doc: IdentityDoc;
  selected: boolean;
  onToggle: () => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    apiClient
      .blob(`/projects/${projectId}/identity/documents/${doc.id}/download`)
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [projectId, doc.id]);

  return (
    <button
      type="button"
      onClick={onToggle}
      title={doc.name}
      className={cn(
        'group relative aspect-square overflow-hidden rounded-lg border-2 bg-surface-2 outline-none transition-[border,box-shadow] focus-visible:ring-2 focus-visible:ring-ring',
        selected ? 'border-primary shadow-[var(--shadow-sm)]' : 'border-transparent hover:border-border-strong',
      )}
    >
      {src && !failed ? (
        <img src={src} alt={doc.name} className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span className="grid h-full w-full place-items-center text-muted">
          <ImageIcon className="size-5" />
        </span>
      )}
      <span
        className={cn(
          'absolute end-1 top-1 grid size-5 place-items-center rounded-full border transition-all',
          selected
            ? 'border-primary bg-primary text-on-primary'
            : 'border-white/70 bg-black/30 text-transparent group-hover:text-white/70',
        )}
      >
        <Check className="size-3" />
      </span>
    </button>
  );
}
