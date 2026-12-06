import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Database,
  UserCog,
  ClipboardCheck,
  PartyPopper,
  Check,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Plug,
  ServerCog,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LogoMark } from '@/components/ui/Logo';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/controls/ThemeToggle';
import { LangToggle } from '@/components/controls/LangToggle';
import { cn } from '@/lib/cn';
import { testDbConnection, runInstall, getInstallStatus } from '@/lib/setup';

type Step = 0 | 1 | 2 | 3;
const STEP_KEYS = ['database', 'admin', 'review', 'done'] as const;
const STEP_ICONS = [
  <Database className="size-4" />,
  <UserCog className="size-4" />,
  <ClipboardCheck className="size-4" />,
  <PartyPopper className="size-4" />,
];

export function InstallerPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [db, setDb] = useState({ host: 'localhost', port: '3306', name: 'banana_studio', user: 'root', password: '' });
  const [admin, setAdmin] = useState({ name: '', email: '', password: '', confirm: '' });
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [installing, setInstalling] = useState(false);
  // Setup runs once. Asking the API up front means an already-installed
  // instance says so immediately, instead of showing a form whose every button
  // will be refused.
  const [closed, setClosed] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    getInstallStatus()
      .then((s) => alive && setClosed(s.installed))
      .catch(() => alive && setClosed(false)); // API unreachable: let them try.
    return () => {
      alive = false;
    };
  }, []);

  const testConnection = async () => {
    setTestState('testing');
    setError(null);
    try {
      const res = await testDbConnection({
        host: db.host.trim(),
        port: Number(db.port) || 3306,
        name: db.name.trim(),
        user: db.user.trim(),
        password: db.password,
      });
      if (res.ok) {
        setTestState('ok');
      } else {
        setTestState('error');
        setError(res.message);
      }
    } catch (err) {
      setTestState('error');
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  /** The API enforces these too; checking here keeps the message immediate. */
  const adminReady =
    admin.name.trim().length >= 2 &&
    /.+@.+[.].+/.test(admin.email) &&
    admin.password.length >= 12 &&
    /(?=.*[A-Za-z])(?=.*[0-9])/.test(admin.password) &&
    admin.password === admin.confirm;

  const install = async () => {
    setInstalling(true);
    setError(null);
    try {
      await runInstall({
        name: admin.name.trim(),
        email: admin.email.trim(),
        password: admin.password,
      });
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(90% 70% at 50% -10%, oklch(0.4 0.07 152 / 0.18), transparent 60%)',
        }}
      />
      <div className="absolute inset-inline-end-4 top-4 flex items-center gap-1">
        <LangToggle />
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-xl">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-surface ring-1 ring-border">
            <LogoMark size={26} />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-ink-strong">{t('installer.title')}</h1>
            <p className="mt-1 text-sm text-muted">{t('installer.subtitle')}</p>
          </div>
        </div>

        {/* Stepper — hidden once setup is closed; there are no steps left to take. */}
        <ol className={cn('mb-6 flex items-center justify-center gap-2', closed && 'hidden')}>
          {STEP_KEYS.map((key, i) => (
            <li key={key} className="flex items-center gap-2">
              <div
                className={cn(
                  'flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                  i === step
                    ? 'bg-primary text-on-primary'
                    : i < step
                      ? 'bg-primary-wash text-primary-text'
                      : 'bg-surface-2 text-faint',
                )}
              >
                {i < step ? <Check className="size-3.5" /> : STEP_ICONS[i]}
                <span className="hidden sm:inline">{t(`installer.step.${key}`)}</span>
              </div>
              {i < STEP_KEYS.length - 1 && (
                <span className={cn('h-px w-4', i < step ? 'bg-primary' : 'bg-border')} />
              )}
            </li>
          ))}
        </ol>

        {closed ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 text-center shadow-[var(--shadow-md)]">
            <span className="grid size-11 place-items-center rounded-full bg-primary-wash text-primary-text">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink-strong">{t('installer.closed.title')}</h2>
              <p className="mt-1 text-sm text-muted">{t('installer.closed.hint')}</p>
            </div>
            <Button onClick={() => navigate('/login')}>
              {t('installer.closed.cta')}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-md)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="p-6"
            >
              {step === 0 && (
                <div className="flex flex-col gap-4">
                  <StepHead icon={<Database className="size-5" />} title={t('installer.database.title')} hint={t('installer.database.hint')} />
                  <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                    <Field label={t('installer.database.host')}>
                      {({ id }) => <Input id={id} value={db.host} onChange={(e) => setDb({ ...db, host: e.target.value })} dir="ltr" />}
                    </Field>
                    <Field label={t('installer.database.port')}>
                      {({ id }) => <Input id={id} value={db.port} onChange={(e) => setDb({ ...db, port: e.target.value })} className="sm:w-24" dir="ltr" />}
                    </Field>
                  </div>
                  <Field label={t('installer.database.name')}>
                    {({ id }) => <Input id={id} value={db.name} onChange={(e) => setDb({ ...db, name: e.target.value })} dir="ltr" />}
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('installer.database.user')}>
                      {({ id }) => <Input id={id} value={db.user} onChange={(e) => setDb({ ...db, user: e.target.value })} dir="ltr" />}
                    </Field>
                    <Field label={t('installer.database.password')}>
                      {({ id }) => <Input id={id} type="password" value={db.password} onChange={(e) => setDb({ ...db, password: e.target.value })} dir="ltr" />}
                    </Field>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant={testState === 'ok' ? 'primary' : 'secondary'}
                      onClick={testConnection}
                      disabled={testState === 'testing'}
                      iconStart={
                        testState === 'testing' ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : testState === 'ok' ? (
                          <Check className="size-4" />
                        ) : (
                          <Plug className="size-4" />
                        )
                      }
                    >
                      {testState === 'testing'
                        ? t('installer.database.testing')
                        : testState === 'ok'
                          ? t('installer.database.ok')
                          : t('installer.database.test')}
                    </Button>
                    {testState === 'ok' && (
                      <span className="text-sm text-success">{t('installer.database.ok')}</span>
                    )}
                    {testState === 'error' && error && (
                      <span className="text-sm text-danger">{error}</span>
                    )}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-col gap-4">
                  <StepHead icon={<UserCog className="size-5" />} title={t('installer.admin.title')} hint={t('installer.admin.hint')} />
                  <Field label={t('installer.admin.name')}>
                    {({ id }) => <Input id={id} value={admin.name} onChange={(e) => setAdmin({ ...admin, name: e.target.value })} />}
                  </Field>
                  <Field label={t('installer.admin.email')}>
                    {({ id }) => <Input id={id} type="email" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} dir="ltr" />}
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('installer.admin.password')}>
                      {({ id }) => <Input id={id} type="password" value={admin.password} onChange={(e) => setAdmin({ ...admin, password: e.target.value })} dir="ltr" />}
                    </Field>
                    <Field label={t('installer.admin.confirm')}>
                      {({ id }) => <Input id={id} type="password" value={admin.confirm} onChange={(e) => setAdmin({ ...admin, confirm: e.target.value })} dir="ltr" />}
                    </Field>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-col gap-4">
                  <StepHead icon={<ServerCog className="size-5" />} title={t('installer.review.title')} hint={t('installer.review.hint')} />
                  <ReviewBlock title={t('installer.review.database')}>
                    <ReviewRow k={t('installer.database.host')} v={`${db.host}:${db.port}`} />
                    <ReviewRow k={t('installer.database.name')} v={db.name} />
                    <ReviewRow k={t('installer.database.user')} v={db.user} />
                  </ReviewBlock>
                  <ReviewBlock title={t('installer.review.admin')}>
                    <ReviewRow k={t('installer.admin.name')} v={admin.name || '—'} />
                    <ReviewRow k={t('installer.admin.email')} v={admin.email || '—'} />
                  </ReviewBlock>
                  {error && <p className="text-sm text-danger">{error}</p>}
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-col items-center gap-4 py-6 text-center">
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="grid size-16 place-items-center rounded-full bg-success-wash text-success"
                  >
                    <Check className="size-8" />
                  </motion.span>
                  <div>
                    <h2 className="text-lg font-semibold text-ink-strong">{t('installer.done.title')}</h2>
                    <p className="mt-1 text-sm text-muted">{t('installer.done.body')}</p>
                  </div>
                  <Button variant="primary" size="lg" onClick={() => navigate('/login')} iconEnd={<ArrowRight className="size-4 rtl:rotate-180" />}>
                    {t('installer.done.cta')}
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer nav */}
          {step < 3 && (
            <div className="flex items-center justify-between border-t border-border bg-surface-2/40 px-6 py-4">
              <Button
                variant="ghost"
                onClick={() => setStep((s) => Math.max(0, s - 1) as Step)}
                disabled={step === 0}
                iconStart={<ArrowLeft className="size-4 rtl:rotate-180" />}
              >
                {t('common.back')}
              </Button>
              {step === 2 ? (
                <Button variant="primary" onClick={install} loading={installing}>
                  {installing ? t('installer.review.installing') : t('installer.review.install')}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    setError(null);
                    setStep((s) => (s + 1) as Step);
                  }}
                  disabled={(step === 0 && testState !== 'ok') || (step === 1 && !adminReady)}
                  iconEnd={<ArrowRight className="size-4 rtl:rotate-180" />}
                >
                  {t('common.next')}
                </Button>
              )}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

function StepHead({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary-text">{icon}</span>
      <div>
        <h2 className="text-md font-semibold text-ink-strong">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{hint}</p>
      </div>
    </div>
  );
}

function ReviewBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface-2/40 p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">{title}</h3>
      <dl className="flex flex-col gap-1.5">{children}</dl>
    </div>
  );
}

function ReviewRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <dt className="text-muted">{k}</dt>
      <dd className="truncate font-medium text-ink" dir="ltr">{v}</dd>
    </div>
  );
}
