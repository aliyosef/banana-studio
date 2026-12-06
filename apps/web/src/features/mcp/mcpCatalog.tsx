import type { ReactNode } from 'react';
import {
  FolderKanban,
  FolderPlus,
  Palette,
  Wand2,
  Images,
  Share2,
  Workflow,
  Eye,
  Plus,
  LayoutTemplate,
  Link2,
  Play,
  FolderInput,
  ImagePlus,
  Upload,
  ListTodo,
  CheckSquare,
  SquarePen,
  Trash2,
  ListChecks,
  ToggleLeft,
  MessageSquare,
  Megaphone,
  CalendarPlus,
  CalendarClock,
  CalendarRange,
  Send,
  Mail,
  FileText,
  ShieldCheck,
  Sparkles,
  Gauge,
  BadgeCheck,
} from 'lucide-react';

/** Bilingual string. The MCP docs page is a technical dataset, so descriptions
 *  are co-located here (en + ar) instead of scattered across i18n keys. */
export interface Bi {
  en: string;
  ar: string;
}

export interface McpTool {
  name: string;
  icon: ReactNode;
  /** Argument signature (optional args marked with `?`). */
  params: string;
  desc: Bi;
}

export interface McpGroup {
  id: string;
  icon: ReactNode;
  label: Bi;
  intro: Bi;
  tools: McpTool[];
}

const ic = (n: ReactNode) => n;

