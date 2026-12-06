import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MoreHorizontal, Trash2, Copy, FolderInput } from 'lucide-react';
import { toast } from 'sonner';
import { toastError } from '@/lib/toastError';
import {
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/Menu';
import { useCanvas, nid } from '@/store/canvas';
import { apiClient } from '@/lib/api';
import { useProjects } from '@/lib/hooks/projects';
import { useCanvasCtx } from './CanvasContext';
import { cn } from '@/lib/cn';

export function NodeShell({
  id,
  icon,
  title,
  hue = 152,
  headerRight,
  width = 260,
  children,
  selected,
}: {
  id: string;
  icon: ReactNode;
  title: ReactNode;
  hue?: number;
  headerRight?: ReactNode;
  width?: number;
  children: ReactNode;
  selected?: boolean;
}) {
  const { t } = useTranslation();
  const { projectId, canvasId } = useCanvasCtx();
  const removeNode = useCanvas((s) => s.removeNode);
  const { data: allProjects = [] } = useProjects();
  const otherProjects = allProjects.filter((p) => p.id !== projectId);

  const copyNodeToProject = async (targetProjectId: string, targetName: string) => {
    const node = useCanvas.getState().docs[canvasId]?.nodes.find((n) => n.id === id);
    if (!node) return;
    const clone = { ...node, id: nid(node.type ?? 'n'), position: { x: 80, y: 80 }, selected: false };
    try {
      await apiClient.post(`/projects/${targetProjectId}/canvases`, {
        name: `${t('canvas.untitled')} · ${node.type}`,
        nodes: [clone],
        edges: [],
      });
      toast.success(t('canvas.copiedNode', { project: targetName }));
    } catch (err) {
      toastError(err);
    }
  };

  const duplicate = () => {
    const node = useCanvas.getState().docs[canvasId]?.nodes.find((n) => n.id === id);
    if (!node) return;
    useCanvas.getState().addNode(canvasId, {
      ...node,
      id: nid(node.type ?? 'n'),
      position: { x: node.position.x + 40, y: node.position.y + 40 },
      selected: false,
    });
  };

  return (
    <div
      className={cn(
        'bs-node overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-md)]',
        selected && 'border-primary',
      )}
      style={{ width }}
    >
      {/* Header = drag handle */}
      <header className="flex cursor-grab items-center gap-2 border-b border-border bg-surface-2/60 px-2.5 py-2 active:cursor-grabbing">
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md"
          style={{ background: `oklch(0.6 0.1 ${hue} / 0.18)`, color: `oklch(0.72 0.13 ${hue})` }}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">{title}</span>
        {headerRight}
        <MenuRoot>
          <MenuTrigger asChild>
            <button
              type="button"
              className="nodrag grid size-6 place-items-center rounded text-muted transition-colors hover:bg-surface hover:text-ink"
              aria-label={t('common.more')}
            >
              <MoreHorizontal className="size-3.5" />
            </button>
          </MenuTrigger>
          <MenuContent>
            <MenuItem icon={<Copy className="size-4" />} onSelect={duplicate}>
              {t('canvas.duplicate')}
            </MenuItem>
            {otherProjects.length > 0 && (
              <>
                <MenuSeparator />
                <MenuLabel>
                  <span className="inline-flex items-center gap-1.5">
                    <FolderInput className="size-3.5" />
                    {t('canvas.copyToProject')}
                  </span>
                </MenuLabel>
                {otherProjects.map((p) => (
                  <MenuItem
                    key={p.id}
                    icon={<span className="size-3 rounded-[3px]" style={{ background: p.accent }} />}
                    onSelect={() => copyNodeToProject(p.id, p.name)}
                  >
                    {p.name}
                  </MenuItem>
                ))}
              </>
            )}
            <MenuSeparator />
            <MenuItem tone="danger" icon={<Trash2 className="size-4" />} onSelect={() => removeNode(canvasId, id)}>
              {t('canvas.delete')}
            </MenuItem>
          </MenuContent>
        </MenuRoot>
      </header>
      <div className="p-2.5">{children}</div>
    </div>
  );
}
