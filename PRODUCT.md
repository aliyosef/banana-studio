# Product

## Register

product

## Users

The owner-operator (and a small trusted team) of a creative/branding practice who
generates visuals for multiple clients. Their context: sitting down for a focused
work session — sometimes a quick one-off image, sometimes a long batch session
across several client projects. They are bilingual (Arabic / English) and switch
between RTL and LTR fluidly. They are technically capable (they connect tools to
Claude Code via MCP) but want the interface itself to get out of the way.

The job to be done: **organize image-generation work by client/project, feed the
model a project's visual identity + a prompt, generate and curate images, and
hand finished images to clients** — all without fighting the tool.

## Product Purpose

A private control panel for generating client images through the Nano Banana Pro
API (and the Nano Banana 2 / Nano Banana models). Each **project** holds a client
(name + details), an uploaded **visual identity** / reference material, and a body
of generated work. From a project the user writes prompts and generates images,
choosing a **cost/throughput tier** (Batch / Flex / Standard) and a **model**.
Finished images can be **shared** with the client. The API key and generation
defaults live in **Settings** and are editable from anywhere. The whole thing is
self-hosted: a first-run **installer** captures the MySQL host / database / user /
password and provisions the schema. An **MCP connector** exposes the panel's
projects and generation to Claude Code and other MCP clients.

Success looks like: the user opens the panel, lands in the right project, and is
generating on-brand images within seconds — calm, fast, never confused about
which client they're working for or what a control will cost.

## Brand Personality

Calm creative studio. Three words: **focused, refined, effortless.** The voice is
quiet and precise — short labels, no marketing tone, no exclamation. The interface
behaves like a well-run darkroom: neutral walls so the work (the images) is the
only saturated thing in the room, a single living-green signal color for actions
and "now generating," and warmth reserved for moments that deserve it. Motion is
purposeful and short (150–250ms); nothing choreographs for its own sake.

## Anti-references

- **Midjourney-clone darkness for its own sake** — we are dark *and* light; the
  theme serves the work, it isn't an aesthetic costume.
- **SaaS-cream + dusty-brown "AI default"** — no warm-beige body, no parchment.
- **AI-purple-on-white** dashboards — the generic 2024 generative-tool look.
- **Banana-yellow everything** — the name is playful; the tool is not. Yellow/amber
  is a rare accent, never the surface.
- **Card-grid soup** — identical icon+heading+text cards repeated down the page.
- **Glassmorphism, gradient text, side-stripe accent borders** — banned outright.
- **Over-chromed generative-tool UI** — neon glows, busy gradients, control panels
  that look like a synthesizer. Restraint is the brand.

## Design Principles

1. **The image is the only loud thing.** Every surface, neutral and recessive, so
   generated work is the saturated focal point. Chrome never competes with content.
2. **Project is the unit of trust.** The user must always know which client they
   are working for. Context (client, identity, model, cost tier) is ambient and
   never ambiguous — wrong-client generation is the cardinal sin.
3. **Cost is legible at the moment of action.** Batch / Flex / Standard and the
   chosen model are visible exactly where you press "Generate," never buried.
4. **Settings follow you.** Key controls (theme, language, model/tier defaults,
   API key) are reachable and editable from wherever you are, not only a settings
   page.
5. **Bilingual is native, not bolted on.** Arabic/English and RTL/LTR are
   first-class: mirrored layout, localized numerals where appropriate, no clipped
   or overflowing strings in either language.

## Accessibility & Inclusion

- WCAG 2.2 AA minimum: body text ≥4.5:1, large/UI text ≥3:1, focus-visible on
  every interactive element, full keyboard operation (incl. command palette).
- Full **RTL/LTR** parity — logical properties throughout, mirrored iconography
  where directional.
- **prefers-reduced-motion**: every animation has a crossfade/instant fallback.
- Color is never the sole carrier of state (status uses icon + text + color).
- Dark and light themes both meet contrast targets independently.
