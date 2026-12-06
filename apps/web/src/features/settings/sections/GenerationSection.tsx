import { useTranslation } from 'react-i18next';
import { SettingsBlock, SettingRow } from './SettingsBlock';
import { Select } from '@/components/ui/Select';
import { Segmented } from '@/components/ui/Segmented';
import { useSettings, useUpdateSettings } from '@/lib/hooks/settings';
import { AdminGate } from './AdminOnly';
import { toastError } from '@/lib/toastError';
import { aspectLabel, modelLabel, tierLabel } from '@/lib/catalog';
import { ASPECTS, MODELS, type ModelId, type TierId } from '@/lib/types';

export function GenerationSection() {
  const { t } = useTranslation();
  const { data: s, error, isLoading, refetch } = useSettings();
  const update = useUpdateSettings();
  const onError = (err: unknown) => toastError(err);

  return (
    <AdminGate
      title={t('settings.generation.title')}
      error={error}
      isLoading={isLoading}
      ready={!!s}
      onRetry={() => void refetch()}
    >
    <SettingsBlock title={t('settings.generation.title')} description={t('settings.generation.hint')}>
      <SettingRow label={t('settings.generation.defaultModel')}>
        <Select
          value={s?.defaultModel ?? ''}
          onChange={(e) => update.mutate({ defaultModel: e.target.value as ModelId }, { onError })}
          options={MODELS.map((m) => ({ value: m.id, label: modelLabel(m.id, t) }))}
        />
      </SettingRow>

      <SettingRow label={t('settings.generation.defaultTier')}>
        <Segmented<TierId>
          value={s?.defaultTier ?? 'batch'}
          onChange={(v) => update.mutate({ defaultTier: v }, { onError })}
          ariaLabel={t('settings.generation.defaultTier')}
          options={(['standard', 'flex', 'batch'] as TierId[]).map((id) => ({
            value: id,
            label: tierLabel(id, t),
          }))}
        />
      </SettingRow>

      <SettingRow label={t('settings.generation.defaultAspect')}>
        <Select
          value={s?.defaultAspect ?? ''}
          onChange={(e) => update.mutate({ defaultAspect: e.target.value }, { onError })}
          options={ASPECTS.map((a) => ({ value: a.id, label: `${aspectLabel(a.id, t)} · ${a.ratio}` }))}
        />
      </SettingRow>

      <SettingRow label={t('settings.generation.defaultCount')}>
        <Segmented<string>
          value={String(s?.defaultCount ?? 1)}
          onChange={(v) => update.mutate({ defaultCount: Number(v) }, { onError })}
          ariaLabel={t('settings.generation.defaultCount')}
          options={['1', '2', '4', '6', '8'].map((n) => ({ value: n, label: n }))}
        />
      </SettingRow>
    </SettingsBlock>
    </AdminGate>
  );
}
