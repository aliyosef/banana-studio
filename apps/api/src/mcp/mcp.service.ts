import { Injectable } from '@nestjs/common';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { createHash, randomBytes } from 'node:crypto';
import { ModelId, TierId, TaskStatus, PostStatus } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ProjectsService } from '@/projects/projects.service';
import { IdentityService } from '@/identity/identity.service';
import { GenerationService } from '@/generation/generation.service';
import { ImagesService } from '@/images/images.service';
import { CanvasService } from '@/canvas/canvas.service';
import { TasksService } from '@/tasks/tasks.service';
import { CampaignsService } from '@/plan/campaigns.service';
import { PostsService } from '@/plan/posts.service';
import { EmailTemplatesService } from '@/plan/email-templates.service';

const nid = (p: string) => `${p}-${randomBytes(4).toString('hex')}`;

export const TOOL_CATALOG = [
  { name: 'list_projects', group: 'projects' },
  { name: 'create_project', group: 'projects' },
  { name: 'get_identity', group: 'projects' },
  { name: 'generate_images', group: 'generation' },
  { name: 'list_images', group: 'generation' },
  { name: 'create_share_link', group: 'generation' },
  { name: 'list_canvases', group: 'canvas' },
  { name: 'get_canvas', group: 'canvas' },
  { name: 'create_canvas', group: 'canvas' },
  { name: 'apply_template', group: 'canvas' },
  { name: 'add_node', group: 'canvas' },
  { name: 'connect_nodes', group: 'canvas' },
  { name: 'run_canvas', group: 'canvas' },
  { name: 'copy_canvas', group: 'canvas' },
  { name: 'upload_image', group: 'identity' },
  { name: 'add_image_node', group: 'canvas' },
  { name: 'list_tasks', group: 'tasks' },
  { name: 'create_task', group: 'tasks' },
  { name: 'update_task', group: 'tasks' },
  { name: 'delete_task', group: 'tasks' },
  { name: 'add_subtask', group: 'tasks' },
  { name: 'toggle_subtask', group: 'tasks' },
  { name: 'add_task_comment', group: 'tasks' },
  { name: 'list_campaigns', group: 'plan' },
  { name: 'create_campaign', group: 'plan' },
  { name: 'update_campaign', group: 'plan' },
  { name: 'delete_campaign', group: 'plan' },
  { name: 'list_posts', group: 'plan' },
  { name: 'create_post', group: 'plan' },
  { name: 'update_post', group: 'plan' },
  { name: 'delete_post', group: 'plan' },
  { name: 'send_post_reminder', group: 'plan' },
  { name: 'list_email_templates', group: 'plan' },
  { name: 'create_email_template', group: 'plan' },
  { name: 'update_email_template', group: 'plan' },
  { name: 'delete_email_template', group: 'plan' },
];
function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** The tier used when the caller names no model. Matches the API default. */
const DEFAULT_MODEL_ID = ModelId.nano_banana_2_1;

const modelEnum = z.enum([
  ModelId.nano_banana_pro,
  ModelId.nano_banana_2_1,
  ModelId.nano_banana_2,
  ModelId.nano_banana_2_lite,
  ModelId.nano_banana,
]);
const tierEnum = z.enum([TierId.standard, TierId.flex, TierId.batch]);
const taskStatusEnum = z.enum([TaskStatus.todo, TaskStatus.doing, TaskStatus.review, TaskStatus.done]);
const postStatusEnum = z.enum([PostStatus.draft, PostStatus.scheduled, PostStatus.published]);

/** File types Gemini accepts as reference inputs (mirrors generation.service). */
const SUPPORTED_REF_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif', 'pdf'];

const GRADS = [
  { from: 'oklch(0.78 0.11 60)', to: 'oklch(0.42 0.08 30)', angle: 150 },
  { from: 'oklch(0.8 0.09 200)', to: 'oklch(0.5 0.1 230)', angle: 160 },
  { from: 'oklch(0.62 0.13 150)', to: 'oklch(0.34 0.05 155)', angle: 135 },
  { from: 'oklch(0.84 0.09 95)', to: 'oklch(0.46 0.08 60)', angle: 120 },
];

