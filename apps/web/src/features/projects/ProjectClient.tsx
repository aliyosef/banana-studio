import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';
import { useProjectOutlet } from './ProjectContext';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const statusTone = { active: 'success', draft: 'warning', archived: 'neutral' } as const;

export function ProjectClient() {
  const { t } = useTranslation();
  const project = useProjectOutlet();

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex items-center gap-4 border-b border-border p-5">
          <Avatar name={project.clientName} hue={200} size={52} />
          <div className="min-w-0 flex-1">
            {/* dir="auto" so a Latin client name keeps its own punctuation
                order inside the Arabic (RTL) layout. */}
            <h2 dir="auto" className="truncate text-lg font-semibold text-ink-strong">
              {project.clientName}
            </h2>
            <p dir="auto" className="truncate text-sm text-muted">
              {project.name}
            </p>
          </div>
          <Badge tone={statusTone[project.status]} dot>
            {t(`projects.status.${project.status}`)}
          </Badge>
        </div>

        <div className="p-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">
            {t('projects.form.clientDetails')}
          </h3>
          <p className="max-w-prose text-sm leading-relaxed text-ink">{project.clientDetails}</p>
        </div>

        <div className="flex justify-end border-t border-border p-4">
          <Button variant="secondary" asChild>
            <Link to="../edit" className="inline-flex items-center gap-2">
              <Pencil className="size-4" />
              {t('common.edit')}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
