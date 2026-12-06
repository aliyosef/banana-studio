import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StickyNote, Send, Trash2 } from 'lucide-react';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { useNotes, useNoteMutations } from '@/lib/hooks/notes';
import { useAuth } from '@/store/auth';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, LoadingGrid } from '@/components/ui/States';
import { toastError } from '@/lib/toastError';
import { relativeFrom } from '@/lib/format';

export function NotesPage() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const { data: list = [], isLoading, isError, refetch } = useNotes(project.id);
  const { create, remove } = useNoteMutations(project.id);
  const me = useAuth((s) => s.user);
  const [draft, setDraft] = useState('');

  const post = () => {
    const body = draft.trim();
    if (!body) return;
    // Clear only once the server has it — wiping the box first lost the note
    // outright whenever the request failed.
    create.mutate(body, {
      onSuccess: () => setDraft(''),
      onError: (err) => toastError(err, 'notes.postFailed'),
    });
  };

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-ink-strong">{t('notes.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('notes.subtitle')}</p>
      </div>

      {/* Composer */}
      <div className="mb-6 flex gap-3">
        <Avatar name={me?.name ?? '?'} hue={me?.hue ?? 152} size={36} className="mt-0.5" />
        <div className="flex-1">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('notes.placeholder')}
            rows={2}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') post();
            }}
          />
          <div className="mt-2 flex justify-end">
            <Button
              variant="primary"
              size="sm"
              onClick={post}
              disabled={!draft.trim()}
              loading={create.isPending}
              iconStart={<Send className="size-3.5" />}
            >
              {t('notes.post')}
            </Button>
          </div>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <LoadingGrid count={3} className="flex flex-col gap-3" itemClassName="h-24 rounded-xl" />
      ) : list.length === 0 ? (
        <EmptyState icon={<StickyNote className="size-6" />} title={t('notes.empty')} body={t('notes.emptyBody')} />
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((n) => {
            return (
              <li key={n.id} className="group flex gap-3 rounded-xl border border-border bg-surface p-4">
                <Avatar name={n.author?.name ?? '?'} hue={n.author?.hue ?? 200} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-ink">{n.author?.name ?? '—'}</span>
                    <span className="text-xs text-faint">{relativeFrom(new Date(n.at).getTime(), t)}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">{n.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    remove.mutate(n.id, {
                      onError: (err) => toastError(err, 'notes.deleteFailed'),
                    })
                  }
                  className="grid size-8 shrink-0 place-items-center rounded-md text-muted opacity-0 transition-opacity hover:bg-danger-wash hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={t('notes.delete')}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