export const MCP_GROUPS: McpGroup[] = [
  {
    id: 'projects',
    icon: ic(<FolderKanban className="size-4" />),
    label: { en: 'Projects & identity', ar: 'المشاريع والهوية' },
    intro: {
      en: 'A project is a brand workspace. Its identity (client, palette, logo and design files) feeds every generation, so an agent should read the identity first, then create or generate within the project.',
      ar: 'المشروع هو مساحة عمل للعلامة. هويته (العميل، الألوان، اللوجو وملفات التصميم) تغذّي كل عملية توليد، لذا يقرأ الوكيل الهوية أولاً ثم يُنشئ أو يولّد داخل المشروع.',
    },
    tools: [
      {
        name: 'list_projects',
        icon: ic(<FolderKanban className="size-4" />),
        params: '—',
        desc: {
          en: 'Returns every project with its client name, palette and counts. The usual first call to discover project IDs.',
          ar: 'يُرجع كل المشاريع مع اسم العميل والألوان والإحصاءات. عادةً أول نداء لاكتشاف معرّفات المشاريع.',
        },
      },
      {
        name: 'create_project',
        icon: ic(<FolderPlus className="size-4" />),
        params: 'name, clientName, clientDetails?, palette?',
        desc: {
          en: 'Creates a new brand workspace. Pass a palette (OKLCH/hex list) to seed the identity colors used by later generations.',
          ar: 'يُنشئ مساحة علامة جديدة. مرّر لوحة ألوان (OKLCH/hex) لتهيئة ألوان الهوية التي تستخدمها عمليات التوليد لاحقاً.',
        },
      },
      {
        name: 'get_identity',
        icon: ic(<Palette className="size-4" />),
        params: 'projectId',
        desc: {
          en: "Reads the full brand identity: client details, palette, asset list and uploaded documents (logo, guides). Read this before generating so the agent knows what the brand looks like.",
          ar: 'يقرأ الهوية الكاملة: تفاصيل العميل، الألوان، قائمة الأصول والمستندات المرفوعة (اللوجو، الأدلة). اقرأه قبل التوليد ليعرف الوكيل شكل العلامة.',
        },
      },
    ],
  },
  {
    id: 'generation',
    icon: ic(<Wand2 className="size-4" />),
    label: { en: 'Image generation', ar: 'توليد الصور' },
    intro: {
      en: 'Generates real images through the Gemini (Nano-Banana) pipeline. Results are stored as gallery assets with public URLs, reusable as references and shareable.',
      ar: 'يولّد صوراً حقيقية عبر خط Gemini (Nano-Banana). النتائج تُحفظ كأصول في المعرض بروابط عامة، قابلة لإعادة الاستخدام كمراجع وللمشاركة.',
    },
    tools: [
      {
        name: 'generate_images',
        icon: ic(<Wand2 className="size-4" />),
        params: 'projectId, prompt, model?, tier?, count?, useIdentity?, referenceImageIds?',
        desc: {
          en: "The core tool. `useIdentity` defaults ON — the project's logo and brand files are auto-attached as references so the AI uses the real logo instead of redrawing it. `count` defaults to 1, `tier` defaults to batch (cheapest). Pass `referenceImageIds` to build on / edit existing images.",
          ar: 'الأداة الأساسية. `useIdentity` مفعّل افتراضياً — يُرفق اللوجو وملفات العلامة كمراجع فيستخدم الذكاء اللوجو الحقيقي بدل إعادة رسمه. `count` افتراضياً ١، و`tier` افتراضياً batch (الأرخص). مرّر `referenceImageIds` للبناء على/تعديل صور موجودة.',
        },
      },
      {
        name: 'list_images',
        icon: ic(<Images className="size-4" />),
        params: 'projectId',
        desc: {
          en: "Lists a project's generated images with their URLs and metadata (model, tier, aspect).",
          ar: 'يسرد صور المشروع المولّدة مع روابطها وبياناتها (النموذج، المستوى، الأبعاد).',
        },
      },
      {
        name: 'create_share_link',
        icon: ic(<Share2 className="size-4" />),
        params: 'imageId, expiresInDays?',
        desc: {
          en: 'Creates a public, no-auth share link for an image. Omit `expiresInDays` (or 0) for a link that never expires.',
          ar: 'يُنشئ رابط مشاركة عاماً بلا مصادقة لصورة. اترك `expiresInDays` (أو ٠) لرابط لا ينتهي.',
        },
      },
    ],
  },
  {
    id: 'identity',
    icon: ic(<Upload className="size-4" />),
    label: { en: 'Uploads', ar: 'رفع الملفات' },
    intro: {
      en: 'Bring your own images into the system — either as brand identity references (sent to the AI) or as editable library images (usable on the canvas and as edit inputs).',
      ar: 'أدخِل صورك للنظام — إمّا كمراجع هوية (تُرسل للذكاء) أو كصور مكتبة قابلة للتعديل (تُستخدم في الكانفاس وكمدخلات تعديل).',
    },
    tools: [
      {
        name: 'upload_image',
        icon: ic(<ImagePlus className="size-4" />),
        params: "projectId, name, base64, ext?, target?",
        desc: {
          en: "Uploads a base64 image. `target='identity'` (default) stores it as a brand document — attached as a reference whenever identity is enabled. `target='library'` stores it as a real image usable in the gallery, on the canvas, and as an edit input.",
          ar: "يرفع صورة base64. `target='identity'` (الافتراضي) يحفظها كمستند علامة يُرفق كمرجع عند تفعيل الهوية. `target='library'` يحفظها كصورة حقيقية تُستخدم في المعرض والكانفاس وكمدخل تعديل.",
        },
      },
    ],
  },
  {
    id: 'canvas',
    icon: ic(<Workflow className="size-4" />),
    label: { en: 'Canvas (node graph)', ar: 'الكانفاس (رسم العُقد)' },
    intro: {
      en: 'The canvas is a node graph: prompt → generate → edit nodes wired by edges. An agent can build a full pipeline from scratch, connect nodes, then run it — generate nodes fire first, edits consume their upstream image.',
      ar: 'الكانفاس رسمٌ من عُقد: prompt ← generate ← edit موصولة بحواف. يمكن للوكيل بناء خط كامل من الصفر، وصل العُقد، ثم تشغيله — عُقد التوليد تعمل أولاً، والتعديل يستهلك الصورة السابقة له.',
    },
    tools: [
      {
        name: 'list_canvases',
        icon: ic(<Workflow className="size-4" />),
        params: 'projectId',
        desc: { en: "Lists a project's canvases.", ar: 'يسرد لوحات (كانفاس) المشروع.' },
      },
      {
        name: 'get_canvas',
        icon: ic(<Eye className="size-4" />),
        params: 'canvasId',
        desc: {
          en: 'Returns a canvas with its full nodes and edges — inspect the graph before editing it.',
          ar: 'يُرجع الكانفاس بكل عُقده وحوافه — لفحص الرسم قبل تعديله.',
        },
      },
      {
        name: 'create_canvas',
        icon: ic(<Plus className="size-4" />),
        params: 'projectId, name, model?',
        desc: { en: 'Creates a new (empty) canvas in a project.', ar: 'يُنشئ كانفاس جديداً (فارغاً) في مشروع.' },
      },
      {
        name: 'apply_template',
        icon: ic(<LayoutTemplate className="size-4" />),
        params: 'canvasId, template, model?',
        desc: {
          en: 'Replaces the graph with a ready flow: text2image, carousel, editUpscale or product. Fastest way to a working pipeline.',
          ar: 'يستبدل الرسم بخط جاهز: text2image أو carousel أو editUpscale أو product. أسرع طريق لخط عمل جاهز.',
        },
      },
      {
        name: 'add_node',
        icon: ic(<Plus className="size-4" />),
        params: 'canvasId, type, x?, y?, text?',
        desc: {
          en: 'Adds one node. type = prompt | generate | image | edit | note | palette | brand. Palette/brand nodes are auto-seeded from the project identity.',
          ar: 'يضيف عقدة واحدة. النوع = prompt | generate | image | edit | note | palette | brand. عُقد palette/brand تُملأ تلقائياً من هوية المشروع.',
        },
      },
      {
        name: 'connect_nodes',
        icon: ic(<Link2 className="size-4" />),
        params: 'canvasId, sourceId, targetId',
        desc: {
          en: "Wires one node's output into another's input (e.g. prompt → generate, generate → edit).",
          ar: 'يصل مخرج عقدة بمدخل أخرى (مثلاً prompt ← generate، generate ← edit).',
        },
      },
      {
        name: 'run_canvas',
        icon: ic(<Play className="size-4" />),
        params: 'canvasId',
        desc: {
          en: 'Executes the whole graph. Generate nodes run first (prompt + brand identity attached), then edit nodes consume the upstream image. Fills every node with real image results.',
          ar: 'ينفّذ الرسم كاملاً. عُقد التوليد أولاً (مع البرومبت وهوية العلامة المرفقة)، ثم التعديل يستهلك الصورة السابقة. يملأ كل عقدة بنتائج صور حقيقية.',
        },
      },
      {
        name: 'copy_canvas',
        icon: ic(<FolderInput className="size-4" />),
        params: 'canvasId, toProjectId, name?',
        desc: { en: 'Duplicates a canvas into another project.', ar: 'ينسخ كانفاس إلى مشروع آخر.' },
      },
      {
        name: 'add_image_node',
        icon: ic(<ImagePlus className="size-4" />),
        params: 'canvasId, imageId? | base64?, name?, ext?, x?, y?',
        desc: {
          en: 'Places an image on the canvas as an image node — from an existing library image or by uploading base64. Connect it to an edit node to edit it via run_canvas.',
          ar: 'يضع صورة على الكانفاس كعقدة صورة — من صورة مكتبة موجودة أو برفع base64. اوصلها بعقدة تعديل لتعديلها عبر run_canvas.',
        },
      },
    ],
  },
  {
    id: 'tasks',
    icon: ic(<ListTodo className="size-4" />),
    label: { en: 'Tasks', ar: 'المهمات' },
    intro: {
      en: 'A lightweight board per project: tasks with status, subtasks (checklist) and comments. Lets an agent plan and track the creative work it performs.',
      ar: 'لوحة خفيفة لكل مشروع: مهمات بحالة، ومهام فرعية (قائمة تحقّق)، وتعليقات. تتيح للوكيل تخطيط وتتبّع العمل الإبداعي الذي ينفّذه.',
    },
    tools: [
      { name: 'list_tasks', icon: ic(<ListTodo className="size-4" />), params: 'projectId', desc: { en: "Lists a project's tasks with their subtasks and comments.", ar: 'يسرد مهمات المشروع مع مهامها الفرعية وتعليقاتها.' } },
      { name: 'create_task', icon: ic(<CheckSquare className="size-4" />), params: 'projectId, title, status?', desc: { en: 'Creates a task. status = todo | doing | review | done.', ar: 'يُنشئ مهمة. الحالة = todo | doing | review | done.' } },
      { name: 'update_task', icon: ic(<SquarePen className="size-4" />), params: 'taskId, title?, description?, status?, assigneeId?', desc: { en: 'Updates a task — move it across the board, edit its text, or assign it.', ar: 'يعدّل مهمة — نقلها في اللوحة، تحرير نصها، أو إسنادها.' } },
      { name: 'delete_task', icon: ic(<Trash2 className="size-4" />), params: 'taskId', desc: { en: 'Deletes a task.', ar: 'يحذف مهمة.' } },
      { name: 'add_subtask', icon: ic(<ListChecks className="size-4" />), params: 'taskId, title', desc: { en: 'Adds a checklist item to a task.', ar: 'يضيف عنصر قائمة تحقّق لمهمة.' } },
      { name: 'toggle_subtask', icon: ic(<ToggleLeft className="size-4" />), params: 'subtaskId, done?, title?', desc: { en: 'Checks/unchecks a subtask (and can rename it).', ar: 'يُعلّم/يُلغي مهمة فرعية (ويمكن إعادة تسميتها).' } },
      { name: 'add_task_comment', icon: ic(<MessageSquare className="size-4" />), params: 'taskId, body', desc: { en: 'Adds a comment to a task (authored by the workspace owner).', ar: 'يضيف تعليقاً لمهمة (باسم مالك المساحة).' } },
    ],
  },
  {
    id: 'plan',
    icon: ic(<CalendarRange className="size-4" />),
    label: { en: 'Plan: campaigns, posts & email', ar: 'الخطة: الحملات والمنشورات والبريد' },
    intro: {
      en: 'The content calendar. Group work into campaigns, schedule posts (with an attached image, platforms, budget, reminders and result metrics), and manage reusable email templates + reminder emails.',
      ar: 'تقويم المحتوى. اجمع العمل في حملات، وجدوِل المنشورات (بصورة مرفقة، منصات، ميزانية، تذكيرات ونتائج)، وأدِر قوالب بريد قابلة لإعادة الاستخدام ورسائل التذكير.',
    },
    tools: [
      { name: 'list_campaigns', icon: ic(<Megaphone className="size-4" />), params: 'projectId', desc: { en: "Lists a project's campaigns (date ranges, color, description).", ar: 'يسرد حملات المشروع (المدى الزمني، اللون، الوصف).' } },
      { name: 'create_campaign', icon: ic(<CalendarPlus className="size-4" />), params: 'projectId, name, startDate, endDate, description?, color?', desc: { en: 'Creates a campaign spanning a date range. Dates are ISO strings.', ar: 'يُنشئ حملة تمتد على مدى زمني. التواريخ نصوص ISO.' } },
      { name: 'update_campaign', icon: ic(<SquarePen className="size-4" />), params: 'campaignId, name?, description?, color?, startDate?, endDate?', desc: { en: 'Updates a campaign.', ar: 'يعدّل حملة.' } },
      { name: 'delete_campaign', icon: ic(<Trash2 className="size-4" />), params: 'campaignId', desc: { en: 'Deletes a campaign.', ar: 'يحذف حملة.' } },
      { name: 'list_posts', icon: ic(<CalendarClock className="size-4" />), params: 'projectId, campaignId?', desc: { en: 'Lists scheduled/published posts, optionally filtered by campaign.', ar: 'يسرد المنشورات المجدولة/المنشورة، مع تصفية اختيارية بالحملة.' } },
      { name: 'create_post', icon: ic(<CalendarPlus className="size-4" />), params: 'projectId, imageId?, campaignId?, title?, caption?, platforms?, status?, isPaid?, budget?, scheduledAt?, publishedAt?, reminderAt?, results?', desc: { en: 'Creates a post. Attach a generated image via imageId, set platforms (e.g. instagram, facebook), status (draft|scheduled|published), a budget, a reminder time and result metrics.', ar: 'يُنشئ منشوراً. أرفق صورة مولّدة عبر imageId، وحدّد المنصات (مثل instagram، facebook)، والحالة (draft|scheduled|published)، وميزانية، ووقت تذكير، ونتائج.' } },
      { name: 'update_post', icon: ic(<SquarePen className="size-4" />), params: 'postId, …same fields', desc: { en: 'Updates a post. Editing reminderAt re-arms the reminder email.', ar: 'يعدّل منشوراً. تعديل reminderAt يُعيد تفعيل بريد التذكير.' } },
      { name: 'delete_post', icon: ic(<Trash2 className="size-4" />), params: 'postId', desc: { en: 'Deletes a post.', ar: 'يحذف منشوراً.' } },
      { name: 'send_post_reminder', icon: ic(<Send className="size-4" />), params: 'postId, to?', desc: { en: "Sends a reminder email for a post now. Defaults to the owner's email. Requires SMTP configured in Settings.", ar: 'يرسل بريد تذكير لمنشور الآن. الافتراضي بريد المالك. يتطلب إعداد SMTP في الإعدادات.' } },
      { name: 'list_email_templates', icon: ic(<Mail className="size-4" />), params: '—', desc: { en: 'Lists reusable email templates.', ar: 'يسرد قوالب البريد القابلة لإعادة الاستخدام.' } },
      { name: 'create_email_template', icon: ic(<FileText className="size-4" />), params: 'name, subject, body', desc: { en: 'Creates an email template. Body may contain {{variables}}.', ar: 'يُنشئ قالب بريد. يمكن أن يحوي المتن {{متغيرات}}.' } },
      { name: 'update_email_template', icon: ic(<SquarePen className="size-4" />), params: 'templateId, name?, subject?, body?', desc: { en: 'Updates an email template.', ar: 'يعدّل قالب بريد.' } },
      { name: 'delete_email_template', icon: ic(<Trash2 className="size-4" />), params: 'templateId', desc: { en: 'Deletes an email template.', ar: 'يحذف قالب بريد.' } },
    ],
  },
];

