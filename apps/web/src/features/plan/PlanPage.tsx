import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, CalendarDays, Megaphone, Trash2, Pencil, DollarSign, BellRing, Image as ImageIcon } from 'lucide-react';
import { useProjectOutlet } from '@/features/projects/ProjectContext';
import { Page, PageHeader } from '@/components/layout/Page';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  useCampaigns,
  useCampaignMutations,
  usePosts,
  usePostMutations,
  type Campaign,
  type Post,
} from '@/lib/hooks/plan';
import { PostDialog } from './PostDialog';
import { CampaignDialog } from './CampaignDialog';
import { platformLabel, statusTone, fmtDate } from './planShared';
import { money as formatMoney } from '@/lib/format';
import { cn } from '@/lib/cn';

export function PlanPage() {
  const { t } = useTranslation();
  const project = useProjectOutlet();
  const [campaignFilter, setCampaignFilter] = useState<string | undefined>(undefined);
  const [postDialog, setPostDialog] = useState<Post | 'new' | null>(null);
  const [campaignDialog, setCampaignDialog] = useState<Campaign | 'new' | null>(null);

  const { data: campaigns = [] } = useCampaigns(project.id);
  const { data: posts = [] } = usePosts(project.id, campaignFilter);
  const postMut = usePostMutations(project.id);
  const campaignMut = useCampaignMutations(project.id);

  const totals = useMemo(() => {
    const acc = { impressions: 0, reach: 0, likes: 0, clicks: 0, spend: 0 };
    for (const p of posts) {
      acc.impressions += p.results.impressions ?? 0;
      acc.reach += p.results.reach ?? 0;
      acc.likes += p.results.likes ?? 0;
      acc.clicks += p.results.clicks ?? 0;
      acc.spend += p.results.spend ?? (p.isPaid ? p.budget ?? 0 : 0);
    }
    return acc;
  }, [posts]);

  return (
    <Page className="max-w-[1200px]">
      <PageHeader
        title={t('plan.title')}
        subtitle={t('plan.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" iconStart={<Megaphone className="size-4" />} onClick={() => setCampaignDialog('new')}>
              {t('plan.newCampaign')}
            </Button>
            <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={() => setPostDialog('new')}>
              {t('plan.newPost')}
            </Button>
          </div>
        }
      />

      {/* Campaign filter strip */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <FilterChip active={!campaignFilter} onClick={() => setCampaignFilter(undefined)} label={t('plan.allPosts')} />
        {campaigns.map((c) => (
          <div key={c.id} className="group relative">
            <FilterChip
              active={campaignFilter === c.id}
              onClick={() => setCampaignFilter(c.id)}
              dot={c.color}
              label={c.name}
              sub={`${fmtDate(c.startDate)} — ${fmtDate(c.endDate)}`}
            />
            {/* `hidden` until hover left this unreachable by keyboard — it is
                now revealed by focus too, and named after its campaign. */}
            <button
              type="button"
              onClick={() => setCampaignDialog(c)}
              className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full border border-border bg-surface text-muted opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-ink"
              aria-label={t('plan.editCampaign', { name: c.name })}
            >
              <Pencil className="size-2.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Analytics summary */}
      {posts.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Stat label={t('plan.metric.impressions')} value={totals.impressions} />
          <Stat label={t('plan.metric.reach')} value={totals.reach} />
          <Stat label={t('plan.metric.likes')} value={totals.likes} />
          <Stat label={t('plan.metric.clicks')} value={totals.clicks} />
          <Stat label={t('plan.metric.spend')} value={totals.spend} money />
        </div>
      )}

      {/* Posts table */}
      {posts.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="size-6" />}
          title={t('plan.empty.title')}
          body={t('plan.empty.body')}
          action={
            <Button variant="primary" iconStart={<Plus className="size-4" />} onClick={() => setPostDialog('new')}>
              {t('plan.newPost')}
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-start text-xs font-medium text-faint">
                <th className="px-4 py-2.5 text-start font-medium">{t('plan.col.post')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('plan.col.platforms')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('plan.col.schedule')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('plan.col.status')}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t('plan.col.results')}</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <PostRow
                  key={p.id}
                  post={p}
                  campaign={campaigns.find((c) => c.id === p.campaignId)}
                  onEdit={() => setPostDialog(p)}
                  onDelete={() => {
                    if (confirm(t('plan.confirmDeletePost'))) postMut.remove.mutate(p.id);
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {postDialog && (
        <PostDialog
          projectId={project.id}
          post={postDialog === 'new' ? null : postDialog}
          campaigns={campaigns}
          onClose={() => setPostDialog(null)}
        />
      )}
      {campaignDialog && (
        <CampaignDialog
          campaign={campaignDialog === 'new' ? null : campaignDialog}
          mutations={campaignMut}
          onClose={() => setCampaignDialog(null)}
          onDeleted={() => {
            if (campaignDialog !== 'new' && campaignFilter === campaignDialog.id) setCampaignFilter(undefined);
          }}
        />
      )}
    </Page>
  );
}

function PostRow({
  post,
  campaign,
  onEdit,
  onDelete,
}: {
  post: Post;
  campaign?: Campaign;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <tr className="border-b border-border last:border-0 transition-colors hover:bg-surface-2/50">
      <td className="px-4 py-3">
        <button onClick={onEdit} className="flex items-center gap-3 text-start outline-none">
          <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface-2">
            {post.imageUrl ? (
              <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImageIcon className="size-4 text-faint" />
            )}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-medium text-ink">{post.title || t('plan.untitled')}</span>
            <span className="flex items-center gap-1.5">
              {campaign && (
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <span className="size-2 rounded-[3px]" style={{ background: campaign.color }} />
                  {campaign.name}
                </span>
              )}
              {post.isPaid && (
                <Badge tone="warning" icon={<DollarSign className="size-3" />}>
                  {t('plan.paid')}
                </Badge>
              )}
            </span>
          </span>
        </button>
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1">
          {post.platforms.length === 0 ? (
            <span className="text-xs text-faint">—</span>
          ) : (
            post.platforms.map((p) => (
              <span key={p} className="rounded bg-surface-2 px-1.5 py-0.5 text-[0.6875rem] text-muted">
                {platformLabel(p)}
              </span>
            ))
          )}
        </div>
      </td>
      <td className="px-3 py-3 text-muted">
        {post.scheduledAt ? (
          <span className="tabular-nums">{fmtDate(post.scheduledAt, true)}</span>
        ) : (
          <span className="text-faint">—</span>
        )}
      </td>
      <td className="px-3 py-3">
        <Badge tone={statusTone[post.status]} dot>
          {t(`plan.status.${post.status}`)}
        </Badge>
      </td>
      <td className="px-3 py-3 text-xs text-muted">
        {post.results.impressions || post.results.likes ? (
          <span className="tabular-nums">
            {(post.results.impressions ?? 0).toLocaleString()} {t('plan.metric.impressions')} ·{' '}
            {(post.results.likes ?? 0).toLocaleString()} {t('plan.metric.likes')}
          </span>
        ) : (
          <span className="text-faint">—</span>
        )}
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center justify-end gap-1">
          {post.reminderAt && (
            <span className="grid size-7 place-items-center text-primary-text" title={t('plan.reminderSet')}>
              <BellRing className="size-3.5" />
            </span>
          )}
          <button onClick={onEdit} className="grid size-7 place-items-center rounded text-muted hover:bg-surface-2 hover:text-ink" aria-label={t('common.edit')}>
            <Pencil className="size-3.5" />
          </button>
          <button onClick={onDelete} className="grid size-7 place-items-center rounded text-muted hover:bg-surface-2 hover:text-danger" aria-label={t('common.remove')}>
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  sub,
  dot,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  sub?: string;
  dot?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-start transition-colors',
        active ? 'border-primary bg-primary-wash' : 'border-border hover:border-border-strong',
      )}
    >
      {dot && <span className="size-2.5 rounded-[3px]" style={{ background: dot }} />}
      <span className="flex flex-col">
        <span className={cn('text-sm font-medium', active ? 'text-primary-text' : 'text-ink')}>{label}</span>
        {sub && <span className="text-[0.6875rem] text-muted">{sub}</span>}
      </span>
    </button>
  );
}

function Stat({ label, value, money }: { label: string; value: number; money?: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-ink-strong">
        {money ? formatMoney(value) : value.toLocaleString()}
      </p>
    </div>
  );
}
