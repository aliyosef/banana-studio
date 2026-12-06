import { useTranslation } from 'react-i18next';
import { MessageSquare, CheckSquare, MoreHorizontal, Trash2, ArrowRightLeft } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import {
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/Menu';
import { TASK_STATUSES, type TaskStatus } from '@/store/tasks';
import { useMembers } from '@/lib/hooks/members';
import type { ApiTask } from '@/lib/hooks/tasks';
import { cn } from '@/lib/cn';

export function TaskCard({
  task,
  onOpen,
  onMove,
  onDelete,
}: {
  task: ApiTask;
  onOpen: () => void;
  onMove: (s: TaskStatus) => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const { data: members = [] } = useMembers();
  const assignee = members.find((m) => m.id === task.assigneeId);
  const doneSubs = task.subtasks.filter((s) => s.done).length;
  const totalSubs = task.subtasks.length;

  return (
    // The card used to be role="button" with the overflow menu nested inside it,
    // which is invalid and left the menu unreachable by keyboard. The title is
    // the real control now; the card body still opens on click for the mouse.
    <div
      onClick={onOpen}
      className="group cursor-pointer rounded-lg border border-border bg-surface p-3 transition-[border,box-shadow] hover:border-border-strong hover:shadow-[var(--shadow-sm)] focus-within:ring-2 focus-within:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="line-clamp-3 text-start text-sm font-medium text-ink outline-none"
        >
          {task.title}
        </button>
        <MenuRoot>
          <MenuTrigger asChild>
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className="grid size-7 shrink-0 place-items-center rounded-md text-muted opacity-0 transition-[opacity,colors] hover:bg-surface-2 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={t('common.more')}
            >
              <MoreHorizontal className="size-4" />
            </button>
          </MenuTrigger>
          <MenuContent>
            <MenuLabel>{t('tasks.moveTo')}</MenuLabel>
            {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
              <MenuItem key={s} icon={<ArrowRightLeft className="size-4" />} onSelect={() => onMove(s)}>
                {t(`tasks.status.${s}`)}
              </MenuItem>
            ))}
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 className="size-4" />} onSelect={onDelete}>
              {t('tasks.delete')}
            </MenuItem>
          </MenuContent>
        </MenuRoot>
      </div>

      {(totalSubs > 0 || task.comments.length > 0 || assignee || !task.assigneeId) && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs text-muted">
            {totalSubs > 0 && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 tabular-nums',
                  doneSubs === totalSubs && 'text-success',
                )}
              >
                <CheckSquare className="size-3.5" />
                {doneSubs}/{totalSubs}
              </span>
            )}
            {task.comments.length > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <MessageSquare className="size-3.5" />
                {task.comments.length}
              </span>
            )}
          </div>
          {assignee ? (
            <Avatar name={assignee.name} hue={assignee.hue} size={24} />
          ) : (
            <span className="size-6 rounded-full border border-dashed border-border-strong" aria-label={t('tasks.unassigned')} />
          )}
        </div>
      )}
    </div>
  );
}
