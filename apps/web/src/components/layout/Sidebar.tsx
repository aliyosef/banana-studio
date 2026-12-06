import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';
import { NAV } from '@/lib/nav';
import { Logo } from '@/components/ui/Logo';
import { Tooltip } from '@/components/ui/Tooltip';
import { useUi } from '@/store/ui';
import { cn } from '@/lib/cn';

function NavRow({
  to,
  label,
  icon,
  end,
  collapsed,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const row = (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium outline-none',
          'transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-primary-wash text-primary-text'
            : 'text-muted hover:bg-surface-2 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span className="absolute inset-inline-start-0 h-5 w-0.5 rounded-full bg-primary" />
          )}
          <span className="shrink-0">{icon}</span>
          {!collapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  );

  return collapsed ? (
    <Tooltip content={label} side="right">
      {row}
    </Tooltip>
  ) : (
    row
  );
}

export function Sidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const { sidebarCollapsed, toggleSidebar } = useUi();
  const collapsed = mobile ? false : sidebarCollapsed;

  const groups = ['workspace', 'system'] as const;

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-e border-border bg-surface-2/60',
        collapsed ? 'w-16' : 'w-64',
        'transition-[width] duration-200 ease-[var(--ease-out)]',
      )}
    >
      <div className={cn('flex h-16 items-center px-3', collapsed && 'justify-center px-0')}>
        <Logo collapsed={collapsed} />
      </div>

      <div className={cn('px-3 pb-3', collapsed && 'px-2')}>
        <NavLink
          to="/projects/new"
          onClick={onNavigate}
          className={cn(
            'flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-on-primary',
            'text-sm font-medium shadow-[var(--btn-raised)] outline-none transition-[background,box-shadow,transform] duration-150 ease-[var(--ease-out)]',
            'hover:bg-primary-hover hover:shadow-[var(--btn-raised-hover)] active:translate-y-px active:shadow-[var(--btn-surface)]',
            'focus-visible:ring-2 focus-visible:ring-ring',
            collapsed && 'w-full px-0',
          )}
          title={t('projects.new')}
        >
          <Plus className="size-[18px]" />
          {!collapsed && t('projects.new')}
        </NavLink>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {groups.map((group) => (
          <div key={group} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-faint">
                {t(`nav.${group}`)}
              </p>
            )}
            {NAV.filter((n) => n.group === group).map((item) => (
              <NavRow
                key={item.to}
                to={item.to}
                end={item.end}
                label={t(item.labelKey)}
                icon={item.icon}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>

      {!mobile && (
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              'flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-sm text-muted outline-none',
              'transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring',
              collapsed && 'justify-center px-0',
            )}
            aria-label={collapsed ? t('common.expandSidebar') : t('common.collapseSidebar')}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px] rtl:rotate-180" />
            ) : (
              <>
                <PanelLeftClose className="size-[18px] rtl:rotate-180" />
                <span>{t('common.collapseSidebar')}</span>
              </>
            )}
          </button>
        </div>
      )}
    </aside>
  );
}
