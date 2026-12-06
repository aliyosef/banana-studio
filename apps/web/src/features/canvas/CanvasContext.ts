import { createContext, useContext } from 'react';

export interface CanvasCtx {
  projectId: string;
  canvasId: string;
}

/** Provides the active project + canvas id to canvas node components. */
export const CanvasProjectContext = createContext<CanvasCtx>({ projectId: '', canvasId: '' });

export function useCanvasCtx(): CanvasCtx {
  return useContext(CanvasProjectContext);
}
