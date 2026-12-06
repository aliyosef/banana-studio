import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { SettingsBlock } from './SettingsBlock';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useChangePassword, isStrongEnough, PASSWORD_MIN_LENGTH } from '@/lib/hooks/account';
import { toastError } from '@/lib/toastError';
import { useAuth } from '@/store/auth';

export function AccountSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const forgetSession = useAuth((s) => s.forgetSession);
  const changePassword = useChangePassword();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (next !== confirm) {
      setError(t('settings.account.mismatch'));
      return;
    }
    if (!isStrongEnough(next)) {
      setError(t('settings.account.tooWeak'));
      return;
    }
    changePassword.mutate(
      { currentPassword: current, newPassword: next },
      {
        // The server revokes every session on success, so the tokens in this tab
        // are already dead — drop them locally instead of letting the next
        // request 401 into a confusing refresh loop.
        onSuccess: () => {
          toast.success(t('settings.account.changed'));
          forgetSession();
          navigate('/login', { replace: true, state: { notice: 'passwordChanged' } });
        },
        onError: (err) => toastError(err, 'settings.account.failed'),
      },
    );
  };

  const filled = current.length > 0 && next.length > 0 && confirm.length > 0;

  return (
    <SettingsBlock
      title={t('settings.account.title')}
      description={t('settings.account.hint')}
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field label={t('settings.account.current')}>
          {({ id }) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              iconStart={<Lock className="size-4" />}
            />
          )}
        </Field>
        <Field label={t('settings.account.new')} hint={t('settings.account.rules')}>
          {({ id, describedBy }) => (
            <Input
              id={id}
              type="password"
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              aria-describedby={describedBy}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              iconStart={<Lock className="size-4" />}
            />
          )}
        </Field>
        <Field label={t('settings.account.confirm')}>
          {({ id }) => (
            <Input
              id={id}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              iconStart={<Lock className="size-4" />}
            />
          )}
        </Field>
        {error && (
          <p role="alert" className="rounded-md bg-danger-wash px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            disabled={!filled}
            loading={changePassword.isPending}
          >
            {t('settings.account.submit')}
          </Button>
        </div>
      </form>
    </SettingsBlock>
  );
}
