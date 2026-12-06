import {
  LayoutDashboard,
  FolderKanban,
  Images,
  Settings,
  Plug,
  HardDriveDownload,
} from 'lucide-react';
import type { ReactNode } from 'react';

export interface NavItem {
  to: string;
  labelKey: string;
  icon: ReactNode;
  group: 'workspace' | 'system';
  end?: boolean;
}

export const NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.overview', icon: <LayoutDashboard className="size-[18px]" />, group: 'workspace', end: true },
  { to: '/projects', labelKey: 'nav.projects', icon: <FolderKanban className="size-[18px]" />, group: 'workspace' },
  { to: '/gallery', labelKey: 'nav.gallery', icon: <Images className="size-[18px]" />, group: 'workspace' },
  { to: '/mcp', labelKey: 'nav.mcp', icon: <Plug className="size-[18px]" />, group: 'system' },
  { to: '/settings', labelKey: 'nav.settings', icon: <Settings className="size-[18px]" />, group: 'system' },
  { to: '/installer', labelKey: 'nav.installer', icon: <HardDriveDownload className="size-[18px]" />, group: 'system' },
];
