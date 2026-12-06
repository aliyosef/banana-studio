import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { LogoMark } from '@/components/ui/Logo';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/controls/ThemeToggle';
import { LangToggle } from '@/components/controls/LangToggle';
import { useAuth } from '@/store/auth';
import { ApiError } from '@/lib/api';

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const login = useAuth((s) => s.login);
  // A redirect here can carry a reason, e.g. after changing the password the
  // server revokes every session and we bounce back with `notice`.
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('auth.signInFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel — the darkroom mood */}
      <div className="relative hidden overflow-hidden bg-surface-2 lg:block">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(120% 120% at 20% 10%, oklch(0.32 0.06 152 / 0.5), transparent 55%), radial-gradient(100% 100% at 90% 90%, oklch(0.5 0.09 66 / 0.28), transparent 50%)',
          }}
        />
        <div className="absolute inset-0 surface-grid opacity-60" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-elevated/70 ring-1 ring-border backdrop-blur">
              <LogoMark size={26} />
            </span>
            <span className="text-md font-semibold text-ink-strong">{t('common.appName')}</span>
          </div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-md text-2xl font-semibold leading-snug text-balance text-ink-strong"
          >
            {t('auth.tagline')}
          </motion.p>
          <div className="h-11" />
        </div>
      </div>

      {/* Form panel */}
      <div className="relative flex flex-col">
        <div className="absolute inset-inline-end-4 top-4 flex items-center gap-1">
          <LangToggle />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-16">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm"
          >
            <div className="mb-8 flex flex-col items-start gap-3 lg:hidden">
              <LogoMark size={32} />
            </div>
            <h1 className="text-2xl font-semibold text-ink-strong">{t('auth.welcome')}</h1>
            <p className="mt-1.5 text-sm text-muted">{t('auth.subtitle')}</p>
            {notice === 'passwordChanged' && (
              <p className="mt-4 rounded-md bg-primary-wash px-3 py-2 text-sm text-primary-text">
                {t('auth.passwordChangedNotice')}
              </p>
            )}

            <form className="mt-8 flex flex-col gap-4" onSubmit={onSubmit}>
              <Field label={t('auth.email')}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="email"
                    autoComplete="email"
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    iconStart={<Mail className="size-4" />}
                  />
                )}
              </Field>
              <Field label={t('auth.password')}>
                {({ id }) => (
                  <Input
                    id={id}
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    iconStart={<Lock className="size-4" />}
                  />
                )}
              </Field>
              {error && (
                <p className="rounded-md bg-danger-wash px-3 py-2 text-sm text-danger">{error}</p>
              )}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                iconEnd={!loading && <ArrowRight className="size-4 rtl:rotate-180" />}
              >
                {t('auth.signIn')}
              </Button>
            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
