# 🍌 Banana Studio

A self-hosted, bilingual (AR/EN) control panel for generating client images with
Google's Gemini image models. Organise work by client project, upload each client's
visual identity, write prompts, generate, curate, and share — with an **MCP server**
built in, so Claude Code and other agents can drive the whole thing.

> Calm creative studio. The generated images are the only loud thing in the room.
> See [`PRODUCT.md`](./PRODUCT.md) (strategy) and [`DESIGN.md`](./DESIGN.md) (visual system).

**Everything stays on your own server:** your database, your images, your API key.

---

<p align="center">
  <img src="docs/screenshots/generate.png" alt="The Generate screen: the prompt box, the model, cost-tier, resolution and format controls, and the brand identity that is folded into every prompt" width="100%">
</p>

<p align="center"><em>Writing a prompt for a client project. The brand description and palette below the box are appended to every request, so the model never has to be reminded who the client is.</em></p>

|  |  |
|---|---|
| <img src="docs/screenshots/overview.png" alt="Studio overview with active project count and recent projects" width="100%"> | <img src="docs/screenshots/projects.png" alt="Project list, each card showing the client palette and status" width="100%"> |
| **Overview** — what is active, what was rendered lately. | **Projects** — one per client, each with its own palette and status. |
| <img src="docs/screenshots/brand-identity.png" alt="Brand identity tab with colours and uploaded identity files" width="100%"> | <img src="docs/screenshots/canvas.png" alt="Node canvas for chaining prompts and reference images" width="100%"> |
| **Brand identity** — the colours, logos and files the generator reads from. | **Canvas** — chain prompts and references into a node graph. |
| <img src="docs/screenshots/arabic-rtl.png" alt="The same Generate screen in Arabic, laid out right to left" width="100%"> | <img src="docs/screenshots/dark-mode.png" alt="The Generate screen in dark mode" width="100%"> |
| **Arabic** — a real right-to-left layout, not a mirrored English one. | **Dark mode** — every screen, both themes. |

<p align="center">
  <img src="docs/screenshots/mcp-connector.png" alt="MCP Connector page showing the ready-to-paste client configuration" width="100%">
</p>

<p align="center"><em>The built-in MCP server. Paste the config into Claude Code and an agent can read a client's identity, generate on-brand images, and run the canvas on your behalf.</em></p>

---

## Requirements

| | |
|---|---|
| **Node.js** | 22 or newer (`node -v`) |
| **MySQL / MariaDB** | MySQL 8.0+ or MariaDB 10.4+ |
| **Gemini API key** | free from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |

---

## Install (local)

### 1. Get the code and its dependencies

```bash
git clone https://github.com/<your-account>/banana-studio.git
cd banana-studio
npm install
```

### 2. Create an empty database

```sql
CREATE DATABASE banana_studio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Write the API configuration

```bash
cp apps/api/.env.example apps/api/.env
```

Open `apps/api/.env` and set **four** things:

- `DATABASE_URL` — the database you just created, with your MySQL user and password.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — two *different* random values.
- `ENCRYPTION_KEY` — one more random value; it encrypts your Gemini key in the database.

Generate each one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then the frontend:

```bash
cp apps/web/.env.example apps/web/.env
```

The default (`http://localhost:4000/api/v1`) is correct for local development.

### 4. Create the tables

```bash
npm run prisma:generate -w @banana/api
npm run prisma:deploy   -w @banana/api
```

### 5. Start it

In two terminals:

```bash
npm run start:dev -w @banana/api   # API  → http://localhost:4000
npm run dev       -w @banana/web   # app  → http://localhost:5173
```

### 6. Finish setup in the browser

Open **http://localhost:5173**. Because no account exists yet, you land on the setup
wizard: it tests your database connection, then creates your owner account. After that
the wizard closes itself permanently and you sign in normally.

> The owner password must be at least 12 characters and contain a letter and a digit.

### 7. Add your Gemini key

Sign in → **Settings → API & Models** → paste your API key. It is encrypted with
`ENCRYPTION_KEY` before it touches the database and is never sent back to the browser.

Until a key is saved, generation returns placeholder gradients rather than real
images. They are flagged as `placeholder` in the API and labelled in the
interface, so you can tell them apart at a glance.

### Which model to pick

| Model | Sizes | Use it for |
|---|---|---|
| Nano Banana Pro | 1K · 2K · 4K | final client work; best prompt adherence |
| **Nano Banana 2.1** | 1K · 2K · 4K | **the default** — the everyday workhorse |
| Nano Banana 2 | 0.5K – 4K | previous generation, still fast and capable |
| Nano Banana 2 Lite | — | drafts and quick iteration |
| Nano Banana | — | legacy; kept so older images stay reproducible |

Google retires model versions from time to time. The mapping from these names to
Gemini model ids lives in one place —
`apps/api/src/generation/nano-banana.service.ts` — so a new release is a
one-line change there plus an additive enum value in the Prisma schema.

---

## Optional: demo data

To explore the interface with projects and a team already in place:

```bash
npm run db:seed -w @banana/api
```

This prints a generated owner password and an MCP token **once** — copy them. It also
marks the instance as installed, so it skips the setup wizard. It refuses to run with
`NODE_ENV=production` unless you set `SEED_ALLOW_PRODUCTION=1`.

