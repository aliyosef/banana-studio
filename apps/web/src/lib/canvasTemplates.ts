import type { Edge } from '@xyflow/react';
import type { AppNode, EditOp, Grad } from '@/store/canvas';
import { GRADS, nid } from '@/store/canvas';
import type { ModelId } from '@/lib/types';

export interface CanvasTemplate {
  id: string;
  nameKey: string;
  descKey: string;
  build: (model: ModelId) => { nodes: AppNode[]; edges: Edge[] };
}

const prompt = (id: string, x: number, y: number, text = ''): AppNode => ({
  id,
  type: 'prompt',
  position: { x, y },
  data: { text },
});

const generate = (
  id: string,
  x: number,
  y: number,
  model: ModelId,
  count = 1,
): AppNode => ({
  id,
  type: 'generate',
  position: { x, y },
  data: { model, tier: 'batch', formatId: 'ig-square', count, status: 'idle', results: [], useBrand: true },
});

const image = (id: string, x: number, y: number, grad: Grad): AppNode => ({
  id,
  type: 'image',
  position: { x, y },
  data: { grad, label: '' },
});

const edit = (
  id: string,
  x: number,
  y: number,
  model: ModelId,
  op: EditOp,
): AppNode => ({
  id,
  type: 'edit',
  position: { x, y },
  data: { op, instruction: '', model, status: 'idle', result: null },
});

const edge = (source: string, target: string): Edge => ({
  id: `e-${source}-${target}`,
  source,
  target,
});

const COL = 360;

export const TEMPLATES: CanvasTemplate[] = [
  {
    id: 'blank',
    nameKey: 'canvas.tpl.blank',
    descKey: 'canvas.tpl.blankDesc',
    build: () => ({ nodes: [], edges: [] }),
  },
  {
    id: 'text2image',
    nameKey: 'canvas.tpl.text2image',
    descKey: 'canvas.tpl.text2imageDesc',
    build: (model) => {
      const p = nid('p');
      const g = nid('g');
      return {
        nodes: [
          prompt(p, 0, 80, 'A warm overhead shot of an iced latte on linen, soft morning light'),
          generate(g, COL, 40, model),
        ],
        edges: [edge(p, g)],
      };
    },
  },
  {
    id: 'editUpscale',
    nameKey: 'canvas.tpl.editUpscale',
    descKey: 'canvas.tpl.editUpscaleDesc',
    build: (model) => {
      const im = nid('im');
      const e1 = nid('e');
      const e2 = nid('e');
      return {
        nodes: [
          image(im, 0, 80, GRADS[2]),
          edit(e1, COL, 60, model, 'edit'),
          edit(e2, COL * 2, 60, model, 'upscale'),
        ],
        edges: [edge(im, e1), edge(e1, e2)],
      };
    },
  },
  {
    id: 'carousel',
    nameKey: 'canvas.tpl.carousel',
    descKey: 'canvas.tpl.carouselDesc',
    build: (model) => {
      const p = nid('p');
      const g = nid('g');
      return {
        nodes: [
          prompt(p, 0, 80, 'Three coordinated frames of one idea — morning ritual coffee set'),
          generate(g, COL, 40, model, 3),
        ],
        edges: [edge(p, g)],
      };
    },
  },
  {
    id: 'product',
    nameKey: 'canvas.tpl.product',
    descKey: 'canvas.tpl.productDesc',
    build: (model) => {
      const p = nid('p');
      const g = nid('g');
      const e1 = nid('e');
      const e2 = nid('e');
      return {
        nodes: [
          prompt(p, 0, 100, 'Studio product shot, single subject, dramatic rim light, deep shadow'),
          generate(g, COL, 60, model, 2),
          edit(e1, COL * 2, 80, model, 'removebg'),
          edit(e2, COL * 3, 80, model, 'upscale'),
        ],
        edges: [edge(p, g), edge(g, e1), edge(e1, e2)],
      };
    },
  },
];

export function templateById(id: string): CanvasTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
