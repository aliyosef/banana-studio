import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { DialogContent, DialogRoot } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useCampaignMutations } from '@/lib/hooks/plan';
import type { Campaign } from '@/lib/hooks/plan';
import { toDateInput, fromDateInput } from './planShared';
import { cn } from '@/lib/cn';

const COLORS = [
  'oklch(0.62 0.13 150)',
  'oklch(0.7 0.15 60)',
  'oklch(0.6 0.16 25)',
  'oklch(0.6 0.13 260)',
  'oklch(0.65 0.16 330)',
  'oklch(0.7 0.14 200)',
];

export function CampaignDialog({
  campaign,
  mutations,
  onClose,
  onDeleted,
}: {
  campaign: Campaign | null;
  mutations: ReturnType<typeof useCampaignMutations>;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(campaign?.name ?? '');
  const [description, setDescription] = useState(campaign?.description ?? '');
  const [color, setColor] = useState(campaign?.color ?? COLORS[0]);
  const [startDate, setStartDate] = useState(toDateInput(campaign?.startDate) || toDateInput(new Date().toISOString()));
  const [endDate, setEndDate] = useState(toDateInput(campaign?.endDate));

  const save = async () => {
    if (!name.trim()) {
      toast.error(t('plan.campaignNameRequired'));
      return;
    }
    const s = fromDateInput(startDate);
    const e = fromDateInput(endDate);
    if (!s || !e) {
      toast.error(t('plan.campaignDatesRequired'));
      return;
    }
    const body = { name, description, color, startDate: s, endDate: e };
    try {
      if (campaign) await mutations.update.mutateAsync({ id: campaign.id, patch: body });
      else await mutations.create.mutateAsync(body);
      toast.success(t('common.saved'));
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('plan.saveFailed'));
    }
  };

  return (
    <DialogRoot open onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="md" title={campaign ? t('plan.editCampaign') : t('plan.newCampaign')}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-faint">{t('plan.campaignName')}</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('plan.campaignNamePlaceholder')} autoFocus />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-faint">{t('plan.campaignDesc')}</span>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-faint">{t('plan.startDate')}</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-sm text-ink outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-faint">{t('plan.endDate')}</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 rounded-md border border-border bg-surface px-2.5 text-sm text-ink outline-none focus:border-border-strong focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-faint">{t('plan.color')}</span>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn('size-7 rounded-md border-2', color === c ? 'border-ink-strong' : 'border-transparent')}
                  style={{ background: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
          {campaign ? (
            <Button
              variant="ghost"
              iconStart={<Trash2 className="size-4" />}
              onClick={() => {
                if (confirm(t('plan.confirmDeleteCampaign'))) {
                  mutations.remove.mutate(campaign.id, {
                    onSuccess: () => {
                      onDeleted();
                      onClose();
                    },
                  });
                }
              }}
            >
              {t('common.remove')}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={save} loading={mutations.create.isPending || mutations.update.isPending}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}
