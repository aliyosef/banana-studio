import { Command } from 'cmdk';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FolderKanban,
  Images,
  LayoutDashboard,
  Moon,
  Plug,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Languages,
} from 'lucide-react';
import { useUi } from '@/store/ui';
import { usePreferences } from '@/store/preferences';
import { useProjects } from '@/lib/hooks/projects';

export function CommandPalette() {
  const { commandOpen, setCommandOpen } = useUi();
  const { toggleTheme, toggleLang, theme } = usePreferences();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: projects = [] } = useProjects();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!useUi.getState().commandOpen);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setCommandOpen]);

  const go = (path: string) => {
    navigate(path);
    setCommandOpen(false);
  };
  const run = (fn: () => void) => {
    fn();
    setCommandOpen(false);
  };

  return (
    <Command.Dialog
      open={commandOpen}
      onOpenChange={setCommandOpen}
      label={t('command.placeholder')}
      shouldFilter
      className="fixed left-1/2 top-[18vh] z-[var(--z-modal)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2
        overflow-hidden rounded-xl border border-border bg-elevated shadow-[var(--shadow-lg)]
        data-[state=open]:animate-[dialog-in_200ms_var(--ease-out)]"
      overlayClassName="fixed inset-0 z-[var(--z-modal-backdrop)] bg-[var(--overlay)] backdrop-blur-[2px]"
    >
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Sparkles className="size-4 text-primary-text" />
        <Command.Input
          autoFocus
          placeholder={t('command.placeholder')}
          className="h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
        />
      </div>
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">
          {t('command.empty')}
        </Command.Empty>

        <Group heading={t('command.group.navigation')}>
          <Item onSelect={() => go('/')} icon={<LayoutDashboard className="size-4" />}>
            {t('nav.overview')}
          </Item>
          <Item onSelect={() => go('/projects')} icon={<FolderKanban className="size-4" />}>
            {t('nav.projects')}
          </Item>
          <Item onSelect={() => go('/gallery')} icon={<Images className="size-4" />}>
            {t('nav.gallery')}
          </Item>
        </Group>

        <Group heading={t('command.group.actions')}>
          <Item onSelect={() => go('/projects/new')} icon={<Plus className="size-4" />}>
            {t('command.action.newProject')}
          </Item>
          {projects.length > 0 && (
            <Item
              onSelect={() => go(`/projects/${projects[0].id}/generate`)}
              icon={<Sparkles className="size-4" />}
            >
              {t('command.action.generate')}
            </Item>
          )}
          <Item onSelect={() => go('/mcp')} icon={<Plug className="size-4" />}>
            {t('command.action.mcp')}
          </Item>
          <Item onSelect={() => go('/settings')} icon={<Settings className="size-4" />}>
            {t('command.action.settings')}
          </Item>
        </Group>

        <Group heading={t('command.group.projects')}>
          {projects.map((p) => (
            <Item
              key={p.id}
              value={`project ${p.name} ${p.clientName}`}
              onSelect={() => go(`/projects/${p.id}`)}
              icon={
                <span
                  className="size-3 rounded-[4px]"
                  style={{ background: p.accent }}
                />
              }
            >
              {p.name}
            </Item>
          ))}
        </Group>

        <Group heading={t('command.group.preferences')}>
          <Item
            onSelect={() => run(toggleTheme)}
            icon={theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          >
            {t('command.action.toggleTheme')}
          </Item>
          <Item onSelect={() => run(toggleLang)} icon={<Languages className="size-4" />}>
            {t('command.action.switchLang')}
          </Item>
        </Group>
      </Command.List>
    </Command.Dialog>
  );
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Command.Group
      heading={heading}
      className="px-2 pb-1 pt-2 text-xs font-medium text-faint [&_[cmdk-group-heading]]:px-1 [&_[cmdk-group-heading]]:pb-1"
    >
      {children}
    </Command.Group>
  );
}

function Item({
  children,
  onSelect,
  icon,
  value,
}: {
  children: React.ReactNode;
  onSelect: () => void;
  icon: React.ReactNode;
  value?: string;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      value={value}
      className="flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm text-ink outline-none
        data-[selected=true]:bg-surface-2 data-[selected=true]:text-ink-strong"
    >
      <span className="text-muted">{icon}</span>
      {children}
    </Command.Item>
  );
}