interface GraphNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
}
interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

/** Canvas node data uses the frontend model id format (hyphens), not the DB enum (underscores). */
const toFrontendModel = (m: ModelId | string): string => String(m).replace(/_/g, '-');
/** Reverse: node-data model id → DB/API enum for generation calls. */
const toApiModel = (m: unknown): ModelId => {
  const s = String(m ?? DEFAULT_MODEL_ID).replace(/-/g, '_');
  return (Object.values(ModelId) as string[]).includes(s) ? (s as ModelId) : DEFAULT_MODEL_ID;
};

/** Frame an edit-node instruction as an image edit so 2.5-flash stays on the
 *  editing path (a raw prompt + reference image makes it decline / IMAGE_OTHER). */
function framedEditInstruction(raw: string): string {
  const i = (raw ?? '').trim();
  return i
    ? `Using the provided image as the starting point, transform it as follows: ${i}. Keep it coherent and return an edited image.`
    : 'Edit the provided image as described, keeping everything else unchanged. Return an edited image.';
}

/** Order edit nodes so a chained edit (edit → edit) runs after the edit it consumes. */
function orderEditNodes(nodes: GraphNode[], edges: GraphEdge[]): GraphNode[] {
  const edits = nodes.filter((n) => n.type === 'edit');
  const editIds = new Set(edits.map((e) => e.id));
  const sourceOf = new Map<string, string>();
  for (const e of edges) if (!sourceOf.has(e.target)) sourceOf.set(e.target, e.source);
  const byId = new Map(edits.map((e) => [e.id, e]));
  const ordered: GraphNode[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    const src = sourceOf.get(id);
    if (src && editIds.has(src)) visit(src);
    const node = byId.get(id);
    if (node) ordered.push(node);
  };
  for (const e of edits) visit(e.id);
  return ordered;
}

function buildTemplate(id: string, model: ModelId): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const feModel = toFrontendModel(model);
  const gen = (x: number, y: number, count = 1): GraphNode => ({
    id: nid('g'),
    type: 'generate',
    position: { x, y },
    data: { model: feModel, tier: 'batch', formatId: 'ig-square', count, status: 'idle', results: [], useBrand: true },
  });
  const prompt = (x: number, y: number, text = ''): GraphNode => ({
    id: nid('p'),
    type: 'prompt',
    position: { x, y },
    data: { text },
  });
  const edit = (x: number, y: number, op: string): GraphNode => ({
    id: nid('e'),
    type: 'edit',
    position: { x, y },
    data: { op, instruction: '', model: feModel, status: 'idle', result: null },
  });
  const edge = (s: string, t: string): GraphEdge => ({ id: `e-${s}-${t}`, source: s, target: t });

  switch (id) {
    case 'text2image': {
      const p = prompt(0, 80, 'A warm overhead shot of an iced latte on linen, soft morning light');
      const g = gen(360, 40);
      return { nodes: [p, g], edges: [edge(p.id, g.id)] };
    }
    case 'carousel': {
      const p = prompt(0, 80, 'Three coordinated frames of one idea');
      const g = gen(360, 40, 3);
      return { nodes: [p, g], edges: [edge(p.id, g.id)] };
    }
    case 'editUpscale': {
      const im: GraphNode = { id: nid('im'), type: 'image', position: { x: 0, y: 80 }, data: { grad: GRADS[2] } };
      const e1 = edit(360, 60, 'edit');
      const e2 = edit(720, 60, 'upscale');
      return { nodes: [im, e1, e2], edges: [edge(im.id, e1.id), edge(e1.id, e2.id)] };
    }
    case 'product': {
      const p = prompt(0, 100, 'Studio product shot, dramatic rim light, deep shadow');
      const g = gen(360, 60, 2);
      const e1 = edit(720, 80, 'removebg');
      const e2 = edit(1080, 80, 'upscale');
      return { nodes: [p, g, e1, e2], edges: [edge(p.id, g.id), edge(g.id, e1.id), edge(e1.id, e2.id)] };
    }
    default:
      return { nodes: [], edges: [] };
  }
}

