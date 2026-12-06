import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Workflow, LayoutTemplate, Pencil, Copy, Trash2, ArrowRight } from 'lucide-react';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { DEFAULT_CANVAS_MODEL } from '@/store/canvas';
import {
  useCanvases,
  useCreateCanvas,
  useUpdateCanvas,
  useDeleteCanvas,
  useCopyCanvas,
  type CanvasDoc,
} from '@/lib/hooks/canvas';
import { templateById, TEMPLATES } from '@/lib/canvasTemplates';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, LoadingGrid } from '@/components/ui/States';
import { toastError } from '@/lib/toastError';
import { DialogRoot, DialogContent, DialogClose } from '@/components/ui/Dialog';
import {
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/Menu';
import { cn } from '@/lib/cn';

export function CanvasListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const project = useProjectOutlet();
  const { data: list = [], isLoading, isError, refetch } = useCanvases(project.id);
  const createCanvas = useCreateCanvas(project.id);
  const updateCanvas = useUpdateCanvas();
  const deleteCanvas = useDeleteCanvas(project.id);
  const copyCanvas = useCopyCanvas();
  const [editingId, setEditingId] = useState<string | null>(null);

  const open = (id: string) => navigate(`/projects/${project.id}/canvas/${id}`);

  const newBlank = () => {
    createCanvas.mutate(
      { name: `${t('canvas.untitled')} ${list.length + 1}`, nodes: [], edges: [], model: DEFAULT_CANVAS_MODEL },
      { onSuccess: (c) => open(c.id), onError: (err) => toastError(err) },
    );
  };
  const newFromTemplate = (tplId: string) => {
    const { nodes, edges } = templateById(tplId).build(DEFAULT_CANVAS_MODEL);
    createCanvas.mutate(
      { name: t(templateById(tplId).nameKey), nodes, edges },
      { onSuccess: (c) => open(c.id), onError: (err) => toastError(err) },
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-ink-strong">{t('canvas.title')}</h1>
          <p className="mt-1 max-w-prose text-sm text-muted">{t('canvas.listSubtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <MenuRoot>
            <MenuTrigger asChild>
              <Button variant="secondary" iconStart={<LayoutTemplate className="size-4" />}>
                {t('canvas.templates')}
              </Button>
            </MenuTrigger>
            <MenuContent align="end" className="min-w-60">
              <MenuLabel>{t('canvas.templates')}</MenuLabel>
              {TEMPLATES.filter((tpl) => tpl.id !== 'blank').map((tpl) => (
                <MenuItem key={tpl.id} onSelect={() => newFromTemplate(tpl.id)}>
                  <span className="flex flex-col">
                    <span className="text-sm text-ink">{t(tpl.nameKey)}</span>
                    <span className="text-xs text-muted">{t(tpl.descKey)}</span>
                  </span>
                </MenuItem>
              ))}
            </MenuContent>
          </MenuRoot>
          <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={newBlank}>
            {t('canvas.newCanvas')}
          </Button>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <LoadingGrid count={6} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<Workflow className="size-6" />}
          title={t('canvas.emptyTitle')}
          body={t('canvas.emptyBody2')}
          action={
            <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={newBlank}>
              {t('canvas.newCanvas')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((doc) => (
            <CanvasCard
              key={doc.id}
              doc={doc}
              projectId={project.id}
              accent={project.accent}
              editing={editingId === doc.id}
              onEditStart={() => setEditingId(doc.id)}
              onEditEnd={() => setEditingId(null)}
              onRename={(name) =>
                updateCanvas.mutate(
                  { id: doc.id, patch: { name } },
                  { onError: (err) => toastError(err) },
                )
              }
              onDuplicate={() =>
                copyCanvas.mutate(
                  {
                    id: doc.id,
                    toProjectId: project.id,
                    name: `${doc.name} (${t('canvas.copySuffix')})`,
                  },
                  { onError: (err) => toastError(err) },
                )
              }
              onDelete={() =>
                deleteCanvas.mutate(doc.id, { onError: (err) => toastError(err) })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CanvasCard({
  doc,
  projectId,
  accent,
  editing,
  onEditStart,
  onEditEnd,
  onRename,
  onDuplicate,
  onDelete,
}: {
  doc: CanvasDoc;
  projectId: string;
  accent: string;
  editing: boolean;
  onEditStart: () => void;
  onEditEnd: () => void;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const to = `/projects/${projectId}/canvas/${doc.id}`;
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-[border,box-shadow] duration-200 hover:border-border-strong hover:shadow-[var(--shadow-md)]">
      <Link to={to} className="relative block h-28 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div
          className="absolute inset-0 surface-grid opacity-50"
          style={{ background: `oklch(0.6 0.05 200 / 0.06)` }}
        />
        <MiniGraph count={doc.nodes.length} accent={accent} />
      </Link>

      <div className="flex items-start justify-between gap-2 p-3.5">
        <div className="min-w-0 flex-1">
          {editing ? (
            <Input
              autoFocus
              defaultValue={doc.name}
              className="h-8"
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v) onRename(v);
                onEditEnd();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                if (e.key === 'Escape') onEditEnd();
              }}
            />
          ) : (
            <Link to={to} className="block truncate font-medium text-ink-strong outline-none hover:text-primary-text focus-visible:underline">
              {doc.name}
            </Link>
          )}
          {!editing && (
            <p className="mt-0.5 text-xs text-muted">{t('canvas.nodes', { count: doc.nodes.length })}</p>
          )}
        </div>

        {/* Always-visible actions: rename, duplicate, delete */}
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setTimeout(onEditStart, 10)}
            className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('canvas.rename')}
            title={t('canvas.rename')}
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('canvas.duplicate')}
            title={t('canvas.duplicate')}
          >
            <Copy className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-danger-wash hover:text-danger focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('canvas.deleteCanvas')}
            title={t('canvas.deleteCanvas')}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      <Link
        to={to}
        className={cn(
          'flex items-center justify-between border-t border-border px-3.5 py-2 text-xs font-medium text-muted outline-none transition-colors',
          'hover:text-primary-text focus-visible:text-primary-text',
        )}
      >
        {t('canvas.openCanvas')}
        <ArrowRight className="size-3.5 rtl:rotate-180" />
      </Link>

      <DialogRoot open={confirming} onOpenChange={setConfirming}>
        <DialogContent
          size="sm"
          title={t('canvas.deleteConfirm.title')}
          description={t('canvas.deleteConfirm.body', { name: doc.name })}
        >
          <div className="mt-2 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary">{t('common.cancel')}</Button>
            </DialogClose>
            <Button
              variant="danger"
              iconStart={<Trash2 className="size-4" />}
              onClick={() => {
                onDelete();
                setConfirming(false);
              }}
            >
              {t('canvas.deleteCanvas')}
            </Button>
          </div>
        </DialogContent>
      </DialogRoot>
    </div>
  );
}

/** Tiny abstract node-graph preview. */
function MiniGraph({ count, accent }: { count: number; accent: string }) {
  const dots = Math.min(Math.max(count, 1), 5);
  return (
    <svg viewBox="0 0 200 110" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
      {Array.from({ length: dots }).map((_, i) => {
        const x = 30 + i * (140 / Math.max(dots - 1, 1));
        const y = 55 + (i % 2 === 0 ? -16 : 16);
        return (
          <g key={i}>
            {i > 0 && (
              <line
                x1={30 + (i - 1) * (140 / Math.max(dots - 1, 1))}
                y1={55 + ((i - 1) % 2 === 0 ? -16 : 16)}
                x2={x}
                y2={y}
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
            )}
            <rect x={x - 14} y={y - 9} width="28" height="18" rx="4" fill="var(--surface-2)" stroke="var(--border)" />
            <circle cx={x} cy={y} r="2.5" fill={i === 0 ? accent : 'var(--primary-text)'} />
          </g>
        );
      })}
    </svg>
  );
}
