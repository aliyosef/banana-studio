import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useReactFlow,
  type NodeChange,
  type EdgeChange,
  type Connection,
} from '@xyflow/react';
import {
  ArrowLeft,
  Type,
  Sparkles,
  Image as ImageIcon,
  Wand2,
  StickyNote,
  Plus,
  LayoutTemplate,
  Play,
  Maximize,
  ChevronDown,
  Palette,
  FolderInput,
  Workflow,
  Check,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { nodeTypes } from './nodeTypes';
import { CanvasProjectContext } from './CanvasContext';
import {
  useCanvas,
  GRADS,
  nid,
  DEFAULT_CANVAS_MODEL,
  type AppNode,
} from '@/store/canvas';
import { TEMPLATES, templateById } from '@/lib/canvasTemplates';
import {
  useCanvas as useCanvasQuery,
  useCanvases,
  useCreateCanvas,
  useUpdateCanvas,
  useCopyCanvas,
} from '@/lib/hooks/canvas';
import { useCanvasRun } from '@/lib/hooks/useCanvasRun';
import { useProject, useProjects } from '@/lib/hooks/projects';
import { useIdentity } from '@/lib/hooks/identity';
import { usePreferences } from '@/store/preferences';
import { toastError } from '@/lib/toastError';
import { LogoMark } from '@/components/ui/Logo';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { MenuContent, MenuItem, MenuLabel, MenuRoot, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { ThemeToggle } from '@/components/controls/ThemeToggle';
import { modelLabel } from '@/lib/catalog';
import { MODELS, type ModelId, type Project } from '@/lib/types';
import '@/styles/canvas.css';

function CanvasSplash() {
  return (
    <div className="grid h-dvh place-items-center bg-bg">
      <Loader2 className="size-6 animate-spin text-muted" />
    </div>
  );
}

/**
 * Strip transient run-state before persisting: an in-flight `running` status
 * becomes `idle` and any error string is dropped, so a reload never restores a
 * stuck spinner and generation itself never triggers a save. Real results
 * (`done` + urls) are preserved.
 */
function sanitizeNodesForSave(nodes: AppNode[]): AppNode[] {
  let changed = false;
  const out = nodes.map((n) => {
    const data = n.data as Record<string, unknown> | undefined;
    if (!data) return n;
    const isRunning = data.status === 'running';
    const hasError = 'error' in data && data.error != null;
    if (!isRunning && !hasError) return n;
    changed = true;
    const next: Record<string, unknown> = { ...data };
    if (isRunning) next.status = 'idle';
    delete next.error;
    return { ...n, data: next };
  });
  return changed ? out : nodes;
}

export function CanvasPage() {
  const { id, canvasId } = useParams();
  const { data: project, isLoading: projectLoading } = useProject(id);
  const { data: apiCanvas, isLoading: canvasLoading, isFetching, isError } = useCanvasQuery(canvasId);
  const hydrateDoc = useCanvas((s) => s.hydrateDoc);
  const hasDoc = useCanvas((s) => (canvasId ? !!s.docs[canvasId] : false));
  const hydratedRef = useRef<{ id: string; settled: boolean } | null>(null);

  useEffect(() => {
    if (!apiCanvas || !canvasId) return;
    const done = hydratedRef.current;
    // Hydrate the cached copy at once so the canvas can paint, then once more
    // when the background refetch settles. Hydrating only the first result let
    // a stale cached canvas win over the fresh server copy for the whole
    // session; after a settled result we stop, so later edits aren't clobbered.
    if (done?.id === canvasId && done.settled) return;
    hydratedRef.current = { id: canvasId, settled: !isFetching };
    hydrateDoc({ ...apiCanvas, createdAt: Date.parse(apiCanvas.createdAt) || 0 });
  }, [apiCanvas, canvasId, isFetching, hydrateDoc]);

  if (!id) return <Navigate to="/projects" replace />;
  if (projectLoading || canvasLoading) return <CanvasSplash />;
  if (!project || isError || !apiCanvas) return <Navigate to={`/projects/${id}/canvas`} replace />;
  if (!canvasId || !hasDoc) return <CanvasSplash />;

  return (
    <ReactFlowProvider>
      <CanvasProjectContext.Provider value={{ projectId: id, canvasId }}>
        <CanvasInner projectId={id} canvasId={canvasId} project={project} />
      </CanvasProjectContext.Provider>
    </ReactFlowProvider>
  );
}

const EMPTY: AppNode[] = [];

function CanvasInner({
  projectId,
  canvasId,
  project,
}: {
  projectId: string;
  canvasId: string;
  project: Project;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = usePreferences((s) => s.theme);
  const rf = useReactFlow();
  const [renaming, setRenaming] = useState(false);

  const doc = useCanvas((s) => s.docs[canvasId]);
  const onNodesChangeStore = useCanvas((s) => s.onNodesChange);
  const onEdgesChangeStore = useCanvas((s) => s.onEdgesChange);
  const onConnectStore = useCanvas((s) => s.onConnect);
  const setModel = useCanvas((s) => s.setModel);
  const setGraph = useCanvas((s) => s.setGraph);
  const addNode = useCanvas((s) => s.addNode);
  const { runAll } = useCanvasRun(projectId, canvasId);
  const { data: identity } = useIdentity(projectId);
  const renameCanvasLocal = useCanvas((s) => s.renameCanvas);

  const { data: siblings = [] } = useCanvases(projectId);
  const { data: allProjects = [] } = useProjects();
  const otherProjects = allProjects.filter((p) => p.id !== projectId);

  const createCanvas = useCreateCanvas(projectId);
  const updateCanvas = useUpdateCanvas();
  const copyCanvas = useCopyCanvas();

  // Persist graph edits back to the server (debounced). Transient run-state
  // (in-flight 'running' status + error strings) is stripped so a reload never
  // shows a permanently-stuck spinner and generation never triggers a save.
  const lastSavedRef = useRef<string | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  /** Edits still waiting on the debounce — flushed if the page unmounts first. */
  const pendingSaveRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    lastSavedRef.current = null; // reset baseline when switching canvas
  }, [canvasId]);
  useEffect(() => {
    if (!doc) return;
    const nodes = sanitizeNodesForSave(doc.nodes);
    const snapshot = JSON.stringify({ n: nodes, e: doc.edges, m: doc.model });
    if (lastSavedRef.current === null) {
      lastSavedRef.current = snapshot; // first observation = hydrated state, don't re-save
      return;
    }
    if (snapshot === lastSavedRef.current) return;
    const commit = () => {
      pendingSaveRef.current = null;
      lastSavedRef.current = snapshot;
      updateCanvas.mutate({ id: canvasId, patch: { nodes, edges: doc.edges, model: doc.model } });
    };
    pendingSaveRef.current = commit;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(commit, 900);
    return () => window.clearTimeout(saveTimer.current);
  }, [doc, canvasId, updateCanvas]);

  // Leaving the page inside the debounce window used to drop the last second of
  // edits, because the cleanup above cancels the timer. Flush instead.
  useEffect(
    () => () => {
      window.clearTimeout(saveTimer.current);
      pendingSaveRef.current?.();
    },
    [],
  );

  const onNodesChange = useCallback((c: NodeChange[]) => onNodesChangeStore(canvasId, c), [canvasId, onNodesChangeStore]);
  const onEdgesChange = useCallback((c: EdgeChange[]) => onEdgesChangeStore(canvasId, c), [canvasId, onEdgesChangeStore]);
  const onConnect = useCallback((c: Connection) => onConnectStore(canvasId, c), [canvasId, onConnectStore]);

  // Every hook must have run by this point: bailing out above them changed the
  // hook count between renders ("rendered fewer hooks than expected") whenever
  // the doc left the store.
  if (!doc) return <CanvasSplash />;

  const commitRename = (name: string) => {
    renameCanvasLocal(canvasId, name);
    updateCanvas.mutate({ id: canvasId, patch: { name } });
  };

  const model = doc.model ?? DEFAULT_CANVAS_MODEL;

  const place = () => {
    const center = rf.screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    return { x: center.x - 120, y: center.y - 60 };
  };

  const addNodeOfType = (type: string) => {
    const pos = place();
    const docCount = identity?.documents.length ?? 0;
    const base: Record<string, AppNode['data']> = {
      prompt: { text: '' },
      generate: { model, tier: 'batch', formatId: 'ig-square', count: 1, status: 'idle', results: [], useBrand: true, resolution: '2K' },
      image: { grad: GRADS[Math.floor(Math.random() * GRADS.length)], label: '' },
      edit: { op: 'edit', instruction: '', model, status: 'idle', result: null, resolution: '2K' },
      note: { text: '', hue: 70 },
      palette: { colors: project.palette, name: project.clientName },
      brand: { client: project.clientName, colors: project.palette, docCount },
    };
    addNode(canvasId, { id: nid(type), type, position: pos, data: base[type] });
  };

  const applyTemplate = (tplId: string) => {
    const { nodes, edges } = templateById(tplId).build(model);
    setGraph(canvasId, nodes, edges);
    setTimeout(() => rf.fitView({ padding: 0.25, duration: 300 }), 60);
  };

  const newCanvas = () => {
    createCanvas.mutate(
      { name: `${t('canvas.untitled')} ${siblings.length + 1}` },
      {
        onSuccess: (c) => navigate(`/projects/${projectId}/canvas/${c.id}`),
        onError: (err) => toastError(err),
      },
    );
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface-2/50 px-3 backdrop-blur-md">
        <Link
          to={`/projects/${projectId}/canvas`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-muted outline-none transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
          <span className="hidden sm:inline">{t('canvas.back')}</span>
        </Link>

        <span className="hidden h-5 w-px bg-border sm:block" />
        <span className="inline-flex min-w-0 items-center gap-2 ps-1">
          <LogoMark size={18} />
          {/* Canvas switcher + rename */}
          {renaming ? (
            <Input
              autoFocus
              defaultValue={doc.name}
              className="h-8 w-44"
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v) commitRename(v);
                setRenaming(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                if (e.key === 'Escape') setRenaming(false);
              }}
            />
          ) : (
            <MenuRoot>
              <MenuTrigger asChild>
                <button className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-ink-strong outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="max-w-[22ch] truncate">{doc.name}</span>
                  <ChevronDown className="size-3.5 shrink-0 text-faint" />
                </button>
              </MenuTrigger>
              <MenuContent align="start" className="min-w-56">
                <MenuLabel>{project.name}</MenuLabel>
                {siblings.map((c) => (
                  <MenuItem
                    key={c.id}
                    icon={<Workflow className="size-4" />}
                    onSelect={() => navigate(`/projects/${projectId}/canvas/${c.id}`)}
                  >
                    <span className="flex flex-1 items-center justify-between gap-2">
                      <span className="truncate">{c.name}</span>
                      {c.id === canvasId && <Check className="size-3.5 text-primary-text" />}
                    </span>
                  </MenuItem>
                ))}
                <MenuSeparator />
                <MenuItem icon={<Plus className="size-4" />} onSelect={newCanvas}>
                  {t('canvas.newCanvas')}
                </MenuItem>
              </MenuContent>
            </MenuRoot>
          )}
          {!renaming && (
            <button
              onClick={() => setRenaming(true)}
              className="hidden rounded-md px-1.5 py-1 text-xs text-faint transition-colors hover:text-ink sm:inline"
            >
              {t('canvas.rename')}
            </button>
          )}
        </span>

        <div className="ms-auto flex items-center gap-2">
          <div className="hidden items-center gap-1.5 md:flex">
            <span className="text-xs text-muted">{t('canvas.model')}</span>
            <div className="w-40">
              <Select
                aria-label={t('canvas.model')}
                className="h-9 text-sm"
                value={model}
                onChange={(e) => setModel(canvasId, e.target.value as ModelId)}
                options={MODELS.map((m) => ({ value: m.id, label: modelLabel(m.id, t) }))}
              />
            </div>
          </div>

          <MenuRoot>
            <MenuTrigger asChild>
              <button className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm text-ink shadow-[var(--btn-surface)] outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring">
                <Plus className="size-4" />
                <span className="hidden sm:inline">{t('canvas.addNode')}</span>
                <ChevronDown className="size-3.5 text-faint" />
              </button>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem icon={<Type className="size-4" />} onSelect={() => addNodeOfType('prompt')}>{t('canvas.node.prompt')}</MenuItem>
              <MenuItem icon={<Sparkles className="size-4" />} onSelect={() => addNodeOfType('generate')}>{t('canvas.node.generate')}</MenuItem>
              <MenuItem icon={<ImageIcon className="size-4" />} onSelect={() => addNodeOfType('image')}>{t('canvas.node.image')}</MenuItem>
              <MenuItem icon={<Wand2 className="size-4" />} onSelect={() => addNodeOfType('edit')}>{t('canvas.node.edit')}</MenuItem>
              <MenuItem icon={<StickyNote className="size-4" />} onSelect={() => addNodeOfType('note')}>{t('canvas.node.note')}</MenuItem>
              <MenuSeparator />
              <MenuLabel>{t('canvas.fromIdentity')}</MenuLabel>
              <MenuItem icon={<Palette className="size-4" />} onSelect={() => addNodeOfType('palette')}>{t('canvas.node.palette')}</MenuItem>
              <MenuItem icon={<Sparkles className="size-4" />} onSelect={() => addNodeOfType('brand')}>{t('canvas.node.brand')}</MenuItem>
            </MenuContent>
          </MenuRoot>

          <MenuRoot>
            <MenuTrigger asChild>
              <button className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm text-ink shadow-[var(--btn-surface)] outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring">
                <LayoutTemplate className="size-4" />
                <span className="hidden lg:inline">{t('canvas.templates')}</span>
              </button>
            </MenuTrigger>
            <MenuContent align="end" className="min-w-60">
              <MenuLabel>{t('canvas.templates')}</MenuLabel>
              {TEMPLATES.map((tpl) => (
                <MenuItem key={tpl.id} onSelect={() => applyTemplate(tpl.id)}>
                  <span className="flex flex-col">
                    <span className="text-sm text-ink">{t(tpl.nameKey)}</span>
                    <span className="text-xs text-muted">{t(tpl.descKey)}</span>
                  </span>
                </MenuItem>
              ))}
            </MenuContent>
          </MenuRoot>

          {otherProjects.length > 0 && (
            <MenuRoot>
              <MenuTrigger asChild>
                <button
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-sm text-ink shadow-[var(--btn-surface)] outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={t('canvas.copyCanvas')}
                >
                  <FolderInput className="size-4" />
                </button>
              </MenuTrigger>
              <MenuContent align="end" className="min-w-56">
                <MenuLabel>{t('canvas.copyCanvas')}</MenuLabel>
                {otherProjects.map((p) => (
                  <MenuItem
                    key={p.id}
                    icon={<span className="size-3 rounded-[3px]" style={{ background: p.accent }} />}
                    onSelect={() =>
                      copyCanvas.mutate(
                        { id: canvasId, toProjectId: p.id, name: doc.name },
                        {
                          onSuccess: () =>
                            toast.success(t('canvas.copiedCanvas', { project: p.name })),
                          onError: (err) => toastError(err),
                        },
                      )
                    }
                  >
                    {p.name}
                  </MenuItem>
                ))}
              </MenuContent>
            </MenuRoot>
          )}

          <button
            onClick={() => void runAll()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-on-primary shadow-[var(--btn-raised)] outline-none transition-[background,box-shadow,transform] duration-150 ease-[var(--ease-out)] hover:bg-primary-hover hover:shadow-[var(--btn-raised-hover)] active:translate-y-px focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Play className="size-4" />
            <span className="hidden sm:inline">{t('canvas.run')}</span>
          </button>

          <span className="hidden h-5 w-px bg-border sm:block" />
          <ThemeToggle />
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <ReactFlow
          nodes={doc.nodes ?? EMPTY}
          edges={doc.edges ?? []}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          colorMode={theme}
          fitView
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{ style: { strokeWidth: 2 } }}
          deleteKeyCode={['Backspace', 'Delete']}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} color="var(--border)" />
          <Controls showInteractive={false} position="bottom-left" />
          <MiniMap pannable zoomable nodeColor={() => 'var(--border-strong)'} maskColor="oklch(0 0 0 / 0.12)" position="bottom-right" />
          {doc.nodes.length === 0 && (
            <CanvasEmpty onTemplate={() => applyTemplate('text2image')} onAdd={() => addNodeOfType('prompt')} />
          )}
        </ReactFlow>
      </div>
    </div>
  );
}

function CanvasEmpty({ onTemplate, onAdd }: { onTemplate: () => void; onAdd: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <div className="pointer-events-auto flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-dashed border-border bg-surface/80 px-8 py-10 text-center backdrop-blur-sm">
        <span className="grid size-14 place-items-center rounded-full bg-primary-wash text-primary-text">
          <Maximize className="size-6" />
        </span>
        <div>
          <h3 className="text-md font-semibold text-ink-strong">{t('canvas.empty')}</h3>
          <p className="mt-1 text-sm text-muted">{t('canvas.emptyBody')}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onTemplate} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-on-primary shadow-[var(--btn-raised)] transition-colors hover:bg-primary-hover">
            <LayoutTemplate className="size-4" />
            {t('canvas.templates')}
          </button>
          <button onClick={onAdd} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-sm text-ink shadow-[var(--btn-surface)] transition-colors hover:border-border-strong">
            <Plus className="size-4" />
            {t('canvas.addNode')}
          </button>
        </div>
      </div>
    </div>
  );
}
