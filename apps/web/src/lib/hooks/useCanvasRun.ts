import { useCallback } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import {
  useCanvas,
  type PromptData,
  type GenerateData,
  type EditData,
  type ImageData,
} from '@/store/canvas';
import { EDIT_INSTRUCTION } from '@/lib/editInstructions';
import { useGenerate } from '@/lib/hooks/images';
import { useIdentity } from '@/lib/hooks/identity';
import { formatById } from '@/lib/formats';

const SUPPORTED_DOC_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif', 'pdf'];

/**
 * Order edit nodes so that a chained edit (edit → edit) runs after the edit it
 * consumes. Without this, running edits in parallel makes a downstream edit read
 * its upstream's result before it exists.
 */
function orderEditsByDependency<T extends { id: string }>(
  edits: T[],
  edges: { source: string; target: string }[],
): T[] {
  const editIds = new Set(edits.map((e) => e.id));
  const sourceOf = new Map<string, string>();
  for (const e of edges) if (!sourceOf.has(e.target)) sourceOf.set(e.target, e.source);
  const byId = new Map(edits.map((e) => [e.id, e]));
  const ordered: T[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    const src = sourceOf.get(id);
    if (src && editIds.has(src)) visit(src); // run the upstream edit first
    const node = byId.get(id);
    if (node) ordered.push(node);
  };
  for (const e of edits) visit(e.id);
  return ordered;
}

/** Real canvas execution — replaces the old mock. Runs generate/edit nodes against the API. */
export function useCanvasRun(projectId: string, canvasId: string) {
  const { t } = useTranslation();
  const generate = useGenerate(projectId);
  const { data: identity } = useIdentity(projectId);

  const runGenerate = useCallback(
    async (nodeId: string) => {
      const doc = useCanvas.getState().docs[canvasId];
      const node = doc?.nodes.find((n) => n.id === nodeId);
      if (!doc || !node) return;
      const d = node.data as unknown as GenerateData;
      const set = useCanvas.getState().updateNodeData;

      // Prompt text from connected prompt node(s).
      const inbound = doc.edges.filter((e) => e.target === nodeId).map((e) => e.source);
      const promptTexts = doc.nodes
        .filter((n) => inbound.includes(n.id) && n.type === 'prompt')
        .map((n) => (n.data as unknown as PromptData).text?.trim())
        .filter((s): s is string => !!s);
      let prompt = promptTexts.join('\n');
      if (!prompt) {
        toast.error(t('canvas.runError.needPrompt'));
        return;
      }

      // Brand identity — compose text + attach identity files as references.
      const referenceDocumentIds: string[] = [];
      if (d.useBrand && identity) {
        const bits = [identity.clientName?.trim(), identity.clientDetails?.trim()].filter(Boolean);
        if (bits.length) prompt += `\n\n— Brand identity —\nBrand: ${bits.join(' — ')}.`;
        if (identity.palette?.length)
          prompt += `\nBrand color palette: ${identity.palette.join(', ')}. Make these the dominant colors.`;
        for (const docu of identity.documents)
          if (SUPPORTED_DOC_EXT.includes(docu.ext.toLowerCase())) referenceDocumentIds.push(docu.id);
      }

      const fmt = formatById(d.formatId);
      set(canvasId, nodeId, { status: 'running', error: undefined });
      try {
        const made = await generate.mutateAsync({
          prompt,
          model: d.model,
          tier: d.tier,
          count: d.count,
          aspect: fmt.id,
          ratioW: fmt.w,
          ratioH: fmt.h,
          resolution: d.resolution,
          referenceDocumentIds: referenceDocumentIds.slice(0, 6),
        });
        set(canvasId, nodeId, {
          status: 'done',
          results: made.map((m) => ({ grad: m.grad, url: m.url ?? undefined, imageId: m.id })),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        set(canvasId, nodeId, { status: 'idle', error: msg });
        toast.error(msg, { duration: 6000 });
      }
    },
    [canvasId, generate, identity, t],
  );

  const runEdit = useCallback(
    async (nodeId: string) => {
      const doc = useCanvas.getState().docs[canvasId];
      const node = doc?.nodes.find((n) => n.id === nodeId);
      if (!doc || !node) return;
      const d = node.data as unknown as EditData;
      const set = useCanvas.getState().updateNodeData;

      // Resolve the input image (a real generated image id) from the inbound node.
      const inbound = doc.edges.find((e) => e.target === nodeId);
      const src = inbound ? doc.nodes.find((n) => n.id === inbound.source) : undefined;
      let imageId: string | undefined;
      if (src?.type === 'generate') {
        imageId = (src.data as unknown as GenerateData).results?.find((x) => x.imageId)?.imageId;
      } else if (src?.type === 'edit') {
        imageId = (src.data as unknown as EditData).result?.imageId;
      } else if (src?.type === 'image') {
        imageId = (src.data as unknown as ImageData).imageId;
      }
      if (!imageId) {
        toast.error(t('canvas.runError.needImage'));
        return;
      }

      const instruction = EDIT_INSTRUCTION[d.op]((d.instruction ?? '').trim());
      set(canvasId, nodeId, { status: 'running', error: undefined });
      try {
        const made = await generate.mutateAsync({
          prompt: instruction,
          model: d.model,
          count: 1,
          resolution: d.resolution,
          referenceImageIds: [imageId],
        });
        const m = made[0];
        set(canvasId, nodeId, {
          status: 'done',
          result: m ? { grad: m.grad, url: m.url ?? undefined, imageId: m.id } : null,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        set(canvasId, nodeId, { status: 'idle', error: msg });
        toast.error(msg, { duration: 6000 });
      }
    },
    [canvasId, generate, t],
  );

  const runNode = useCallback(
    (nodeId: string) => {
      const node = useCanvas.getState().docs[canvasId]?.nodes.find((n) => n.id === nodeId);
      if (node?.type === 'generate') void runGenerate(nodeId);
      else if (node?.type === 'edit') void runEdit(nodeId);
    },
    [canvasId, runGenerate, runEdit],
  );

  const runAll = useCallback(async () => {
    const doc = useCanvas.getState().docs[canvasId];
    if (!doc) return;
    const gens = doc.nodes.filter((n) => n.type === 'generate');
    const edits = doc.nodes.filter((n) => n.type === 'edit');
    // Generate nodes are independent → run in parallel.
    await Promise.all(gens.map((n) => runGenerate(n.id)));
    // Edit nodes can chain (edit → edit), so run them in dependency order,
    // sequentially, so each sees its upstream result before it runs.
    for (const n of orderEditsByDependency(edits, doc.edges)) {
      await runEdit(n.id);
    }
  }, [canvasId, runGenerate, runEdit]);

  return { runNode, runAll };
}
