import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Plus, Trash2, Send, CheckSquare } from 'lucide-react';
import { DialogContent, DialogRoot } from '@/components/ui/Dialog';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Input, Textarea } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { TASK_STATUSES, type TaskStatus } from '@/store/tasks';
import { useTasks, useTaskMutations } from '@/lib/hooks/tasks';
import { useMembers } from '@/lib/hooks/members';
import { useAuth } from '@/store/auth';
import { relativeFrom } from '@/lib/format';
import { toastError } from '@/lib/toastError';
import { cn } from '@/lib/cn';

export function TaskDialog({
  projectId,
  taskId,
  onOpenChange,
}: {
  projectId: string;
  taskId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const { data: tasks = [] } = useTasks(projectId);
  const task = tasks.find((x) => x.id === taskId);
  const m = useTaskMutations(projectId);
  const { data: members = [] } = useMembers();
  const me = useAuth((s) => s.user);

  const [subDraft, setSubDraft] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
    }
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task) return null;

  const doneSubs = task.subtasks.filter((s) => s.done).length;
  const total = task.subtasks.length;
  const pct = total ? Math.round((doneSubs / total) * 100) : 0;

  const onError = (err: unknown) => toastError(err);

  const commitTitle = () => {
    if (title.trim() && title !== task.title)
      m.update.mutate({ id: task.id, patch: { title } }, { onError });
  };
  const commitDescription = () => {
    if (description !== task.description)
      m.update.mutate({ id: task.id, patch: { description } }, { onError });
  };
  // Drafts clear in onSuccess — clearing them first threw the typed text away
  // whenever the request failed.
  const submitSub = () => {
    const v = subDraft.trim();
    if (!v) return;
    m.addSubtask.mutate(
      { taskId: task.id, title: v },
      { onSuccess: () => setSubDraft(''), onError },
    );
  };
  const submitComment = () => {
    const v = commentDraft.trim();
    if (!v) return;
    m.addComment.mutate(
      { taskId: task.id, body: v },
      { onSuccess: () => setCommentDraft(''), onError },
    );
  };

  return (
    <DialogRoot open={!!taskId} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            aria-label={t('tasks.title')}
            className="w-full border-0 bg-transparent text-md font-semibold text-ink-strong outline-none focus:ring-0"
          />
        }
      >
        <div className="flex max-h-[70vh] flex-col gap-5 overflow-y-auto pe-1">
          {/* Status + assignee */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-faint">{t('tasks.statusLabel')}</span>
              <Segmented<TaskStatus>
                value={task.status}
                onChange={(s) => m.update.mutate({ id: task.id, patch: { status: s } }, { onError })}
                ariaLabel={t('tasks.moveTo')}
                options={TASK_STATUSES.map((s) => ({ value: s, label: t(`tasks.status.${s}`) }))}
              />
            </div>
            <div className="flex flex-1 flex-col gap-1.5 sm:max-w-48">
              <span className="text-xs font-medium text-faint">{t('tasks.assignee')}</span>
              <Select
                value={task.assigneeId ?? ''}
                onChange={(e) =>
                  m.update.mutate(
                    { id: task.id, patch: { assigneeId: e.target.value || null } },
                    { onError },
                  )
                }
                options={[
                  { value: '', label: t('tasks.unassigned') },
                  ...members.map((mm) => ({ value: mm.id, label: mm.name })),
                ]}
              />
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-faint">{t('tasks.description')}</span>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={commitDescription}
              placeholder={t('tasks.descriptionPlaceholder')}
              rows={3}
            />
          </div>

          {/* Subtasks */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                <CheckSquare className="size-4 text-primary-text" />
                {t('tasks.subtasks')}
              </span>
              {total > 0 && <span className="text-xs tabular-nums text-muted">{doneSubs}/{total}</span>}
            </div>
            {total > 0 && (
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            <ul className="flex flex-col">
              {task.subtasks.map((s) => (
                <li key={s.id} className="group flex items-center gap-2.5 rounded-md py-1.5">
                  <button
                    type="button"
                    onClick={() => m.toggleSubtask.mutate({ subId: s.id, done: !s.done }, { onError })}
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded border transition-colors',
                      s.done ? 'border-primary bg-primary text-on-primary' : 'border-border-strong hover:border-primary',
                    )}
                    aria-pressed={s.done}
                  >
                    {s.done && <Check className="size-3.5" />}
                  </button>
                  <span className={cn('flex-1 text-sm', s.done ? 'text-faint line-through' : 'text-ink')}>
                    {s.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => m.removeSubtask.mutate(s.id, { onError })}
                    className="grid size-7 place-items-center rounded text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={t('tasks.removeSubtask', { title: s.title })}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2">
              <Input
                value={subDraft}
                onChange={(e) => setSubDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitSub()}
                placeholder={t('tasks.addSubtask')}
                className="h-9"
                iconStart={<Plus className="size-4" />}
              />
            </div>
          </div>

          {/* Comments */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <span className="text-sm font-medium text-ink">{t('tasks.comments')}</span>
            {task.comments.length === 0 ? (
              <p className="text-sm text-muted">{t('tasks.noComments')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {task.comments.map((c) => (
                  <li key={c.id} className="flex gap-2.5">
                    <Avatar name={c.author?.name ?? '?'} hue={c.author?.hue ?? 200} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-ink">{c.author?.name ?? '—'}</span>
                        <span className="text-xs text-faint">{relativeFrom(new Date(c.at).getTime(), t)}</span>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink">{c.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-start gap-2.5">
              <Avatar name={me?.name ?? '?'} hue={me?.hue ?? 152} size={30} className="mt-0.5" />
              <div className="flex-1">
                <Textarea
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submitComment();
                  }}
                  placeholder={t('tasks.commentPlaceholder')}
                  rows={2}
                  className="min-h-0"
                />
                <div className="mt-2 flex justify-end">
                  <Button size="sm" variant="primary" onClick={submitComment} disabled={!commentDraft.trim()} iconStart={<Send className="size-3.5" />}>
                    {t('tasks.send')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}
