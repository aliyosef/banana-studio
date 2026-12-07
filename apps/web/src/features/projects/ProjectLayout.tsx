import { NavLink, Outlet, useParams, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { useProject } from '@/lib/hooks/projects';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { useSetTopbarSlot } from './ProjectContext';
import { cn } from '@/lib/cn';

const statusTone = { active: 'success', draft: 'warning', archived: 'neutral' } as const;

const TABS = [
  { to: '', key: 'overview', end: true },
  { to: 'generate', key: 'generate', end: false },
  { to: 'canvas', key: 'canvas', end: false },
  { to: 'gallery', key: 'gallery', end: false },
  { to: 'plan', key: 'plan', end: false },
  { to: 'identity', key: 'identity', end: false },
  { to: 'tasks', key: 'tasks', end: false },
  { to: 'notes', key: 'notes', end: false },
  { to: 'client', key: 'client', end: false },
] as const;

export function ProjectLayout() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data: project, isLoading, isError } = useProject(id);

  useSetTopbarSlot(
    project ? (
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="size-2.5 shrink-0 rounded-[4px]" style={{ background: project.accent }} />
        <div className="flex min-w-0 items-center gap-2">
          {/* Client and project names are user text: in an RTL page the
              paragraph direction would otherwise throw their punctuation to
              the wrong end ("Aurora Coffee Co." → ".Aurora Coffee Co"). */}
          <span dir="auto" className="truncate text-sm font-semibold text-ink-strong">
            {project.name}
          </span>
          <span className="hidden text-faint sm:inline">·</span>
          <span dir="auto" className="hidden truncate text-sm text-muted sm:inline">
            {project.clientName}
          </span>
        </div>
      </div>
    ) : null,
    // Name and client are in the slot, so a rename must re-render it — keying
    // on the id alone left the old name in the topbar until a route change.
    [project?.id, project?.name, project?.clientName, project?.accent, t],
  );

  if (isLoading) {
    return (
      <div className="grid h-64 place-items-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }
  if (isError || !project) return <Navigate to="/projects" replace />;

  return (
    <div className="flex flex-col">
      <div className="border-b border-border bg-surface-2/40">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <div className="flex items-center gap-3 pt-6">
            <Avatar name={project.clientName} hue={200} size={40} />
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <h1 dir="auto" className="truncate text-lg font-semibold text-ink-strong">
                  {project.name}
                </h1>
                <Badge tone={statusTone[project.status]} dot>
                  {t(`projects.status.${project.status}`)}
                </Badge>
              </div>
              <p dir="auto" className="truncate text-sm text-muted">
                {project.clientName}
              </p>
            </div>
          </div>

          <nav className="mt-4 flex items-center gap-1 overflow-x-auto">
            {TABS.map((tab) => (
              <NavLink
                key={tab.key}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium outline-none transition-colors',
                    'focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'border-primary text-ink-strong'
                      : 'border-transparent text-muted hover:text-ink',
                  )
                }
              >
                {t(`projects.tab.${tab.key}`)}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <Outlet context={project} />
    </div>
  );
}
