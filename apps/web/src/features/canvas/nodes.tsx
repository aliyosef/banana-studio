import { useRef } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Type,
  Sparkles,
  Image as ImageIcon,
  ImagePlus,
  Wand2,
  StickyNote,
  Play,
  RotateCw,
  Loader2,
  Minus,
  Plus,
  Palette,
  Check,
} from 'lucide-react';
import { NodeShell } from './NodeShell';
import { useCanvasCtx } from './CanvasContext';
import { LogoMark } from '@/components/ui/Logo';
import {
  useCanvas,
  type PromptData,
  type GenerateData,
  type GenResult,
  type ImageData,
  type EditData,
  type NoteData,
  type PaletteData,
  type BrandData,
  EDIT_OPS,
} from '@/store/canvas';
import { useCanvasRun } from '@/lib/hooks/useCanvasRun';
import { useUploadImage } from '@/lib/hooks/images';
import { fileToBase64, imageExt, isReferenceImage } from '@/lib/file';
import { Select } from '@/components/ui/Select';
import { modelLabel } from '@/lib/catalog';
import { MODELS, TIERS, type ModelId, type TierId } from '@/lib/types';
import { formatById, displayRatio } from '@/lib/formats';
import { cn } from '@/lib/cn';

/** Compact in-node control. The shared Select reserves ps-3.5/pe-10 for a
    full-size field; at h-8 that padding is wider than the chevron needs and
    clips the label ("Batch" rendered as "Batc"). */
const COMPACT_SELECT = 'nodrag h-8 ps-2.5 pe-8 text-xs';

const inHandle = (
  <Handle type="target" position={Position.Left} className="!top-[2.05rem]" />
);
const outHandle = (
  <Handle type="source" position={Position.Right} className="!top-[2.05rem]" />
);

function ModelSelect({ value, onChange }: { value: ModelId; onChange: (m: ModelId) => void }) {
  const { t } = useTranslation();
  return (
    <Select
      aria-label={t('canvas.noModel')}
      className={COMPACT_SELECT}
      value={value}
      onChange={(e) => onChange(e.target.value as ModelId)}
      options={MODELS.map((m) => ({ value: m.id, label: modelLabel(m.id, t) }))}
    />
  );
}

const RESOLUTIONS = ['1K', '2K', '4K'];

/** Per-node output resolution. 2K/4K are honored by Nano Banana Pro. */
function ResolutionSelect({ value, onChange }: { value: string; onChange: (r: string) => void }) {
  const { t } = useTranslation();
  return (
    <Select
      aria-label={t('canvas.resolution')}
      className={COMPACT_SELECT}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={RESOLUTIONS.map((r) => ({ value: r, label: t('canvas.resLabel', { res: r }) }))}
    />
  );
}

function GradTile({ grad, ratioW = 1, ratioH = 1 }: { grad: { from: string; to: string; angle: number }; ratioW?: number; ratioH?: number }) {
  return (
    <div
      className="overflow-hidden rounded-md border border-border"
      style={{
        aspectRatio: `${ratioW} / ${ratioH}`,
        backgroundImage: `linear-gradient(${grad.angle}deg, ${grad.from}, ${grad.to})`,
      }}
    />
  );
}

/** Renders a real generated image when available, else the gradient placeholder. */
function ResultTile({ result, ratioW = 1, ratioH = 1 }: { result: GenResult; ratioW?: number; ratioH?: number }) {
  if (result.url) {
    return (
      <div className="overflow-hidden rounded-md border border-border" style={{ aspectRatio: `${ratioW} / ${ratioH}` }}>
        <img src={result.url} alt="" loading="lazy" className="h-full w-full object-cover" />
      </div>
    );
  }
  return <GradTile grad={result.grad} ratioW={ratioW} ratioH={ratioH} />;
}

function Skeleton({ ratioW = 1, ratioH = 1 }: { ratioW?: number; ratioH?: number }) {
  return (
    <div
      className="overflow-hidden rounded-md border border-border motion-safe:animate-[pulse-glow_1.6s_ease-in-out_infinite]"
      style={{
        aspectRatio: `${ratioW} / ${ratioH}`,
        backgroundImage:
          'radial-gradient(120% 120% at 30% 20%, var(--accent-wash), transparent 60%), linear-gradient(135deg, var(--surface-2), var(--surface))',
      }}
    />
  );
}

