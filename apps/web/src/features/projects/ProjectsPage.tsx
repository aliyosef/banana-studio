import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Search, FolderKanban, SearchX } from 'lucide-react';
import { Page, PageHeader } from '@/components/layout/Page';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/States';
import { Segmented } from '@/components/ui/Segmented';
import { ProjectCard } from './ProjectCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { useProjects } from '@/lib/hooks/projects';
import type { ProjectStatus } from '@/lib/types';

type Filter = 'all' | ProjectStatus;

export function ProjectsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const { data: allProjects = [], isLoading, isError, refetch } = useProjects();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchesFilter = filter === 'all' || p.status === filter;
      const matchesQuery =
        !q || p.name.toLowerCase().includes(q) || p.clientName.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [query, filter, allProjects]);

  return (
    <Page>
      <PageHeader
        title={t('projects.title')}
        subtitle={t('projects.subtitle')}
        actions={
          <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={() => navigate('/projects/new')}>
            {t('projects.new')}
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('projects.searchPlaceholder')}
            iconStart={<Search className="size-4" />}
            type="search"
          />
        </div>
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          ariaLabel={t('projects.title')}
          options={[
            { value: 'all', label: t('common.all') },
            { value: 'active', label: t('projects.status.active') },
            { value: 'draft', label: t('projects.status.draft') },
            { value: 'archived', label: t('projects.status.archived') },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : allProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="size-6" />}
          title={t('projects.empty.title')}
          body={t('projects.empty.body')}
          action={
            <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={() => navigate('/projects/new')}>
              {t('projects.empty.cta')}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-6" />}
          title={t('projects.emptySearch.title')}
          body={t('projects.emptySearch.body', { query })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </Page>
  );
}
