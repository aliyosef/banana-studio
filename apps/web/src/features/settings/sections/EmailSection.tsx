import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Plus, Trash2, Send, Save } from 'lucide-react';
import { SettingsBlock, SettingRow } from './SettingsBlock';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { useSettings, useUpdateSettings } from '@/lib/hooks/settings';
import { AdminGate, UndecryptableNotice } from './AdminOnly';
import { toastError } from '@/lib/toastError';
import { useAuth } from '@/store/auth';
import {
  useEmailTemplates,
  useEmailTemplateMutations,
  useSmtpTest,
  type EmailTemplate,
} from '@/lib/hooks/plan';

export function EmailSection() {
  const { t } = useTranslation();
  const { data: s, error, isLoading, refetch } = useSettings();
  const update = useUpdateSettings();
  const smtpTest = useSmtpTest();
  const me = useAuth((u) => u.user);

  const [host, setHost] = useState('');
  const [port, setPort] = useState('587');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [from, setFrom] = useState('');
  const [secure, setSecure] = useState(false);

  useEffect(() => {
    if (!s) return;
    setHost(s.smtpHost);
    setPort(String(s.smtpPort));
    setUser(s.smtpUser);
    setFrom(s.smtpFrom);
    setSecure(s.smtpSecure);
    setPass('');
  }, [s]);

  const saveSmtp = () => {
    update.mutate(
      {
        smtpHost: host,
        smtpPort: Number(port) || 587,
        smtpUser: user,
        smtpFrom: from,
        smtpSecure: secure,
        ...(pass ? { smtpPass: pass } : {}),
      },
      {
        onSuccess: () => {
          toast.success(t('common.saved'));
          setPass('');
        },
        onError: (err) => toastError(err, 'settings.email.saveFailed'),
      },
    );
  };

  const sendTest = () => {
    if (!me?.email) {
      toast.error(t('plan.noEmail'));
      return;
    }
    smtpTest.mutate(me.email, {
      onSuccess: () => toast.success(t('settings.email.testSent', { email: me.email })),
      onError: (err) => toastError(err, 'settings.email.testFailed'),
    });
  };

  return (
    <AdminGate
      title={t('settings.email.smtpTitle')}
      error={error}
      isLoading={isLoading}
      ready={!!s}
      onRetry={() => void refetch()}
    >
    <div className="flex flex-col gap-6">
      <SettingsBlock title={t('settings.email.smtpTitle')} description={t('settings.email.smtpHint')}>
        {s?.smtpPassUndecryptable && (
          <UndecryptableNotice>{t('settings.email.undecryptable')}</UndecryptableNotice>
        )}
        <SettingRow label={t('settings.email.host')}>
          <Input value={host} onChange={(e) => setHost(e.target.value)} placeholder="smtp.gmail.com" dir="ltr" />
        </SettingRow>
        <SettingRow label={t('settings.email.port')}>
          <Input type="number" value={port} onChange={(e) => setPort(e.target.value)} className="w-28" dir="ltr" />
        </SettingRow>
        <SettingRow label={t('settings.email.user')}>
          <Input value={user} onChange={(e) => setUser(e.target.value)} placeholder="you@example.com" dir="ltr" />
        </SettingRow>
        <SettingRow label={t('settings.email.pass')}>
          <Input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder={s?.hasSmtpPass ? s.smtpPassMasked : t('settings.email.passPlaceholder')}
            dir="ltr"
          />
        </SettingRow>
        <SettingRow label={t('settings.email.from')}>
              <Input
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder={t('settings.email.fromPlaceholder')}
            dir="ltr"
          />
        </SettingRow>
        <SettingRow label={t('settings.email.secure')}>
          <Switch checked={secure} onCheckedChange={setSecure} aria-label={t('settings.email.secure')} />
        </SettingRow>
        <div className="mt-2 flex items-center gap-2">
          <Button variant="primary" iconStart={<Save className="size-4" />} onClick={saveSmtp} loading={update.isPending}>
            {t('common.save')}
          </Button>
          <Button variant="secondary" iconStart={<Send className="size-4" />} onClick={sendTest} loading={smtpTest.isPending}>
            {t('settings.email.sendTest')}
          </Button>
        </div>
      </SettingsBlock>

      <TemplatesBlock />
    </div>
    </AdminGate>
  );
}

function TemplatesBlock() {
  const { t } = useTranslation();
  const { data: templates = [] } = useEmailTemplates();
  const m = useEmailTemplateMutations();
  const [editing, setEditing] = useState<EmailTemplate | 'new' | null>(null);

  return (
    <SettingsBlock
      title={t('settings.email.templatesTitle')}
      description={t('settings.email.templatesHint', { sample: '{{client}}' })}
    >
      <div className="flex flex-col gap-2">
        {templates.map((tpl) => (
          <div key={tpl.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{tpl.name}</p>
              <p className="truncate text-xs text-muted">{tpl.subject}</p>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setEditing(tpl)}>
                {t('common.edit')}
              </Button>
              <button
                onClick={() =>
                  m.remove.mutate(tpl.id, { onError: (err) => toastError(err) })
                }
                className="grid size-7 place-items-center rounded text-muted hover:text-danger"
                aria-label={t('common.remove')}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        <Button variant="secondary" iconStart={<Plus className="size-4" />} onClick={() => setEditing('new')} className="self-start">
          {t('settings.email.newTemplate')}
        </Button>
      </div>

      {editing && (
        <TemplateEditor
          template={editing === 'new' ? null : editing}
          mutations={m}
          onClose={() => setEditing(null)}
        />
      )}
    </SettingsBlock>
  );
}

function TemplateEditor({
  template,
  mutations,
  onClose,
}: {
  template: EmailTemplate | null;
  mutations: ReturnType<typeof useEmailTemplateMutations>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(template?.name ?? '');
  const [subject, setSubject] = useState(template?.subject ?? '');
  const [body, setBody] = useState(template?.body ?? '');

  const save = async () => {
    if (!name.trim() || !subject.trim()) {
      toast.error(t('settings.email.templateRequired'));
      return;
    }
    try {
      if (template) await mutations.update.mutateAsync({ id: template.id, patch: { name, subject, body } });
      else await mutations.create.mutateAsync({ name, subject, body });
      toast.success(t('common.saved'));
      onClose();
    } catch (err) {
      toastError(err, 'settings.email.saveFailed');
    }
  };

  return (
    <div className="mt-3 flex flex-col gap-3 rounded-lg border border-border bg-surface-2/40 p-3">
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('settings.email.templateName')} />
      <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('settings.email.templateSubject')} />
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder={t('settings.email.templateBody')} />
      <p className="text-[0.6875rem] text-faint">
        {t('settings.email.templateVars', { vars: '{{client}}, {{project}}, {{date}}' })}
      </p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button size="sm" variant="primary" onClick={save} loading={mutations.create.isPending || mutations.update.isPending}>
          {t('common.save')}
        </Button>
      </div>
    </div>
  );
}