function RunButton({
  status,
  onRun,
  label,
}: {
  status: GenerateData['status'];
  onRun: () => void;
  label: string;
}) {
  const { t } = useTranslation();
  const running = status === 'running';
  return (
    <button
      type="button"
      onClick={onRun}
      disabled={running}
      className={cn(
        'nodrag inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors',
        'bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-70',
      )}
    >
      {running ? (
        <>
          <Loader2 className="size-3.5 animate-spin" />
          {t('canvas.running')}
        </>
      ) : status === 'done' ? (
        <>
          <RotateCw className="size-3.5" />
          {t('canvas.rerun')}
        </>
      ) : (
        <>
          <Play className="size-3.5" />
          {label}
        </>
      )}
    </button>
  );
}

/* ---------------------------------------------------------------- Prompt -- */
export function PromptNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { canvasId } = useCanvasCtx();
  const update = useCanvas((s) => s.updateNodeData);
  const d = data as unknown as PromptData;
  return (
    <>
      {inHandle}
      <NodeShell id={id} selected={selected} icon={<Type className="size-3.5" />} title={t('canvas.node.prompt')} hue={255} width={250}>
        <textarea
          className="nodrag nowheel min-h-20 w-full resize-none rounded-md border border-border bg-bg px-2.5 py-2 text-xs leading-relaxed text-ink [unicode-bidi:plaintext] outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
          value={d.text}
          placeholder={t('canvas.promptPlaceholder')}
          onChange={(e) => update(canvasId, id, { text: e.target.value })}
        />
      </NodeShell>
      {outHandle}
    </>
  );
}