@Injectable()
export class McpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly identity: IdentityService,
    private readonly generation: GenerationService,
    private readonly images: ImagesService,
    private readonly canvas: CanvasService,
    private readonly tasks: TasksService,
    private readonly campaigns: CampaignsService,
    private readonly posts: PostsService,
    private readonly emailTemplates: EmailTemplatesService,
  ) {}

  /**
   * Connector info for the settings UI.
   *
   * Deliberately returns NO token. Only the hash is stored, so a token that was
   * not copied when it was created cannot be recovered — the user regenerates
   * instead. `token` is non-null exactly once: on the very first call, which
   * mints the default connector.
   */
  async getConnectorInfo() {
    const existing = await this.prisma.mcpToken.findFirst({ where: { revoked: false } });
    let token: string | null = null;
    let row = existing;
    if (!row) {
      const minted = await this.mintToken();
      token = minted.token;
      row = minted.row;
    }
    const clients = await this.prisma.mcpClient.findMany({ orderBy: { lastSeenAt: 'desc' } });
    return {
      endpoint: '/api/mcp',
      token,
      prefix: row.prefix,
      hasToken: true,
      lastUsedAt: row.lastUsedAt,
      tools: TOOL_CATALOG,
      clients: clients.map((c) => ({ id: c.id, name: c.name, app: c.app, lastSeenAt: c.lastSeenAt })),
    };
  }

  /** Issues a new token and invalidates the old one. Returned in clear once. */
  async regenerateToken(): Promise<{ token: string }> {
    const existing = await this.prisma.mcpToken.findFirst();
    if (existing) await this.prisma.mcpToken.delete({ where: { id: existing.id } });
    const { token } = await this.mintToken();
    return { token };
  }

  private async mintToken() {
    const token = `mcp_sk_${randomBytes(24).toString('hex')}`;
    const row = await this.prisma.mcpToken.create({
      data: {
        tokenHash: sha256(token),
        prefix: token.slice(0, 14),
        name: 'Default connector',
      },
    });
    return { token, row };
  }

  /** Validate an MCP bearer token; updates lastUsedAt. */
  async validateToken(token: string | undefined): Promise<boolean> {
    if (!token) return false;
    const row = await this.prisma.mcpToken.findUnique({ where: { tokenHash: sha256(token) } });
    if (!row || row.revoked) return false;
    await this.prisma.mcpToken.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } });
    return true;
  }

  /** Build a fresh MCP server with the full tool catalog. */
  createServer(): McpServer {
    const server = new McpServer({ name: 'banana-studio', version: '0.1.0' });
    const text = (data: unknown) => ({
      content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
    });

    // The SDK's tool() infers handler args from the zod shape, which makes
    // TypeScript's instantiation explode (TS2589). Register through a loosely
    // typed wrapper — zod still validates at runtime, we just skip the inference.
    type ToolResult = { content: { type: 'text'; text: string }[] };
     
    const tool = server.tool.bind(server) as unknown as (
      name: string,
      description: string,
      schema: Record<string, z.ZodTypeAny>,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      handler: (args: any) => ToolResult | Promise<ToolResult>,
    ) => void;

    // ---- Projects & identity ------------------------------------------------
    tool('list_projects', 'List all projects.', {}, async () => text(await this.projects.list()));

    tool(
      'create_project',
      'Create a project with client details.',
      {
        name: z.string(),
        clientName: z.string(),
        clientDetails: z.string().optional(),
        palette: z.array(z.string()).optional(),
      },
      async (args) => text(await this.projects.create(args)),
    );

    tool(
      'get_identity',
      "Read a project's full brand identity (palette, logo/asset list, document list).",
      { projectId: z.string() },
      async ({ projectId }) => text(await this.identity.getFullIdentity(projectId)),
    );

    // ---- Generation ---------------------------------------------------------
    tool(
      'generate_images',
      "Generate images for a project from a prompt. When useIdentity is true (the DEFAULT), the project's uploaded brand identity files (logo, design references, PDF guides) are AUTOMATICALLY attached to the AI as reference images — so the real logo/brand is used instead of being redrawn from scratch and garbled. Set useIdentity=false to generate with no brand references. You can also pass explicit referenceImageIds (previously generated/uploaded library images) to edit or build upon them.",
      {
        projectId: z.string(),
        prompt: z.string(),
        model: modelEnum.optional(),
        tier: tierEnum.optional(),
        count: z.number().int().min(1).max(10).optional(),
        resolution: z.enum(['1K', '2K', '4K']).optional(),
        useIdentity: z.boolean().optional(),
        referenceImageIds: z.array(z.string()).optional(),
      },
      async ({ projectId, useIdentity, referenceImageIds, ...dto }) => {
        const referenceDocumentIds =
          useIdentity === false ? [] : await this.identityDocIds(projectId);
        return text(
          await this.generation.generate(projectId, {
            ...dto,
            referenceDocumentIds,
            referenceImageIds,
          }),
        );
      },
    );

    tool(
      'list_images',
      "List a project's generated images.",
      { projectId: z.string() },
      async ({ projectId }) => text(await this.images.listForProject(projectId)),
    );

    tool(
      'create_share_link',
      'Create a public share link for an image.',
      { imageId: z.string(), expiresInDays: z.number().int().min(0).optional() },
      async ({ imageId, expiresInDays }) => text(await this.images.share(imageId, expiresInDays)),
    );

    // ---- Canvas (full control) ---------------------------------------------
    tool(
      'list_canvases',
      "List a project's canvases.",
      { projectId: z.string() },
      async ({ projectId }) => text(await this.canvas.listForProject(projectId)),
    );

    tool('get_canvas', 'Get a canvas with its nodes and edges.', { canvasId: z.string() }, async ({ canvasId }) =>
      text(await this.canvas.get(canvasId)),
    );

    tool(
      'create_canvas',
      'Create a complete canvas for a project (optionally with nodes/edges).',
      {
        projectId: z.string(),
        name: z.string(),
        model: modelEnum.optional(),
      },
      async ({ projectId, name, model }) =>
        text(await this.canvas.create(projectId, { name, model })),
    );

    tool(
      'apply_template',
      'Replace a canvas graph with a built-in template (text2image, carousel, editUpscale, product).',
      {
        canvasId: z.string(),
        template: z.enum(['text2image', 'carousel', 'editUpscale', 'product']),
        model: modelEnum.optional(),
      },
      async ({ canvasId, template, model }) => {
        const { nodes, edges } = buildTemplate(template, model ?? DEFAULT_MODEL_ID);
        return text(await this.canvas.setGraph(canvasId, nodes, edges, model));
      },
    );

    tool(
      'add_node',
      "Add a node to a canvas. type: prompt | generate | image | edit | note | palette | brand. For generate/edit nodes you can set `model` (nano_banana_pro | nano_banana_2_1 | nano_banana_2 | nano_banana_2_lite | nano_banana) per node, `resolution` ('0.5K'|'1K'|'2K'|'4K' — ignored by a model that does not support the size you ask for), and (generate only) `useBrand` to attach the brand identity/logo.",
      {
        canvasId: z.string(),
        type: z.enum(['prompt', 'generate', 'image', 'edit', 'note', 'palette', 'brand']),
        x: z.number().optional(),
        y: z.number().optional(),
        text: z.string().optional(),
        model: modelEnum.optional(),
        useBrand: z.boolean().optional(),
        resolution: z.enum(['1K', '2K', '4K']).optional(),
        op: z.enum(['edit', 'inpaint', 'variation', 'upscale', 'removebg', 'outpaint']).optional(),
      },
      async ({ canvasId, type, x, y, text: nodeText, model, useBrand, resolution, op }) => {
        const c = await this.canvas.get(canvasId);
        // Palette/brand nodes are seeded from the project's real identity.
        let brand: { colors: string[]; client: string; docCount: number } | undefined;
        if (type === 'palette' || type === 'brand') {
          const idn = await this.identity.getFullIdentity(c.projectId as string);
          brand = {
            colors: idn.palette ?? [],
            client: idn.clientName ?? '',
            docCount: idn.documents?.length ?? 0,
          };
        }
        const node: GraphNode = {
          id: nid(type),
          type,
          position: { x: x ?? 80, y: y ?? 80 },
          data: this.defaultNodeData(type, nodeText, brand, { model, useBrand, resolution, op }),
        };
        const nodes = [...(c.nodes as GraphNode[]), node];
        return text(await this.canvas.setGraph(canvasId, nodes, c.edges as GraphEdge[]));
      },
    );

    tool(
      'connect_nodes',
      "Connect one node's output to another node's input.",
      { canvasId: z.string(), sourceId: z.string(), targetId: z.string() },
      async ({ canvasId, sourceId, targetId }) => {
        const c = await this.canvas.get(canvasId);
        const edge: GraphEdge = { id: `e-${sourceId}-${targetId}`, source: sourceId, target: targetId };
        const edges = [...(c.edges as GraphEdge[]).filter((e) => e.id !== edge.id), edge];
        return text(await this.canvas.setGraph(canvasId, c.nodes as GraphNode[], edges));
      },
    );

    tool(
      'run_canvas',
      'Run the canvas: fills generate/edit nodes with results.',
      { canvasId: z.string() },
      async ({ canvasId }) => text(await this.runCanvas(canvasId)),
    );

    tool(
      'copy_canvas',
      'Copy a canvas into another project.',
      { canvasId: z.string(), toProjectId: z.string(), name: z.string().optional() },
      async ({ canvasId, toProjectId, name }) =>
        text(await this.canvas.copyToProject(canvasId, toProjectId, name)),
    );

    // ---- Upload images (identity reference OR editable library image) ------
    tool(
      'upload_image',
      "Upload a base64 image into a project. target='identity' (default) stores it as a brand identity document (attached as a reference to the AI whenever identity is enabled). target='library' stores it as a real image usable in the gallery, on the canvas, and as an edit input.",
      {
        projectId: z.string(),
        name: z.string(),
        base64: z.string(),
        ext: z.enum(['png', 'jpg', 'jpeg', 'webp', 'gif']).optional(),
        target: z.enum(['identity', 'library']).optional(),
      },
      async ({ projectId, name, base64, ext, target }) => {
        if (target === 'library') {
          return text(await this.images.createFromUpload(projectId, base64, ext ?? 'png', name));
        }
        return text(await this.identity.addDocumentFromBase64(projectId, name, ext ?? 'png', base64));
      },
    );

    tool(
      'add_image_node',
      'Place an image onto a canvas as an image node (so it can be connected to an edit node and edited). Provide either an existing library imageId, or base64 image data to upload first. The node can then feed an edit/generate flow via connect_nodes + run_canvas.',
      {
        canvasId: z.string(),
        imageId: z.string().optional(),
        base64: z.string().optional(),
        name: z.string().optional(),
        ext: z.enum(['png', 'jpg', 'jpeg', 'webp', 'gif']).optional(),
        x: z.number().optional(),
        y: z.number().optional(),
      },
      async ({ canvasId, imageId, base64, name, ext, x, y }) => {
        const c = await this.canvas.get(canvasId);
        let img;
        if (base64) {
          img = await this.images.createFromUpload(c.projectId as string, base64, ext ?? 'png', name ?? 'Uploaded image');
        } else if (imageId) {
          img = await this.images.getById(imageId);
        } else {
          throw new Error('Provide either imageId or base64.');
        }
        const node: GraphNode = {
          id: nid('image'),
          type: 'image',
          position: { x: x ?? 80, y: y ?? 80 },
          data: { url: img.url, imageId: img.id, grad: img.grad ?? GRADS[0], label: name ?? '' },
        };
        const nodes = [...(c.nodes as GraphNode[]), node];
        await this.canvas.setGraph(canvasId, nodes, c.edges as GraphEdge[]);
        return text({ node, image: img });
      },
    );

    // ---- Tasks (full control) ----------------------------------------------
    tool('list_tasks', "List a project's tasks (with subtasks & comments).", { projectId: z.string() }, async ({ projectId }) =>
      text(await this.tasks.listForProject(projectId)),
    );

    tool(
      'create_task',
      'Create a task in a project.',
      { projectId: z.string(), title: z.string(), status: taskStatusEnum.optional() },
      async ({ projectId, title, status }) => text(await this.tasks.create(projectId, { title, status })),
    );

    tool(
      'update_task',
      'Update a task (title, description, status, assignee).',
      {
        taskId: z.string(),
        title: z.string().optional(),
        description: z.string().optional(),
        status: taskStatusEnum.optional(),
        assigneeId: z.string().nullable().optional(),
      },
      async ({ taskId, ...patch }) => text(await this.tasks.update(taskId, patch)),
    );

    tool('delete_task', 'Delete a task.', { taskId: z.string() }, async ({ taskId }) => {
      await this.tasks.remove(taskId);
      return text({ deleted: true });
    });

    tool(
      'add_subtask',
      'Add a subtask (checklist item) to a task.',
      { taskId: z.string(), title: z.string() },
      async ({ taskId, title }) => text(await this.tasks.addSubtask(taskId, { title })),
    );

    tool(
      'toggle_subtask',
      'Set a subtask done/undone (and optionally rename it).',
      { subtaskId: z.string(), done: z.boolean().optional(), title: z.string().optional() },
      async ({ subtaskId, done, title }) => text(await this.tasks.updateSubtask(subtaskId, { done, title })),
    );

    tool(
      'add_task_comment',
      'Add a comment to a task (authored by the workspace owner).',
      { taskId: z.string(), body: z.string() },
      async ({ taskId, body }) => {
        const owner = await this.prisma.user.findFirst({ where: { role: 'owner' } });
        if (!owner) throw new Error('No owner user to author the comment.');
        return text(await this.tasks.addComment(taskId, owner.id, { body }));
      },
    );

    // ---- Plan: campaigns (full control) ------------------------------------
    tool(
      'list_campaigns',
      "List a project's campaigns (date ranges, color, description).",
      { projectId: z.string() },
      async ({ projectId }) => text(await this.campaigns.listForProject(projectId)),
    );

    tool(
      'create_campaign',
      'Create a campaign in a project. Dates are ISO strings (e.g. 2026-07-01).',
      {
        projectId: z.string(),
        name: z.string(),
        startDate: z.string(),
        endDate: z.string(),
        description: z.string().optional(),
        color: z.string().optional(),
      },
      async ({ projectId, ...dto }) => text(await this.campaigns.create(projectId, dto)),
    );

    tool(
      'update_campaign',
      'Update a campaign (name, description, color, start/end date).',
      {
        campaignId: z.string(),
        name: z.string().optional(),
        description: z.string().optional(),
        color: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      },
      async ({ campaignId, ...patch }) => text(await this.campaigns.update(campaignId, patch)),
    );

    tool('delete_campaign', 'Delete a campaign.', { campaignId: z.string() }, async ({ campaignId }) => {
      await this.campaigns.remove(campaignId);
      return text({ deleted: true });
    });

    // ---- Plan: posts (schedule, platforms, budget, reminders, results) -----
    tool(
      'list_posts',
      "List a project's scheduled/published posts (optionally filtered by campaign).",
      { projectId: z.string(), campaignId: z.string().optional() },
      async ({ projectId, campaignId }) => text(await this.posts.listForProject(projectId, campaignId)),
    );

    const postFields = {
      imageId: z.string().optional(),
      campaignId: z.string().optional(),
      title: z.string().optional(),
      caption: z.string().optional(),
      platforms: z.array(z.string()).optional(),
      status: postStatusEnum.optional(),
      isPaid: z.boolean().optional(),
      budget: z.number().optional(),
      scheduledAt: z.string().optional(),
      publishedAt: z.string().optional(),
      reminderAt: z.string().optional(),
      results: z.record(z.number()).optional(),
    };

    tool(
      'create_post',
      "Create a post in the project's plan. platforms is a list (e.g. ['instagram','facebook']). status: draft | scheduled | published. Attach a generated image via imageId. results is a metrics map (impressions, reach, likes, …). Dates are ISO strings.",
      { projectId: z.string(), ...postFields },
      async ({ projectId, ...dto }) => text(await this.posts.create(projectId, dto)),
    );

    tool(
      'update_post',
      'Update a post (any field). Editing reminderAt re-arms the reminder email.',
      { postId: z.string(), ...postFields },
      async ({ postId, ...patch }) => text(await this.posts.update(postId, patch)),
    );

    tool('delete_post', 'Delete a post.', { postId: z.string() }, async ({ postId }) => {
      await this.posts.remove(postId);
      return text({ deleted: true });
    });

    tool(
      'send_post_reminder',
      "Send a reminder email for a post now. Defaults to the workspace owner's email if `to` is omitted (requires SMTP configured in Settings).",
      { postId: z.string(), to: z.string().optional() },
      async ({ postId, to }) => {
        let recipient = to;
        if (!recipient) {
          const owner = await this.prisma.user.findFirst({ where: { role: 'owner' } });
          if (!owner?.email) throw new Error('No recipient given and no owner email found.');
          recipient = owner.email;
        }
        return text(await this.posts.sendReminder(postId, recipient));
      },
    );

    // ---- Plan: email templates ---------------------------------------------
    tool('list_email_templates', 'List reusable email templates.', {}, async () =>
      text(await this.emailTemplates.list()),
    );

    tool(
      'create_email_template',
      'Create an email template. Body may contain {{variables}} substituted when sending.',
      { name: z.string(), subject: z.string(), body: z.string() },
      async (dto) => text(await this.emailTemplates.create(dto)),
    );

    tool(
      'update_email_template',
      'Update an email template (name, subject, body).',
      {
        templateId: z.string(),
        name: z.string().optional(),
        subject: z.string().optional(),
        body: z.string().optional(),
      },
      async ({ templateId, ...patch }) => text(await this.emailTemplates.update(templateId, patch)),
    );

    tool('delete_email_template', 'Delete an email template.', { templateId: z.string() }, async ({ templateId }) => {
      await this.emailTemplates.remove(templateId);
      return text({ deleted: true });
    });

    return server;
  }

  private defaultNodeData(
    type: string,
    text?: string,
    brand?: { colors: string[]; client: string; docCount: number },
    opts?: { model?: ModelId; useBrand?: boolean; resolution?: string; op?: string },
  ): Record<string, unknown> {
    // Per-node model (falls back to Pro). Node data uses the frontend id format.
    const feModel = toFrontendModel(opts?.model ?? DEFAULT_MODEL_ID);
    const resolution = opts?.resolution ?? '2K';
    switch (type) {
      case 'prompt':
        return { text: text ?? '' };
      case 'generate':
        return { model: feModel, tier: 'batch', formatId: 'ig-square', count: 1, status: 'idle', results: [], useBrand: opts?.useBrand ?? true, resolution };
      case 'image':
        return { grad: GRADS[0] };
      case 'edit':
        return { op: opts?.op ?? 'edit', instruction: text ?? '', model: feModel, status: 'idle', result: null, resolution };
      case 'note':
        return { text: text ?? '', hue: 70 };
      case 'palette':
        return { colors: brand?.colors ?? [], name: text ?? '' };
      case 'brand':
        return { client: brand?.client ?? '', colors: brand?.colors ?? [], docCount: brand?.docCount ?? 0 };
      default:
        return {};
    }
  }

  /** Ids of the project's identity documents usable as AI reference inputs (logo, design refs, PDF guides). */
  private async identityDocIds(projectId: string): Promise<string[]> {
    const idn = await this.identity.getFullIdentity(projectId);
    return (idn.documents ?? [])
      .filter((d) => SUPPORTED_REF_EXT.includes(String(d.ext).toLowerCase()))
      .map((d) => d.id);
  }

  /**
   * Brand text block + reference doc ids for a project — the server-side twin of
   * the frontend `useCanvasRun` brand logic. Ensures the real logo/identity files
   * are sent to the AI (so the logo is used, not redrawn and garbled).
   */
  private async brandContext(projectId: string): Promise<{ text: string; docIds: string[] }> {
    const idn = await this.identity.getFullIdentity(projectId);
    const bits = [idn.clientName?.trim(), idn.clientDetails?.trim()].filter(Boolean);
    let t = '';
    if (bits.length) t += `\n\n— Brand identity —\nBrand: ${bits.join(' — ')}.`;
    if (idn.palette?.length)
      t += `\nBrand color palette: ${idn.palette.join(', ')}. Make these the dominant colors.`;
    const docIds = (idn.documents ?? [])
      .filter((d) => SUPPORTED_REF_EXT.includes(String(d.ext).toLowerCase()))
      .map((d) => d.id);
    return { text: t, docIds };
  }

  /**
   * Execute a canvas against the real generation pipeline (the server-side twin
   * of the frontend `useCanvasRun`): generate nodes first (prompt from connected
   * prompt nodes + brand), then edit nodes (input image from the connected node).
   * Results are stored as GenResult `{ grad, url, imageId }` — real images.
   */
  private async runCanvas(canvasId: string) {
    const c = await this.canvas.get(canvasId);
    const projectId = c.projectId as string;
    const nodes = c.nodes as GraphNode[];
    const edges = c.edges as GraphEdge[];

    const toResult = (im: { id: string; url?: string | null; grad?: unknown }) => ({
      grad: im.grad ?? GRADS[0],
      url: im.url ?? undefined,
      imageId: im.id,
    });
    const inboundSources = (nodeId: string) =>
      edges.filter((e) => e.target === nodeId).map((e) => e.source);

    // Brand identity (logo/refs + text). Fetched once; attached to any generate
    // node whose `useBrand` is on (default) so the real logo reaches the AI.
    const brand = await this.brandContext(projectId);

    // 1) Generate nodes.
    for (const node of nodes) {
      if (node.type !== 'generate') continue;
      const srcIds = inboundSources(node.id);
      let prompt = nodes
        .filter((n) => srcIds.includes(n.id) && n.type === 'prompt')
        .map((n) => String((n.data as { text?: unknown }).text ?? '').trim())
        .filter(Boolean)
        .join('\n');
      if (!prompt) {
        node.data.error = 'No connected prompt node.';
        continue;
      }
      const useBrand = node.data.useBrand !== false;
      if (useBrand) prompt += brand.text;
      try {
        const made = await this.generation.generate(projectId, {
          prompt,
          model: toApiModel(node.data.model),
          tier: (node.data.tier as TierId) ?? TierId.standard,
          count: Number(node.data.count ?? 1),
          resolution: node.data.resolution as string | undefined,
          referenceDocumentIds: useBrand ? brand.docIds : [],
        });
        node.data.results = made.map(toResult);
        node.data.status = 'done';
        delete node.data.error;
      } catch (err) {
        node.data.status = 'idle';
        node.data.error = (err as Error).message;
      }
    }

    // 2) Edit nodes — consume the (now real) upstream image. Ordered by
    // dependency so a chained edit runs after the edit it consumes.
    for (const node of orderEditNodes(nodes, edges)) {
      const inbound = edges.find((e) => e.target === node.id);
      const src = inbound ? nodes.find((n) => n.id === inbound.source) : undefined;
      let imageId: string | undefined;
      if (src?.type === 'generate') {
        imageId = (src.data.results as { imageId?: string }[] | undefined)?.find((r) => r?.imageId)?.imageId;
      } else if (src?.type === 'edit') {
        imageId = (src.data.result as { imageId?: string } | null | undefined)?.imageId;
      } else if (src?.type === 'image') {
        imageId = (src.data as { imageId?: string }).imageId;
      }
      if (!imageId) {
        node.data.error = 'No connected image to edit.';
        continue;
      }
      try {
        const made = await this.generation.generate(projectId, {
          prompt: framedEditInstruction(String(node.data.instruction ?? '')),
          model: toApiModel(node.data.model),
          count: 1,
          resolution: node.data.resolution as string | undefined,
          referenceImageIds: [imageId],
        });
        node.data.result = made[0] ? toResult(made[0]) : null;
        node.data.status = 'done';
        delete node.data.error;
      } catch (err) {
        node.data.status = 'idle';
        node.data.error = (err as Error).message;
      }
    }

    return this.canvas.setGraph(canvasId, nodes, edges);
  }
}
