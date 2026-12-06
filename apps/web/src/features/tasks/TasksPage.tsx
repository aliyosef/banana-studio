import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, X } from 'lucide-react';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { TASK_STATUSES, type TaskStatus } from '@/store/tasks';
import { useTasks, useTaskMutations } from '@/lib/hooks/tasks';
import { TaskCard } from './TaskCard';
import { TaskDialog } from './TaskDialog';
import { Input } from '@/components/ui/Input';
import { ErrorState, LoadingGrid } from '@/components/ui/States';
import { toastError } from '@/lib/toastError';
import { cn } from '@/lib/cn';

const dotColor: Record<TaskStatus, string> = {
  todo: 'var(--faint)',
  doing: 'var(--info)',
  review: 'var(--warning)',
  done: 'var(--success)',
};

export function TasksPage() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const { data: list = [], isLoading, isError, refetch } = useTasks(project.id);
  const { create, update, remove } = useTaskMutations(project.id);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-ink-strong">{t('tasks.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('tasks.subtitle')}
          {list.length > 0 && <span className="text-faint"> · {t('tasks.count', { count: list.length })}</span>}
        </p>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <LoadingGrid count={4} className="flex gap-4" itemClassName="h-72 w-[280px] shrink-0 rounded-xl" />
      ) : (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {TASK_STATUSES.map((status) => {
          const items = list.filter((tk) => tk.status === status);
          return (
            <section key={status} className="flex w-[280px] shrink-0 flex-col rounded-xl bg-surface-2/40 p-2">
              <header className="flex items-center justify-between px-2 py-1.5">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                  <span className="size-2 rounded-full" style={{ background: dotColor[status] }} />
                  {t(`tasks.status.${status}`)}
                  <span className="text-xs tabular-nums text-faint">{items.length}</span>
                </span>
              </header>

              <div className="flex flex-col gap-2 px-0.5 py-1">
                {items.map((tk) => (
                  <TaskCard
                    key={tk.id}
                    task={tk}
                    onOpen={() => setOpenId(tk.id)}
                    onMove={(s) =>
                      update.mutate(
                        { id: tk.id, patch: { status: s } },
                        { onError: (err) => toastError(err) },
                      )
                    }
                    onDelete={() =>
                      remove.mutate(tk.id, { onError: (err) => toastError(err) })
                    }
                  />
                ))}

                <AddTask
                  onAdd={(title, done) =>
                    create.mutate(
                      { title, status },
                      { onSuccess: () => done(), onError: (err) => toastError(err) },
                    )
                  }
                />
              </div>
            </section>
          );
        })}
      </div>
      )}

      <TaskDialog projectId={project.id} taskId={openId} onOpenChange={(o) => !o && setOpenId(null)} />
    </div>
  );
}

function AddTask({ onAdd }: { onAdd: (title: string, done: () => void) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const submit = () => {
    const v = draft.trim();
    if (!v) return;
    // Only clear once the task actually exists — clearing first threw the
    // typed title away whenever the request failed.
    onAdd(v, () => setDraft(''));
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted outline-none transition-colors hover:bg-surface hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="size-4" />
        {t('tasks.add')}
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface p-2">
      <Input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
          if (e.key === 'Escape') {
            setOpen(false);
            setDraft('');
          }
        }}
        onBlur={() => {
          if (!draft.trim()) setOpen(false);
        }}
        placeholder={t('tasks.addPlaceholder')}
        className="h-9"
      />
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={submit}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-on-primary',
            'transition-colors hover:bg-primary-hover',
          )}
        >
          <Plus className="size-3.5" />
          {t('tasks.add')}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setDraft('');
          }}
          className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          aria-label={t('common.cancel')}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