/* -------------------------------------------------------------- Generate -- */
export function GenerateNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { projectId, canvasId } = useCanvasCtx();
  const update = useCanvas((s) => s.updateNodeData);
  const { runNode } = useCanvasRun(projectId, canvasId);
  const d = data as unknown as GenerateData;
  const fmt = formatById(d.formatId);
  const r = displayRatio(fmt);

  return (
    <>
      {inHandle}
      <NodeShell
        id={id}
        selected={selected}
        icon={<Sparkles className="size-3.5" />}
        title={t('canvas.node.generate')}
        hue={152}
        width={280}
      >
        <div className="flex flex-col gap-2">
          <ModelSelect value={d.model} onChange={(m) => update(canvasId, id, { model: m })} />

          <button
            type="button"
            onClick={() => update(canvasId, id, { useBrand: !d.useBrand })}
            aria-pressed={!!d.useBrand}
            className={cn(
              'nodrag inline-flex h-7 items-center gap-1.5 self-start rounded-full border px-2.5 text-[0.6875rem] font-medium transition-colors',
              d.useBrand
                ? 'border-transparent bg-primary-wash text-primary-text'
                : 'border-border text-muted hover:text-ink',
            )}
          >
            <Palette className="size-3" />
            {t('canvas.useBrand')}
            {d.useBrand && <Check className="size-3" />}
          </button>

          <div className="flex gap-2">
            <Select
              aria-label={t('tier.label')}
              className={cn(COMPACT_SELECT, 'flex-1')}
              value={d.tier}
              onChange={(e) => update(canvasId, id, { tier: e.target.value as TierId })}
              options={TIERS.map((ti) => ({ value: ti.id, label: t(`tier.${ti.id}.name`) }))}
            />
            <div className="w-20 shrink-0">
              <ResolutionSelect value={d.resolution ?? '2K'} onChange={(r) => update(canvasId, id, { resolution: r })} />
            </div>
            <div className="nodrag inline-flex h-8 items-center gap-0.5 rounded-md border border-border bg-bg px-1">
              <button type="button" aria-label={t('studio.countDown')} className="grid size-6 place-items-center rounded text-muted hover:text-ink disabled:opacity-40" disabled={d.count <= 1} onClick={() => update(canvasId, id, { count: Math.max(1, d.count - 1) })}>
                <Minus className="size-3" />
              </button>
              <span className="min-w-5 text-center text-xs font-medium tabular-nums text-ink">{d.count}</span>
              <button type="button" aria-label={t('studio.countUp')} className="grid size-6 place-items-center rounded text-muted hover:text-ink disabled:opacity-40" disabled={d.count >= 8} onClick={() => update(canvasId, id, { count: Math.min(8, d.count + 1) })}>
                <Plus className="size-3" />
              </button>
            </div>
          </div>

          <RunButton status={d.status} onRun={() => runNode(id)} label={t('canvas.generateRun')} />

          {d.error && <p className="text-[0.625rem] leading-snug text-danger">{d.error}</p>}

          {(d.status === 'running' || d.results.length > 0) && (
            <div className={cn('grid gap-1.5', d.count > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
              {d.status === 'running'
                ? Array.from({ length: d.count }).map((_, i) => <Skeleton key={i} ratioW={r.w} ratioH={r.h} />)
                : d.results.map((res, i) => <ResultTile key={i} result={res} ratioW={r.w} ratioH={r.h} />)}
            </div>
          )}
        </div>
      </NodeShell>
      {outHandle}
    </>
  );
}

/* ----------------------------------------------------------------- Image -- */
export function ImageNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { projectId, canvasId } = useCanvasCtx();
  const update = useCanvas((s) => s.updateNodeData);
  const upload = useUploadImage(projectId);
  const inputRef = useRef<HTMLInputElement>(null);
  const d = data as unknown as ImageData;
  const hasImage = !!(d.url || d.imageId);

  const pickFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!isReferenceImage(file)) {
      toast.error(t('studio.refs.onlyImages'));
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      const img = await upload.mutateAsync({ base64, ext: imageExt(file), prompt: file.name });
      update(canvasId, id, { url: img.url ?? undefined, imageId: img.id, label: file.name });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('studio.refs.uploadFailed'));
    }
  };

  return (
    <>
      {inHandle}
      <NodeShell id={id} selected={selected} icon={<ImageIcon className="size-3.5" />} title={t('canvas.node.image')} hue={300} width={220}>
        {hasImage ? (
          <div className="flex flex-col gap-2">
            <ResultTile result={{ grad: d.grad, url: d.url, imageId: d.imageId }} ratioW={1} ratioH={1} />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={upload.isPending}
              className="nodrag inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-border text-[0.6875rem] font-medium text-muted transition-colors hover:border-border-strong hover:text-ink disabled:opacity-60"
            >
              {upload.isPending ? <Loader2 className="size-3 animate-spin" /> : <ImagePlus className="size-3" />}
              {t('canvas.image.replace')}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void pickFile(e.dataTransfer.files);
            }}
            disabled={upload.isPending}
            className="nodrag grid aspect-square w-full place-items-center gap-1 rounded-md border border-dashed border-border text-muted transition-colors hover:border-border-strong hover:text-ink disabled:opacity-60"
          >
            {upload.isPending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <>
                <ImagePlus className="size-5" />
                <span className="px-2 text-center text-[0.6875rem] leading-snug">{t('canvas.image.upload')}</span>
              </>
            )}
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif"
          className="hidden"
          onChange={(e) => {
            void pickFile(e.target.files);
            e.target.value = '';
          }}
        />
      </NodeShell>
      {outHandle}
    </>
  );
}

/* ------------------------------------------------------------------ Edit -- */
export function EditNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { projectId, canvasId } = useCanvasCtx();
  const update = useCanvas((s) => s.updateNodeData);
  const { runNode } = useCanvasRun(projectId, canvasId);
  const d = data as unknown as EditData;
  const showInstruction = d.op === 'edit' || d.op === 'inpaint' || d.op === 'outpaint';

  return (
    <>
      {inHandle}
      <NodeShell id={id} selected={selected} icon={<Wand2 className="size-3.5" />} title={t('canvas.node.edit')} hue={45} width={270}>
        <div className="flex flex-col gap-2">
          <Select
            aria-label={t('canvas.instruction')}
            className={COMPACT_SELECT}
            value={d.op}
            onChange={(e) => update(canvasId, id, { op: e.target.value })}
            options={EDIT_OPS.map((op) => ({ value: op, label: t(`canvas.op.${op}`) }))}
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <ModelSelect value={d.model} onChange={(m) => update(canvasId, id, { model: m })} />
            </div>
            <div className="w-20 shrink-0">
              <ResolutionSelect value={d.resolution ?? '2K'} onChange={(r) => update(canvasId, id, { resolution: r })} />
            </div>
          </div>
          {showInstruction && (
            <input
              className="nodrag h-8 w-full rounded-md border border-border bg-bg px-2.5 text-xs text-ink outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
              value={d.instruction}
              placeholder={t('canvas.instructionPlaceholder')}
              onChange={(e) => update(canvasId, id, { instruction: e.target.value })}
            />
          )}
          <RunButton status={d.status} onRun={() => runNode(id)} label={t('canvas.editRun')} />
          {d.error && <p className="text-[0.625rem] leading-snug text-danger">{d.error}</p>}
          {d.status === 'running' && <Skeleton ratioW={4} ratioH={3} />}
          {d.status === 'done' && d.result && <ResultTile result={d.result} ratioW={4} ratioH={3} />}
        </div>
      </NodeShell>
      {outHandle}
    </>
  );
}

