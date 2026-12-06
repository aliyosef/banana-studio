import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Wand2, Images, Palette, ArrowRight } from 'lucide-react';
import { useProjectOutlet } from './ProjectContext';
import { useProjectImages } from '@/lib/hooks/images';
import { GalleryGrid } from '@/features/gallery/GalleryGrid';
import { Button } from '@/components/ui/Button';
import { num } from '@/lib/format';

export function ProjectOverview() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const { data: allImages = [] } = useProjectImages(project.id);
  const images = allImages.slice(0, 10);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('settings.billing.images')} value={num(project.imageCount)} icon={<Images className="size-4" />} />
        <StatCard label={t('projects.tab.identity')} value={num(project.identity.length)} icon={<Palette className="size-4" />} />
        <Link
          to="generate"
          className="group flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary-wash p-4 outline-none transition-colors hover:bg-primary-wash/80 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary text-on-primary">
              <Wand2 className="size-5" />
            </span>
            <span className="font-medium text-ink-strong">{t('studio.title')}</span>
          </div>
          <ArrowRight className="size-5 text-primary-text transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-md font-semibold text-ink-strong">{t('overview.recentImages')}</h2>
        <Button variant="ghost" size="sm" asChild>
          <Link to="gallery" className="inline-flex items-center gap-1.5">
            {t('common.viewAll')}
            <ArrowRight className="size-3.5 rtl:rotate-180" />
          </Link>
        </Button>
      </div>
      <div className="mt-4">
        <GalleryGrid images={images} />
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
      <span className="grid size-10 place-items-center rounded-lg bg-surface-2 text-muted">{icon}</span>
      <div className="flex flex-col">
        <span className="text-xl font-semibold tabular-nums text-ink-strong">{value}</span>
        <span className="text-xs text-muted">{label.trim() || ''}</span>
      </div>
    </div>
  );
}