/** Cross-cutting behaviors — how the tools act & integrate, beyond any single call. */
export interface McpBehavior {
  icon: ReactNode;
  title: Bi;
  body: Bi;
}

export const MCP_BEHAVIORS: McpBehavior[] = [
  {
    icon: ic(<BadgeCheck className="size-4" />),
    title: { en: 'Identity-aware by default', ar: 'مدركة للهوية افتراضياً' },
    body: {
      en: "When a project has a logo/brand files and identity is enabled, generation auto-attaches them to the AI as references — so the real logo is used, not redrawn and garbled. This holds for generate_images and run_canvas alike.",
      ar: 'عندما يملك المشروع لوجو/ملفات علامة والهوية مفعّلة، يرفقها التوليد تلقائياً للذكاء كمراجع — فيُستخدم اللوجو الحقيقي بدل إعادة رسمه وتشويهه. ينطبق على generate_images وrun_canvas معاً.',
    },
  },
  {
    icon: ic(<Gauge className="size-4" />),
    title: { en: 'Cheap & minimal by default', ar: 'اقتصادية ومُوجزة افتراضياً' },
    body: {
      en: 'Every generation defaults to 1 image at the batch tier (the cheapest). Raise count or switch tier only when you explicitly need more.',
      ar: 'كل توليد افتراضياً صورة واحدة على مستوى batch (الأرخص). ارفع العدد أو غيّر المستوى فقط عند الحاجة الصريحة.',
    },
  },
  {
    icon: ic(<Sparkles className="size-4" />),
    title: { en: 'Real, reusable assets', ar: 'أصول حقيقية قابلة لإعادة الاستخدام' },
    body: {
      en: 'Generated and uploaded images are stored with public URLs, appear in the gallery, can seed canvas image nodes, be attached to posts, or be shared via a link.',
      ar: 'الصور المولّدة والمرفوعة تُحفظ بروابط عامة، وتظهر في المعرض، وتُغذّي عُقد صور الكانفاس، وتُرفق بالمنشورات، أو تُشارك برابط.',
    },
  },
  {
    icon: ic(<ShieldCheck className="size-4" />),
    title: { en: 'Authenticated & stateless', ar: 'موثّقة وبلا حالة' },
    body: {
      en: 'One Streamable-HTTP endpoint secured by a bearer token. Each request is independent — regenerate the token anytime to instantly revoke all clients.',
      ar: 'نقطة Streamable-HTTP واحدة محميّة بتوكن. كل طلب مستقل — أعد توليد التوكن في أي وقت لإلغاء كل العملاء فوراً.',
    },
  },
];

