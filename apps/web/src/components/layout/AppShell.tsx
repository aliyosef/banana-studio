import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as RDialog from '@radix-ui/react-dialog';
import { ShieldAlert } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { CommandPalette } from './CommandPalette';
import { useProjectContext } from '@/features/projects/ProjectContext';
import { useAuth } from '@/store/auth';

export function AppShell() {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const contextSlot = useProjectContext();
  const mustChangePassword = useAuth((s) => s.user?.mustChangePassword ?? false);

  // Close the mobile drawer on route change.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Mobile drawer */}
      <RDialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <RDialog.Portal>
          <RDialog.Overlay className="fixed inset-0 z-[var(--z-drawer)] bg-[var(--overlay)] backdrop-blur-[2px] data-[state=open]:animate-[fade-in_180ms_var(--ease-out)] lg:hidden" />
          <RDialog.Content
            className="fixed inset-block-0 inset-inline-start-0 z-[var(--z-drawer)] data-[state=open]:animate-[fade-in_180ms_var(--ease-out)] lg:hidden"
            aria-describedby={undefined}
          >
            <RDialog.Title className="sr-only">{t('common.navigation')}</RDialog.Title>
            <Sidebar mobile onNavigate={() => setMobileOpen(false)} />
          </RDialog.Content>
        </RDialog.Portal>
      </RDialog.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} left={contextSlot} />
        {/* Stays until the one-time password is replaced — it is shared knowledge
            until then, so it should not be easy to ignore. */}
        {mustChangePassword && location.pathname !== '/settings' && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-warning/30 bg-warning-wash px-4 py-2.5 text-sm text-warning">
            <ShieldAlert className="size-4 shrink-0" />
            <span className="font-medium">{t('settings.account.mustChangeTitle')}</span>
            <span className="text-warning/90">{t('settings.account.mustChangeBody')}</span>
            <Link
              to="/settings?section=account"
              className="font-medium underline underline-offset-2"
            >
              {t('settings.account.mustChangeCta')}
            </Link>
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
