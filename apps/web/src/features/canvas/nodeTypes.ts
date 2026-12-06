// React Flow's node-type registry. It lives apart from nodes.tsx so that file
// exports components only — otherwise Fast Refresh falls back to reloading the
// whole module on every edit and the canvas loses its state mid-edit.
import { PromptNode, GenerateNode, ImageNode, EditNode, NoteNode, PaletteNode, BrandNode } from './nodes';

export const nodeTypes = {
  prompt: PromptNode,
  generate: GenerateNode,
  image: ImageNode,
  edit: EditNode,
  note: NoteNode,
  palette: PaletteNode,
  brand: BrandNode,
};