/** End-to-end recipes chaining several tools. */
export interface McpWorkflow {
  title: Bi;
  body: Bi;
  chain: string[];
}

export const MCP_WORKFLOWS: McpWorkflow[] = [
  {
    title: { en: 'Brand-consistent post', ar: 'منشور متّسق مع العلامة' },
    body: {
      en: 'Create the workspace, upload the logo as identity, generate an on-brand image, then schedule it as a post with a reminder.',
      ar: 'أنشئ المساحة، ارفع اللوجو كهوية، ولّد صورة متّسقة مع العلامة، ثم جدولها كمنشور مع تذكير.',
    },
    chain: ['create_project', 'upload_image', 'generate_images', 'create_post', 'send_post_reminder'],
  },
  {
    title: { en: 'Iterative canvas edit', ar: 'تعديل تكراري على الكانفاس' },
    body: {
      en: 'Drop an image onto a canvas, add an edit node, wire them, then run — the edit consumes the image and returns a new version.',
      ar: 'ضع صورة على كانفاس، أضف عقدة تعديل، اوصلهما، ثم شغّل — يستهلك التعديل الصورة ويُعيد نسخة جديدة.',
    },
    chain: ['create_canvas', 'add_image_node', 'add_node', 'connect_nodes', 'run_canvas'],
  },
  {
    title: { en: 'Plan a campaign', ar: 'تخطيط حملة' },
    body: {
      en: 'Open a campaign, attach generated images to several scheduled posts across platforms, then review the calendar.',
      ar: 'افتح حملة، أرفق صوراً مولّدة بعدة منشورات مجدولة عبر المنصات، ثم راجع التقويم.',
    },
    chain: ['create_campaign', 'generate_images', 'create_post', 'list_posts'],
  },
];

export const MCP_TOOL_COUNT = MCP_GROUPS.reduce((n, g) => n + g.tools.length, 0);
