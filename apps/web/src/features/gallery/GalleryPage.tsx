import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Images } from 'lucide-react';
import { Page, PageHeader } from '@/components/layout/Page';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, LoadingGrid } from '@/components/ui/States';
import { GalleryGrid } from './GalleryGrid';
import { useImages } from '@/lib/hooks/images';
import { useProjects } from '@/lib/hooks/projects';
import { modelLabel } from '@/lib/catalog';
import { MODELS, type ModelId } from '@/lib/types';

export function GalleryPage() {
  const { t } = useTranslation();
  const [project, setProject] = useState('all');
  const [model, setModel] = useState('all');
  const [sharedOnly, setSharedOnly] = useState(false);
  const { data: projects = [] } = useProjects();
  const {
    data: filtered = [],
    isLoading,
    isError,
    refetch,
  } = useImages({
    projectId: project === 'all' ? undefined : project,
    model: model === 'all' ? undefined : (model as ModelId),
    sharedOnly,
  });

  return (
    <Page>
      <PageHeader title={t('gallery.title')} subtitle={t('gallery.subtitle')} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="w-44">
          <Select
            aria-label={t('gallery.filterProject')}
            value={project}
            onChange={(e) => setProject(e.target.value)}
            options={[
              { value: 'all', label: t('gallery.filterProject') },
              ...projects.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label={t('gallery.filterModel')}
            value={model}
            onChange={(e) => setModel(e.target.value)}
            options={[
              { value: 'all', label: t('gallery.filterModel') },
              ...MODELS.map((m) => ({ value: m.id, label: modelLabel(m.id as ModelId, t) })),
            ]}
          />
        </div>
        <label className="ms-auto inline-flex cursor-pointer items-center gap-2.5 text-sm text-muted">
          {t('gallery.filterShared')}
          <Switch checked={sharedOnly} onCheckedChange={setSharedOnly} aria-label={t('gallery.filterShared')} />
        </label>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <LoadingGrid count={8} itemClassName="aspect-[4/3] rounded-lg" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Images className="size-6" />} title={t('gallery.empty.title')} body={t('gallery.empty.body')} />
      ) : (
        <GalleryGrid images={filtered} />
      )}
    </Page>
  );
}
