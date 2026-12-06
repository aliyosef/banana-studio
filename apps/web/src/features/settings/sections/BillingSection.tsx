import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SettingsBlock } from './SettingsBlock';
import { useImages } from '@/lib/hooks/images';
import { Skeleton } from '@/components/ui/Skeleton';
import { estimateCost, modelLabel, tierLabel } from '@/lib/catalog';
import { money, num } from '@/lib/format';
import { MODELS, TIERS, type ModelId, type TierId } from '@/lib/types';

function Bar({ label, value, total, hue }: { label: string; value: number; total: number; hue: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink">{label}</span>
        <span className="tabular-nums text-muted">{num(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out)]"
          style={{ width: `${pct}%`, background: `oklch(0.62 0.12 ${hue})` }}
        />
      </div>
    </div>
  );
}

export function BillingSection() {
  const { t } = useTranslation();
  const { data: images, isLoading } = useImages();
  const tierHue: Record<TierId, number> = { standard: 152, flex: 66, batch: 220 };
  const modelHue: Record<ModelId, number> = {
    'nano-banana-pro': 152,
    'nano-banana-2-1': 108,
    'nano-banana-2': 66,
    'nano-banana-2-lite': 38,
    'nano-banana': 220,
  };

  const usage = useMemo(() => {
    const list = images ?? [];
    const monthly = list.filter((im) => im.createdDays < 30);
    const byTier = TIERS.map((ti) => ({
      tier: ti.id,
      value: monthly.filter((im) => im.tier === ti.id).length,
    }));
    const byModel = MODELS.map((m) => ({
      model: m.id,
      value: monthly.filter((im) => im.model === m.id).length,
    }));
    const spend = monthly.reduce((sum, im) => sum + estimateCost(im.model, im.tier, 1), 0);
    return { imagesThisMonth: monthly.length, spend, byTier, byModel };
  }, [images]);

  const tierTotal = usage.byTier.reduce((a, b) => a + b.value, 0);
  const modelTotal = usage.byModel.reduce((a, b) => a + b.value, 0);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-5">
          <span className="text-sm text-muted">{t('settings.billing.images')}</span>
          <span className="text-2xl font-semibold tabular-nums text-ink-strong">{num(usage.imagesThisMonth)}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-surface p-5">
          <span className="text-sm text-muted">{t('settings.billing.spend')}</span>
          <span className="text-2xl font-semibold tabular-nums text-ink-strong">{money(usage.spend)}</span>
        </div>
      </div>

      <SettingsBlock title={t('settings.billing.byTier')}>
        {usage.byTier.map((row) => (
          <Bar key={row.tier} label={tierLabel(row.tier, t)} value={row.value} total={tierTotal} hue={tierHue[row.tier]} />
        ))}
      </SettingsBlock>

      <SettingsBlock title={t('settings.billing.byModel')}>
        {usage.byModel.map((row) => (
          <Bar key={row.model} label={modelLabel(row.model, t)} value={row.value} total={modelTotal} hue={modelHue[row.model]} />
        ))}
        <p className="text-xs text-faint">{t('settings.billing.note')}</p>
      </SettingsBlock>
    </div>
  );
}
