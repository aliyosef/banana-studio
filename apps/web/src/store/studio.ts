import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ModelId, TierId } from '@/lib/types';

export interface ProjectStudioPrefs {
  formatId: string;
  model: ModelId;
  tier: TierId;
  count: number;
  /** Output resolution: '1K' | '2K' | '4K' (2K/4K honored by Nano Banana Pro). */
  resolution?: string;
}

interface StudioState {
  byProject: Record<string, ProjectStudioPrefs>;
  get: (projectId: string) => ProjectStudioPrefs | undefined;
  set: (projectId: string, prefs: ProjectStudioPrefs) => void;
}

export const useStudioPrefs = create<StudioState>()(
  persist(
    (set, getState) => ({
      byProject: {},
      get: (projectId) => getState().byProject[projectId],
      set: (projectId, prefs) =>
        set((s) => ({ byProject: { ...s.byProject, [projectId]: prefs } })),
    }),
    { name: 'bs.studio' },
  ),
);
