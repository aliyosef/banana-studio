import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FolderKanban, ImageIcon, ArrowRight, Wand2 } from 'lucide-react';
import { Page } from '@/components/layout/Page';
import { Button } from '@/components/ui/Button';
import { ProjectCard } from '@/features/projects/ProjectCard';
import { GalleryGrid } from '@/features/gallery/GalleryGrid';
import { useProjects } from '@/lib/hooks/projects';
import { useImages } from '@/lib/hooks/images';
import { useAuth } from '@/store/auth';
import { num } from '@/lib/format';

export function OverviewPage() {
  const { t } = useTranslation();
  const name = (useAuth((s) => s.user?.name) ?? '').split(' ')[0] || '👋';
  const { data: projects = [] } = useProjects();
  const { data: images = [] } = useImages();
  const recent = projects.filter((p) => p.status !== 'archived').slice(0, 3);
  const latest = images.slice(0, 10);

  const activeCount = projects.filter((p) => p.status === 'active').length;
  // "This month" from the images themselves, the same window Billing uses.
  // The old tiles invented a spend figure and a queue depth the API never
  // reports, so they were removed rather than left showing made-up numbers.
  const imagesThisMonth = images.filter((im) => im.createdDays < 30).length;

  const stats = [
    { key: 'projects', icon: <FolderKanban className="size-4" />, value: num(activeCount) },
    { key: 'images', icon: <ImageIcon className="size-4" />, value: num(imagesThisMonth) },
  ] as const;

  return (
    <Page>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-ink-strong">
            {t('overview.greeting', { name })}
          </h1>
          <p className="mt-1 text-sm text-muted">{t('overview.subtitle')}</p>
        </div>
        <Button variant="primary" asChild>
          <Link
            to={projects[0] ? `/projects/${projects[0].id}/generate` : '/projects'}
            className="inline-flex items-center gap-2"
          >
            <Wand2 className="size-4" />
            {t('overview.quickGenerate')}
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {stats.map((s) => (
          <div
            key={s.key}
            className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4"
          >
            <span className="inline-flex items-center gap-2 text-sm text-muted">
              <span className="text-primary-text">{s.icon}</span>
              {t(`overview.stat.${s.key}`)}
            </span>
            <span className="text-2xl font-semibold tabular-nums text-ink-strong">{s.value}</span>
          </div>
        ))}
      </div>

      <section className="mt-9">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-md font-semibold text-ink-strong">{t('overview.recentProjects')}</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/projects" className="inline-flex items-center gap-1.5">
              {t('common.viewAll')}
              <ArrowRight className="size-3.5 rtl:rotate-180" />
            </Link>
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-md font-semibold text-ink-strong">{t('overview.recentImages')}</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/gallery" className="inline-flex items-center gap-1.5">
              {t('common.viewAll')}
              <ArrowRight className="size-3.5 rtl:rotate-180" />
            </Link>
          </Button>
        </div>
        <GalleryGrid images={latest} />
      </section>
    </Page>
  );
}
