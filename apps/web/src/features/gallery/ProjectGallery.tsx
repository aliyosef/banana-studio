import { useTranslation } from 'react-i18next';
import { Images, Wand2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { useProjectImages } from '@/lib/hooks/images';
import { GalleryGrid } from './GalleryGrid';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, LoadingGrid } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';

export function ProjectGallery() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const { data: images = [], isLoading, isError, refetch } = useProjectImages(project.id);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <LoadingGrid count={8} itemClassName="aspect-[4/3] rounded-lg" />
      ) : images.length === 0 ? (
        <EmptyState
          icon={<Images className="size-6" />}
          title={t('gallery.empty.title')}
          body={t('gallery.empty.body')}
          action={
            <Button variant="primary" asChild>
              <Link to="../generate" className="inline-flex items-center gap-2">
                <Wand2 className="size-4" />
                {t('studio.generate')}
              </Link>
            </Button>
          }
        />
      ) : (
        <GalleryGrid images={images} />
      )}
    </div>
  );
}