/* ------------------------------------------------------------------ Note -- */
export function NoteNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const { canvasId } = useCanvasCtx();
  const update = useCanvas((s) => s.updateNodeData);
  const d = data as unknown as NoteData;
  return (
    <>
      {inHandle}
      <div
        className={cn('bs-node overflow-hidden rounded-xl border shadow-[var(--shadow-md)]', selected ? 'border-primary' : 'border-border')}
        style={{ width: 220, background: `oklch(0.8 0.09 ${d.hue} / 0.16)` }}
      >
      <header className="flex cursor-grab items-center gap-2 px-2.5 py-1.5 active:cursor-grabbing">
        <StickyNote className="size-3.5" style={{ color: `oklch(0.6 0.12 ${d.hue})` }} />
        <span className="flex-1 text-[0.6875rem] font-semibold text-ink">{t('canvas.node.note')}</span>
        <button
          type="button"
          onClick={() => useCanvas.getState().removeNode(canvasId, id)}
          className="nodrag text-xs text-muted hover:text-danger"
          aria-label={t('canvas.delete')}
        >
          ✕
        </button>
      </header>
      <textarea
        className="nodrag nowheel min-h-16 w-full resize-none bg-transparent px-2.5 pb-2.5 text-xs leading-relaxed text-ink-strong [unicode-bidi:plaintext] outline-none placeholder:text-ink/50"
        value={d.text}
        placeholder={t('canvas.notePlaceholder')}
        onChange={(e) => update(canvasId, id, { text: e.target.value })}
      />
      </div>
      {outHandle}
    </>
  );
}

/* --------------------------------------------------------------- Palette -- */
function oklchShort(c: string): string {
  const m = c.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)/);
  return m ? `${m[3]}°` : c;
}

export function PaletteNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const d = data as unknown as PaletteData;
  return (
    <>
      {inHandle}
      <NodeShell id={id} selected={selected} icon={<Palette className="size-3.5" />} title={d.name || t('canvas.node.palette')} hue={300} width={224}>
        <div className="flex h-12 overflow-hidden rounded-md border border-border">
          {d.colors.map((c, i) => (
            <div key={i} className="flex-1" style={{ background: c }} title={c} />
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {d.colors.map((c, i) => (
            <span key={i} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.5625rem] text-muted" dir="ltr">
              {oklchShort(c)}
            </span>
          ))}
        </div>
      </NodeShell>
      {outHandle}
    </>
  );
}

/* ----------------------------------------------------------------- Brand -- */
export function BrandNode({ id, data, selected }: NodeProps) {
  const { t } = useTranslation();
  const d = data as unknown as BrandData;
  return (
    <>
      {inHandle}
      <NodeShell id={id} selected={selected} icon={<Sparkles className="size-3.5" />} title={t('canvas.node.brand')} hue={152} width={244}>
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5 rounded-md border border-border bg-bg p-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 ring-1 ring-border">
              <LogoMark size={20} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">{d.client}</p>
              <p className="text-[0.625rem] text-muted">{t('identity.count', { count: d.docCount })}</p>
            </div>
          </div>
          <div className="flex h-7 overflow-hidden rounded-md border border-border">
            {d.colors.map((c, i) => (
              <div key={i} className="flex-1" style={{ background: c }} />
            ))}
          </div>
        </div>
      </NodeShell>
      {outHandle}
    </>
  );
}
