import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, KeyRound, Check } from 'lucide-react';
import { toast } from 'sonner';
import { SettingsBlock } from './SettingsBlock';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useSettings, useUpdateSettings } from '@/lib/hooks/settings';
import { AdminGate, UndecryptableNotice } from './AdminOnly';
import { toastError } from '@/lib/toastError';

export function ApiSection() {
  const { t } = useTranslation();
  const { data, error, isLoading, refetch } = useSettings();
  const update = useUpdateSettings();
  const [reveal, setReveal] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [endpoint, setEndpoint] = useState('');

  useEffect(() => {
    if (data) setEndpoint(data.endpoint);
  }, [data]);

  const save = () => {
    update.mutate(
      { apiKey: apiKey || undefined, endpoint },
      {
        onSuccess: () => {
          toast.success(t('common.saved'));
          setApiKey('');
        },
        onError: (err) => toastError(err, 'settings.api.saveFailed'),
      },
    );
  };

  return (
    <AdminGate
      title={t('settings.api.title')}
      error={error}
      isLoading={isLoading}
      ready={!!data}
      onRetry={() => void refetch()}
    >
    <SettingsBlock title={t('settings.api.title')}>
      {data?.apiKeyUndecryptable && (
        <UndecryptableNotice>{t('settings.api.undecryptable')}</UndecryptableNotice>
      )}
      <Field label={t('settings.api.apiKey')} hint={t('settings.api.apiKeyHint')}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            type={reveal ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={data?.hasApiKey ? data.apiKeyMasked : t('settings.api.apiKeyPlaceholder')}
            iconStart={<KeyRound className="size-4" />}
            iconEnd={
              <button
                type="button"
                onClick={() => setReveal((v) => !v)}
                className="pointer-events-auto text-faint transition-colors hover:text-ink"
                aria-label={reveal ? t('settings.api.hide') : t('settings.api.reveal')}
              >
                {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            }
            className="font-mono text-sm"
          />
        )}
      </Field>

      <Field label={t('settings.api.endpoint')} hint={t('settings.api.endpointHint')}>
        {({ id }) => (
          <Input id={id} value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="font-mono text-sm" />
        )}
      </Field>

      <div className="flex justify-end">
        <Button variant="primary" onClick={save} loading={update.isPending} iconStart={<Check className="size-4" />}>
          {t('common.save')}
        </Button>
      </div>
    </SettingsBlock>
    </AdminGate>
  );
}
