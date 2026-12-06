import { create } from 'zustand';
import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type EdgeChange,
} from '@xyflow/react';
import type { ModelId, TierId } from '@/lib/types';
import type { EditOp } from '@/lib/editInstructions';

export type Grad = { from: string; to: string; angle: number };
export type RunStatus = 'idle' | 'running' | 'done';
export type { EditOp };
export const EDIT_OPS: EditOp[] = ['edit', 'inpaint', 'variation', 'upscale', 'removebg', 'outpaint'];

export interface PromptData {
  text: string;
}
/** One render result — a real image URL (+ its server id) with a gradient placeholder fallback. */
export interface GenResult {
  grad: Grad;
  url?: string;
  imageId?: string;
}
export interface GenerateData {
  model: ModelId;
  tier: TierId;
  formatId: string;
  count: number;
  status: RunStatus;
  results: GenResult[];
  useBrand?: boolean;
  /** Output resolution: '1K' | '2K' | '4K' (2K/4K honored by Nano Banana Pro). */
  resolution?: string;
  error?: string;
}
export interface ImageData {
  grad: Grad;
  url?: string;
  imageId?: string;
  label?: string;
}
export interface EditData {
  op: EditOp;
  instruction: string;
  model: ModelId;
  status: RunStatus;
  result: GenResult | null;
  /** Output resolution: '1K' | '2K' | '4K' (2K/4K honored by Nano Banana Pro). */
  resolution?: string;
  error?: string;
}
export interface NoteData {
  text: string;
  hue: number;
}
export interface PaletteData {
  colors: string[];
  name?: string;
}
export interface BrandData {
  client: string;
  colors: string[];
  docCount: number;
}

export type AppNode = Node;

export interface CanvasDoc {
  id: string;
  projectId: string;
  name: string;
  nodes: AppNode[];
  edges: Edge[];
  model: ModelId;
  createdAt: number;
}

export const DEFAULT_CANVAS_MODEL: ModelId = 'nano-banana-2-1';

export const GRADS: Grad[] = [
  { from: 'oklch(0.78 0.11 60)', to: 'oklch(0.42 0.08 30)', angle: 150 },
  { from: 'oklch(0.8 0.09 200)', to: 'oklch(0.5 0.1 230)', angle: 160 },
  { from: 'oklch(0.62 0.13 150)', to: 'oklch(0.34 0.05 155)', angle: 135 },
  { from: 'oklch(0.84 0.09 95)', to: 'oklch(0.46 0.08 60)', angle: 120 },
  { from: 'oklch(0.72 0.12 330)', to: 'oklch(0.4 0.08 290)', angle: 170 },
  { from: 'oklch(0.83 0.08 160)', to: 'oklch(0.46 0.07 200)', angle: 140 },
];

let counter = 0;
export const nid = (prefix = 'n') => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

interface CanvasState {
  docs: Record<string, CanvasDoc>;

  renameCanvas: (canvasId: string, name: string) => void;
  deleteCanvas: (canvasId: string) => void;
  /** Replace a canvas doc with server data (hydration). */
  hydrateDoc: (doc: CanvasDoc) => void;

  onNodesChange: (canvasId: string, changes: NodeChange[]) => void;
  onEdgesChange: (canvasId: string, changes: EdgeChange[]) => void;
  onConnect: (canvasId: string, conn: Connection) => void;
  addNode: (canvasId: string, node: AppNode) => void;
  updateNodeData: (canvasId: string, id: string, patch: Record<string, unknown>) => void;
  removeNode: (canvasId: string, id: string) => void;
  setModel: (canvasId: string, model: ModelId) => void;
  setGraph: (canvasId: string, nodes: AppNode[], edges: Edge[]) => void;
}

const patchDoc = (
  state: CanvasState,
  canvasId: string,
  fn: (d: CanvasDoc) => CanvasDoc,
): Partial<CanvasState> => {
  const doc = state.docs[canvasId];
  if (!doc) return {};
  return { docs: { ...state.docs, [canvasId]: fn(doc) } };
};

/**
 * In-memory working copy of the canvas the user currently has open. It is
 * hydrated from the API on mount and written back (debounced) by CanvasPage —
 * deliberately NOT persisted: the server is the source of truth, and keeping a
 * copy in localStorage leaked one user's canvases to the next person signing in
 * on the same browser.
 */
export const useCanvas = create<CanvasState>()((set) => ({
  docs: {},

  renameCanvas: (canvasId, name) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, name }))),

  hydrateDoc: (doc) => set((s) => ({ docs: { ...s.docs, [doc.id]: doc } })),

  deleteCanvas: (canvasId) =>
    set((s) => {
      const next = { ...s.docs };
      delete next[canvasId];
      return { docs: next };
    }),

  onNodesChange: (canvasId, changes) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, nodes: applyNodeChanges(changes, d.nodes) }))),

  onEdgesChange: (canvasId, changes) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, edges: applyEdgeChanges(changes, d.edges) }))),

  onConnect: (canvasId, conn) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, edges: addEdge(conn, d.edges) }))),

  addNode: (canvasId, node) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, nodes: [...d.nodes, node] }))),

  updateNodeData: (canvasId, id, patch) =>
    set((s) =>
      patchDoc(s, canvasId, (d) => ({
        ...d,
        nodes: d.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)),
      })),
    ),

  removeNode: (canvasId, id) =>
    set((s) =>
      patchDoc(s, canvasId, (d) => ({
        ...d,
        nodes: d.nodes.filter((n) => n.id !== id),
        edges: d.edges.filter((e) => e.source !== id && e.target !== id),
      })),
    ),

  setModel: (canvasId, model) => set((s) => patchDoc(s, canvasId, (d) => ({ ...d, model }))),

  setGraph: (canvasId, nodes, edges) =>
    set((s) => patchDoc(s, canvasId, (d) => ({ ...d, nodes, edges }))),
}));
