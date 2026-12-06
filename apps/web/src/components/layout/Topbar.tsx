import { useTranslation } from 'react-i18next';
import { Menu as MenuIcon, Search, LogOut, User, Settings as SettingsIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ThemeToggle } from '@/components/controls/ThemeToggle';
import { LangToggle } from '@/components/controls/LangToggle';
import { Avatar } from '@/components/ui/Avatar';
import {
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/Menu';
import { useUi } from '@/store/ui';
import { useAuth } from '@/store/auth';

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export function Topbar({
  onOpenMobileNav,
  left,
}: {
  onOpenMobileNav: () => void;
  left?: ReactNode;
}) {
  const { t } = useTranslation();
  const setCommandOpen = useUi((s) => s.setCommandOpen);
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const me = user ?? { name: '—', email: '', hue: 152 };

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-[var(--z-sticky)] flex h-16 items-center gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur-md">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="grid size-9 place-items-center rounded-md text-muted outline-none transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        aria-label={t('common.navigation')}
      >
        <MenuIcon className="size-5" />
      </button>

      <div className="min-w-0 flex-1">{left}</div>

      {/* Command palette trigger doubles as the global search affordance */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="hidden h-9 items-center gap-2 rounded-md border border-border bg-surface ps-3 pe-2 text-sm text-muted outline-none transition-colors hover:border-border-strong hover:text-ink focus-visible:ring-2 focus-visible:ring-ring sm:flex"
      >
        <Search className="size-4" />
        <span className="min-w-32 text-start">{t('common.search')}</span>
        <kbd className="ms-2 rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[0.6875rem] text-faint">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="grid size-9 place-items-center rounded-md text-muted outline-none transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
        aria-label={t('common.search')}
      >
        <Search className="size-5" />
      </button>

      <div className="flex items-center gap-0.5">
        <LangToggle />
        <ThemeToggle />
      </div>

      <MenuRoot>
        <MenuTrigger asChild>
          <button
            type="button"
            className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('common.accountMenu', { name: me.name })}
          >
            <Avatar name={me.name} hue={me.hue} size={34} />
          </button>
        </MenuTrigger>
        <MenuContent>
          {/* Identity is a label, not a command — as a MenuItem it looked
              clickable and did nothing when activated. */}
          <MenuLabel>
            <span className="flex items-center gap-2">
              <User className="size-4 shrink-0 text-faint" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-ink">{me.name}</span>
                <span className="truncate text-xs font-normal text-faint">{me.email}</span>
              </span>
            </span>
          </MenuLabel>
          <MenuItem
            icon={<SettingsIcon className="size-4" />}
            onSelect={() => navigate('/settings')}
          >
            {t('common.settings')}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<LogOut className="size-4" />} tone="danger" onSelect={onLogout}>
            {t('auth.signOut')}
          </MenuItem>
        </MenuContent>
      </MenuRoot>
    </header>
  );
}
