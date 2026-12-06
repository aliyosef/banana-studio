import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useOutletContext } from 'react-router-dom';
import { create } from 'zustand';
import type { Project } from '@/lib/types';

/** Typed access to the Project provided by ProjectLayout's <Outlet context>. */
export function useProjectOutlet(): Project {
  return useOutletContext<Project>();
}

interface TopbarSlotState {
  slot: ReactNode;
  setSlot: (node: ReactNode) => void;
}

const useTopbarSlot = create<TopbarSlotState>((set) => ({
  slot: null,
  setSlot: (node) => set({ slot: node }),
}));

/** Read the current topbar-left slot (used by AppShell). */
export function useProjectContext(): ReactNode {
  return useTopbarSlot((s) => s.slot);
}

/** Mount-scoped: render `node` in the topbar while this component is alive. */
export function useSetTopbarSlot(node: ReactNode, deps: unknown[]) {
  const setSlot = useTopbarSlot((s) => s.setSlot);
  useEffect(() => {
    setSlot(node);
    return () => setSlot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
