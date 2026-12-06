import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  SlidersHorizontal,
  KeyRound,
  Wand2,
  Users,
  Receipt,
  Mail,
  Lock,
} from 'lucide-react';
import { Page, PageHeader } from '@/components/layout/Page';
import { cn } from '@/lib/cn';
import { GeneralSection } from './sections/GeneralSection';
import { ApiSection } from './sections/ApiSection';
import { GenerationSection } from './sections/GenerationSection';
import { MembersSection } from './sections/MembersSection';
import { BillingSection } from './sections/BillingSection';
import { EmailSection } from './sections/EmailSection';
import { AccountSection } from './sections/AccountSection';

type SectionId = 'general' | 'account' | 'api' | 'generation' | 'email' | 'members' | 'billing';

const SECTIONS: { id: SectionId; icon: React.ReactNode }[] = [
  { id: 'general', icon: <SlidersHorizontal className="size-[18px]" /> },
  { id: 'account', icon: <Lock className="size-[18px]" /> },
  { id: 'api', icon: <KeyRound className="size-[18px]" /> },
  { id: 'generation', icon: <Wand2 className="size-[18px]" /> },
  { id: 'email', icon: <Mail className="size-[18px]" /> },
  { id: 'members', icon: <Users className="size-[18px]" /> },
  { id: 'billing', icon: <Receipt className="size-[18px]" /> },
];

export function SettingsPage() {
  const { t } = useTranslation();
  // Deep link from the "change your temporary password" banner.
  const [params] = useSearchParams();
  const [active, setActive] = useState<SectionId>(
    params.get('section') === 'account' ? 'account' : 'general',
  );

  return (
    <Page>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        {/* Section nav */}
        <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActive(s.id)}
              className={cn(
                'flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring',
                active === s.id ? 'bg-primary-wash text-primary-text' : 'text-muted hover:bg-surface-2 hover:text-ink',
              )}
            >
              {s.icon}
              {t(`settings.section.${s.id}`)}
            </button>
          ))}
        </nav>

        <div className="min-w-0 max-w-2xl">
          {active === 'general' && <GeneralSection />}
          {active === 'account' && <AccountSection />}
          {active === 'api' && <ApiSection />}
          {active === 'generation' && <GenerationSection />}
          {active === 'email' && <EmailSection />}
          {active === 'members' && <MembersSection />}
          {active === 'billing' && <BillingSection />}
        </div>
      </div>
    </Page>
  );
}
