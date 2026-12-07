import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Sparkles,
  ChevronDown,
  Wand2,
  Minus,
  Plus,
  Image as ImageIcon,
  Layers,
  KeyRound,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { useSettingsDefaults } from '@/lib/hooks/settings';
import { useStudioPrefs } from '@/store/studio';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Segmented } from '@/components/ui/Segmented';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '@/components/ui/Popover';
import { ImageTile } from '@/features/gallery/ImageTile';
import { ShareDialog } from '@/features/gallery/ShareDialog';
import { ResultSkeleton } from './ResultSkeleton';
import { FormatPicker } from './FormatPicker';
import { estimateCost, modelDesc, modelLabel, tierDesc, tierEta, tierLabel } from '@/lib/catalog';
import {
  DEFAULT_COUNT,
  DEFAULT_MODEL,
  DEFAULT_TIER,
  MODELS,
  type GeneratedImage,
  type ModelId,
  type TierId,
} from '@/lib/types';
import { DEFAULT_FORMAT_ID, displayRatio, formatById, type FormatPreset } from '@/lib/formats';
import { ApiError } from '@/lib/api';
import { useGenerate } from '@/lib/hooks/images';
import { useIdentity } from '@/lib/hooks/identity';
import { IdentityPanel, type IdentitySelection } from './IdentityPanel';
import { ReferenceUploads, type RefImage } from './ReferenceUploads';
import { money } from '@/lib/format';

/** Build the brand-context block appended to the user's prompt. */
function buildBrandContext(
  data: { clientName: string; clientDetails: string; palette: string[] } | undefined,
  sel: IdentitySelection,
): string {
  const parts: string[] = [];
  if (sel.incClient && data) {
    const bits = [data.clientName?.trim(), data.clientDetails?.trim()].filter(Boolean);
    if (bits.length) parts.push(`Brand: ${bits.join(' — ')}.`);
  }
  if (sel.incPalette && data?.palette?.length) {
    parts.push(`Brand color palette: ${data.palette.join(', ')}. Make these the dominant colors.`);
  }
  if (sel.docIds.length > 0) {
    const n = sel.docIds.length;
    parts.push(
      `Match the visual style, colors, logo and identity shown in the ${n} attached reference${n > 1 ? 's' : ''}.`,
    );
  }
  return parts.join('\n');
}

function composeFinal(base: string, ctx: string): string {
  return ctx ? `${base.trim()}\n\n— Brand identity —\n${ctx}` : base;
}

/** File types Gemini accepts as reference inputs (logo, design refs, PDF guides). */
const REF_DOC_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif', 'pdf'];