---

## Connect an MCP client

Banana Studio exposes an MCP server at `/api/mcp` with 36 tools covering projects,
brand identity, image generation, the node canvas, tasks, campaigns, scheduled
posts and email templates.

1. In the app, open **MCP** in the sidebar and create a connector token. Only
   the token's hash is stored, so **copy it when it is shown** — it cannot be
   displayed again. If you lose it, regenerate (which invalidates the old one).
2. Point your client at the endpoint with that token as a bearer credential. For
   Claude Code:

```bash
claude mcp add --transport http banana-studio http://localhost:4000/api/mcp \
  --header "Authorization: Bearer <your-token>"
```

Tokens can be revoked from the same page at any time.

---

## Deploy to a server

`deploy/` has two starting points:

- **`ecosystem.config.cjs`** — a PM2 process for the API. Adjust `cwd` to wherever you
  put the code.
- **`nginx.conf.example`** — one domain in front of both apps: `/api/` and `/uploads/`
  to the API, everything else to the built frontend. Replace `studio.example.com`, then
  add TLS with `certbot --nginx`.

Build, then run:

```bash
npm run build -w @banana/api
npm run build -w @banana/web
npm run prisma:deploy -w @banana/api
pm2 start deploy/ecosystem.config.cjs
pm2 serve apps/web/dist 5173 --name banana-web --spa
```

On the server, set `NODE_ENV=production`, point `WEB_ORIGIN` and `PUBLIC_URL` at your
domain, and set `VITE_API_URL=/api/v1` before building the frontend.

**Before you expose it:** the setup wizard is open to anyone until the first account
exists. Complete step 6 immediately after the first deploy, or keep the site private
until you have.

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19 · Vite 8 · TypeScript 5.7 · Tailwind CSS v4 (OKLCH) |
| State/data | Zustand · TanStack Query · React Router 7 |
| i18n | react-i18next (ar/en, full RTL/LTR) |
| UI | Radix primitives · cmdk · motion · lucide-react · sonner |
| Canvas | React Flow v12 (`@xyflow/react`) |
| Backend | NestJS 11 · Prisma · MySQL 8.4+ · Argon2 · JWT |
| Agents | MCP server over HTTP (`@modelcontextprotocol/sdk`) |

```
banana-studio/
├─ apps/
│  ├─ web/            # React 19 + Vite frontend
│  │  └─ src/{components,features,store,i18n,lib,styles}
│  └─ api/            # NestJS + Prisma + MySQL, including the MCP server
│     └─ src/{auth,projects,identity,generation,canvas,tasks,plan,mcp,installer}
└─ deploy/            # PM2 + nginx starting points
```

---

## What it does

- **Projects** — one per client, each with its own brand identity: palette, logo,
  and definition documents (briefs, brand guides, PDFs) used as generation context.
- **Studio** — pick a use case and the exact `w × h` is set for you: Social
  (Instagram / Facebook / X / LinkedIn / YouTube / TikTok / Pinterest / Snapchat, with
  feed / story / cover / carousel presets), Web (hero, OG, banner, favicon…),
  Backgrounds, or Print (A4, poster, business card). The choice persists per project.
- **Node canvas** — a node-based generation workspace per project, with multiple named
  canvases. Node types: Prompt, Generate, Image, AI Edit, Note, plus identity nodes that
  snapshot a project's palette and brand and stay portable across projects. Model is
  assignable per canvas *and* per node. Ships 5 templates, run-per-node and run-all with
  downstream chaining.
- **Gallery and sharing** — curate results and hand a client a share link.
- **Collaboration** — per project: a tasks board with subtasks and comments, a notes
  feed, and a members manager with roles.
- **Bilingual** — Arabic and English throughout, with real RTL rather than a mirrored
  layout. Theme and language persist.

---

## Security notes

- `.env` files are gitignored. Never commit one.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must each be at least 32
  characters and must differ from each other. The server refuses to start on
  the placeholder values from `.env.example`.
- **Behind a reverse proxy, set `TRUST_PROXY`** to the number of proxy hops
  (`1` for a single nginx or Caddy in front). Without it every client appears
  to come from the proxy's IP and the rate limits share one bucket.
- Passwords are Argon2id. The owner password must be 12+ characters with a
  letter and a digit; the same floor applies to `POST /auth/change-password`.
- Adding a member generates a one-time password that is shown **once**. The
  account is flagged until that password is changed.
- Changing a password revokes every session the user holds. Replaying a rotated
  refresh token revokes the whole family, on the assumption that it was stolen.
- Uploaded images are checked by magic bytes and restricted to
  png/jpg/jpeg/webp/gif, because `/uploads` is served publicly.
- `ENCRYPTION_KEY` decrypts the provider keys stored in your database. Treat it like
  the keys themselves, and keep a copy somewhere safe — losing it makes the stored keys
  unreadable.
- The setup endpoints (`/api/install*`) close permanently once an account exists.
- MCP tokens grant full API access to the instance. Revoke any token you have pasted
  somewhere you do not control.

---

## Contributing

See [`CONTRIBUTING.md`](./CONTRIBUTING.md). Bug reports and pull requests are welcome.

## License

[MIT](./LICENSE)
