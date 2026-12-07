import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Project } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { relativeDays } from '@/lib/format';

const statusTone = {
  active: 'success',
  draft: 'warning',
  archived: 'neutral',
} as const;

export function ProjectCard({ project }: { project: Project }) {
  const { t } = useTranslation();

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface outline-none transition-[border,box-shadow,transform] duration-200 ease-[var(--ease-out)] hover:border-border-strong hover:shadow-[var(--shadow-md)] focus-visible:ring-2 focus-visible:ring-ring"
    >
        {/* palette band — the project's identity at a glance */}
        <div className="relative h-24 overflow-hidden">
          <div className="flex h-full">
            {project.palette.map((c, i) => (
              <div
                key={i}
                className="h-full flex-1 transition-[flex] duration-300 ease-[var(--ease-out)] group-hover:[&:first-child]:flex-[1.6]"
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="absolute inset-inline-end-3 top-3">
            <Badge tone={statusTone[project.status]} dot>
              {t(`projects.status.${project.status}`)}
            </Badge>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex flex-col gap-0.5">
            {/* dir="auto" so a Latin client name keeps its own punctuation
                order inside the Arabic (RTL) layout. */}
            <h3 dir="auto" className="truncate font-semibold text-ink-strong">
              {project.name}
            </h3>
            <p dir="auto" className="truncate text-sm text-muted">
              {project.clientName}
            </p>
          </div>

          <div className="mt-auto flex items-center justify-between text-xs text-muted">
            <span className="font-medium text-ink">
              {t('projects.card.images', { count: project.imageCount })}
            </span>
            <span>{t('projects.card.lastActive', { when: relativeDays(project.lastActiveDays, t) })}</span>
          </div>
        </div>
    </Link>
  );
}