export function StudioPage() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  // Server-side generation defaults. This endpoint is readable by every signed-in
  // user; the full `/settings` record is admin-only and would 403 here.
  const { data: defaults } = useSettingsDefaults();
  const savePrefs = useStudioPrefs((s) => s.set);

  const [prompt, setPrompt] = useState('');
  const [format, setFormat] = useState<FormatPreset>(() => {
    const saved = useStudioPrefs.getState().byProject[project.id];
    return formatById(saved?.formatId ?? DEFAULT_FORMAT_ID);
  });
  const [model, setModel] = useState<ModelId>(
    () => useStudioPrefs.getState().byProject[project.id]?.model ?? DEFAULT_MODEL,
  );
  const [tier, setTier] = useState<TierId>(
    () => useStudioPrefs.getState().byProject[project.id]?.tier ?? DEFAULT_TIER,
  );
  const [count, setCount] = useState(
    () => useStudioPrefs.getState().byProject[project.id]?.count ?? DEFAULT_COUNT,
  );
  const [resolution, setResolution] = useState<string>(
    () => useStudioPrefs.getState().byProject[project.id]?.resolution ?? '2K',
  );
  const [results, setResults] = useState<GeneratedImage[]>([]);
  const [sharing, setSharing] = useState<GeneratedImage | null>(null);
  const generateMutation = useGenerate(project.id);
  const generating = generateMutation.isPending;

  // Visual-identity selection + editable final-prompt override.
  const { data: identity } = useIdentity(project.id);
  const [identitySel, setIdentitySel] = useState<IdentitySelection>({
    enabled: true,
    incClient: true,
    incPalette: true,
    docIds: [],
  });
  const [promptOverride, setPromptOverride] = useState<string | null>(null);
  // Ad-hoc reference images the user uploads to edit/steer this generation.
  const [refImages, setRefImages] = useState<RefImage[]>([]);
  // Auto-attach the project's identity files (logo, refs) once they load, once per project.
  const identityInitRef = useRef<string | null>(null);
  // Whether this project already had a saved studio config when it was opened.
  // Read before the save effect below writes one, otherwise the server defaults
  // would always lose the race against our own freshly-written fallbacks.
  const hadSavedPrefsRef = useRef(!!useStudioPrefs.getState().byProject[project.id]);
  const defaultsAppliedRef = useRef<string | null>(null);

  const brandContext = useMemo(
    () => (identitySel.enabled ? buildBrandContext(identity, identitySel) : ''),
    [identity, identitySel],
  );
  const autoFinalPrompt = useMemo(
    () => composeFinal(prompt, brandContext),
    [prompt, brandContext],
  );
  const finalPrompt = promptOverride ?? autoFinalPrompt;

  // Re-load this project's saved studio config when switching projects.
  useEffect(() => {
    const saved = useStudioPrefs.getState().byProject[project.id];
    hadSavedPrefsRef.current = !!saved;
    defaultsAppliedRef.current = null;
    setFormat(formatById(saved?.formatId ?? DEFAULT_FORMAT_ID));
    setModel(saved?.model ?? defaults?.defaultModel ?? DEFAULT_MODEL);
    setTier(saved?.tier ?? defaults?.defaultTier ?? DEFAULT_TIER);
    setCount(saved?.count ?? defaults?.defaultCount ?? DEFAULT_COUNT);
    setResolution(saved?.resolution ?? '2K');
    setResults([]);
    setIdentitySel({ enabled: true, incClient: true, incPalette: true, docIds: [] });
    setPromptOverride(null);
    setRefImages([]);
    identityInitRef.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // When identity loads, auto-select its reference files (logo etc.) so they're
  // sent to the AI by default — the model uses the real logo instead of redrawing
  // (and garbling) it. Runs once per project; user toggles still take precedence.
  useEffect(() => {
    if (!identity || identity.projectId !== project.id) return;
    if (identityInitRef.current === project.id) return;
    identityInitRef.current = project.id;
    const docIds = (identity.documents ?? [])
      .filter((d) => REF_DOC_EXTS.includes(d.ext.toLowerCase()))
      .map((d) => d.id);
    if (docIds.length) setIdentitySel((s) => ({ ...s, docIds }));
  }, [identity, project.id]);

  // Apply the studio-wide defaults once they arrive, but only to a project the
  // user has never configured — an explicit per-project choice always wins.
  // (`defaultAspect` is intentionally ignored: it is an AspectId such as
  // 'square', while the studio works in format ids such as 'ig-square'.)
  useEffect(() => {
    if (!defaults || hadSavedPrefsRef.current) return;
    if (defaultsAppliedRef.current === project.id) return;
    defaultsAppliedRef.current = project.id;
    setModel(defaults.defaultModel);
    setTier(defaults.defaultTier);
    setCount(defaults.defaultCount);
  }, [defaults, project.id]);

  // Persist the choice per project — "within each project you choose".
  useEffect(() => {
    savePrefs(project.id, { formatId: format.id, model, tier, count, resolution });
  }, [project.id, format.id, model, tier, count, resolution, savePrefs]);

  const cost = estimateCost(model, tier, count);
  const ratio = { w: format.w, h: format.h };
  const dr = displayRatio(format);

  const pickFormat = (f: FormatPreset) => {
    setFormat(f);
    if (f.carousel && count < 3) setCount(3);
  };

  const generate = () => {
    if (!prompt.trim() || generating) return;
    const referenceDocumentIds = identitySel.enabled ? identitySel.docIds : [];
    const referenceImageIds = refImages.map((r) => r.id);
    generateMutation.mutate(
      {
        prompt: finalPrompt.trim(),
        model,
        tier,
        count,
        aspect: format.id,
        ratioW: format.w,
        ratioH: format.h,
        resolution,
        referenceDocumentIds,
        referenceImageIds,
      },
      {
        onSuccess: (made) => setResults((prev) => [...made, ...prev]),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : t('studio.error'), { duration: 6000 }),
      },
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Composer */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-sm)]">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t('studio.promptPlaceholder')}
          rows={3}
          /* A Latin prompt typed into the Arabic (RTL) composer would otherwise
             inherit the paragraph direction and throw its trailing punctuation
             to the wrong end. Matches the final-prompt box in IdentityPanel. */
          dir="auto"
          className="min-h-28 resize-none border-0 bg-transparent text-md focus:ring-0"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') generate();
          }}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface-2/50 p-3">
          {/* Model */}
          <ControlChip
            label={t('studio.model')}
            value={modelLabel(model, t)}
            icon={<Sparkles className="size-3.5 text-primary-text" />}
          >
            <p className="mb-2 px-1 text-xs font-medium text-faint">{t('model.label')}</p>
            <Segmented<ModelId>
              variant="stacked"
              value={model}
              onChange={setModel}
              ariaLabel={t('model.label')}
              options={MODELS.map((m) => ({
                value: m.id,
                label: modelLabel(m.id, t),
                hint: modelDesc(m.id, t),
              }))}
            />
          </ControlChip>

          {/* Tier — cost legible right here */}
          <ControlChip label={t('studio.tier')} value={tierLabel(tier, t)}>
            <p className="mb-2 px-1 text-xs font-medium text-faint">{t('tier.label')}</p>
            <Segmented<TierId>
              variant="stacked"
              value={tier}
              onChange={setTier}
              ariaLabel={t('tier.label')}
              options={(['standard', 'flex', 'batch'] as TierId[]).map((id) => ({
                value: id,
                label: (
                  <span className="flex items-center justify-between gap-2">
                    {tierLabel(id, t)}
                    <span className="text-xs font-normal text-muted">{tierEta(id, t)}</span>
                  </span>
                ),
                hint: tierDesc(id, t),
              }))}
            />
          </ControlChip>

          {/* Resolution — output size; 2K/4K honored by Nano Banana Pro */}
          <ControlChip label={t('canvas.resolution')} value={resolution}>
            <p className="mb-2 px-1 text-xs font-medium text-faint">{t('canvas.resolution')}</p>
            <Segmented<string>
              variant="stacked"
              value={resolution}
              onChange={setResolution}
              ariaLabel={t('canvas.resolution')}
              options={['1K', '2K', '4K'].map((r) => ({
                value: r,
                label: r,
                hint: t('studio.resHint', { res: r }),
              }))}
            />
          </ControlChip>

          {/* Format — drives exact output dimensions */}
          <ControlChip
            label={t('format.label')}
            value={
              <span className="inline-flex items-center gap-1.5">
                {format.carousel && <Layers className="size-3.5 text-primary-text" />}
                {t(`format.name.${format.nameKey}`)}
                <span className="font-mono text-[0.6875rem] text-faint" dir="ltr">
                  {format.w}×{format.h}
                </span>
              </span>
            }
            contentClassName="w-[min(92vw,28rem)]"
          >
            <FormatPicker value={format} onSelect={pickFormat} />
          </ControlChip>

          {/* Count stepper */}
          <div className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-1">
            <button
              type="button"
              onClick={() => setCount((c) => Math.max(1, c - 1))}
              className="grid size-7 place-items-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
              disabled={count <= 1}
              aria-label={t('studio.countDown')}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="min-w-8 text-center text-sm font-medium tabular-nums text-ink">{count}</span>
            <button
              type="button"
              onClick={() => setCount((c) => Math.min(10, c + 1))}
              className="grid size-7 place-items-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
              disabled={count >= 10}
              aria-label={t('studio.countUp')}
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          {format.carousel && (
            <Badge tone="primary" icon={<Layers className="size-3" />}>
              {t('format.carousel')}
            </Badge>
          )}

          <div className="ms-auto flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:inline">
              {t('studio.estimate', { cost: money(cost), time: tierEta(tier, t) })}
            </span>
            <Button
              variant="primary"
              onClick={generate}
              loading={generating}
              disabled={!prompt.trim()}
              iconStart={!generating && <Wand2 className="size-4" />}
            >
              {generating ? t('studio.generating') : t('studio.generate')}
            </Button>
          </div>
        </div>
      </div>

      {/* Upload your own reference images to edit / steer this generation */}
      <ReferenceUploads projectId={project.id} refs={refImages} onChange={setRefImages} />

      {/* Visual identity — choose which brand data & files go to the model */}
      <IdentityPanel
        projectId={project.id}
        data={identity}
        selection={identitySel}
        onChange={setIdentitySel}
        finalPrompt={finalPrompt}
        override={promptOverride}
        onOverride={setPromptOverride}
        onResetOverride={() => setPromptOverride(null)}
      />

      {/* Active format strip — always-visible dimension legibility */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="text-faint">{t('format.label')}:</span>
          <span className="font-medium text-ink">
            {format.category === 'social' && format.platform
              ? `${platformName(format.platform)} · ${t(`format.name.${format.nameKey}`)}`
              : `${t(`format.category.${format.category}`)} · ${t(`format.name.${format.nameKey}`)}`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="text-faint">{t('format.dimensions')}:</span>
          <span className="font-mono text-ink" dir="ltr">
            {format.w} × {format.h} px
          </span>
          <span className="text-faint" dir="ltr">({dr.w}:{dr.h})</span>
        </span>
        {format.carousel && <span className="text-primary-text">{t('format.carouselHint')}</span>}
      </div>

      {/* Results */}
      <div className="mt-8">
        {results.length > 0 || generating ? (
          <>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-faint">
              {t('studio.results')}
            </h2>
            {/* Without a key the server returns gradients. Say so plainly —
                silently showing them as results is how an operator ends up
                believing generation works when it never ran. */}
            {results.some((img) => img.placeholder) && (
              <div className="mb-4 flex items-start gap-3 rounded-lg bg-warning-wash px-4 py-3 text-sm leading-relaxed text-warning">
                <KeyRound className="mt-0.5 size-4 shrink-0" />
                <p>{t('studio.placeholderNotice')}</p>
              </div>
            )}
            <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
              <AnimatePresence>
                {generating &&
                  Array.from({ length: count }).map((_, i) => (
                    <div key={`sk-${i}`} className="mb-4 break-inside-avoid">
                      <ResultSkeleton ratio={ratio} index={i} />
                    </div>
                  ))}
              </AnimatePresence>
              {results.map((img) => (
                <div key={img.id} className="mb-4 break-inside-avoid">
                  <ImageTile image={img} onShare={setSharing} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <StudioEmpty onSample={() => setPrompt(t('studio.promptPlaceholder'))} />
        )}
      </div>

      <ShareDialog image={sharing} onOpenChange={(o) => !o && setSharing(null)} />
    </div>
  );
}

function platformName(id: string): string {
  // platform proper nouns are not localized
  const map: Record<string, string> = {
    instagram: 'Instagram',
    facebook: 'Facebook',
    twitter: 'X',
    linkedin: 'LinkedIn',
    youtube: 'YouTube',
    tiktok: 'TikTok',
    pinterest: 'Pinterest',
    snapchat: 'Snapchat',
  };
  return map[id] ?? id;
}

function ControlChip({
  label,
  value,
  icon,
  children,
  contentClassName,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  contentClassName?: string;
}) {
  return (
    <PopoverRoot>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-sm outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring"
        >
          {icon}
          <span className="text-muted">{label}</span>
          <span className="font-medium text-ink">{value}</span>
          <ChevronDown className="size-3.5 text-faint" />
        </button>
      </PopoverTrigger>
      <PopoverContent className={contentClassName}>{children}</PopoverContent>
    </PopoverRoot>
  );
}

function StudioEmpty({ onSample }: { onSample: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <div className="relative grid size-16 place-items-center rounded-full bg-primary-wash text-primary-text">
        <ImageIcon className="size-7" />
      </div>
      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="text-md font-semibold text-ink-strong">{t('studio.empty.title')}</h3>
        <p className="text-sm leading-relaxed text-muted">{t('studio.empty.body')}</p>
      </div>
      <button
        onClick={onSample}
        className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-muted transition-colors hover:text-ink"
      >
        {t('studio.empty.tip')}
      </button>
    </div>
  );
}
