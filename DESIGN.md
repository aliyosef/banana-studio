# Design

> Visual system for **Banana Studio** — a private, bilingual control panel for
> client image generation. Register: product. Mood: *a photographer's darkroom at
> dusk — deep neutral walls, a single living-green safelight, one warm lamp glow.*
> Color strategy: **Restrained** — neutral recessive surfaces + one green primary +
> one warm amber accent. The generated images are the only saturated thing.

## Color

All color is **OKLCH**. Two themes, each meeting contrast targets independently.
Token names are semantic (no `--cream`, no `--paper`). Theme is toggled on
`:root[data-theme="dark|light"]` and persisted per user.

### Light theme

| Role | OKLCH | Use |
|------|-------|-----|
| `--bg` | `oklch(0.985 0 0)` | App background (near-white neutral, no warm tint, low glare) |
| `--surface` | `oklch(0.972 0.002 155)` | Cards, panels, inputs |
| `--surface-2` | `oklch(0.958 0.003 155)` | Sidebar, toolbars, recessed wells |
| `--elevated` | `oklch(1 0 0)` | Popovers, menus, dialogs (lift above surface) |
| `--border` | `oklch(0.912 0.004 155)` | Hairlines, dividers, input borders |
| `--border-strong` | `oklch(0.86 0.005 155)` | Focused/active borders |
| `--ink` | `oklch(0.24 0.012 155)` | Body text (~8.5:1 on bg) |
| `--ink-strong` | `oklch(0.18 0.014 155)` | Headings |
| `--muted` | `oklch(0.50 0.012 155)` | Secondary text (~4.6:1 on bg) |
| `--faint` | `oklch(0.62 0.010 155)` | Placeholder, disabled label (use ≥4.5:1 contexts carefully) |
| `--primary` | `oklch(0.52 0.132 151)` | Primary button fill, active nav — **white text on it** |
| `--primary-hover` | `oklch(0.47 0.132 151)` | Primary hover |
| `--primary-text` | `oklch(0.46 0.130 151)` | Green as link/active text on light bg (≥4.5:1) |
| `--primary-wash` | `oklch(0.95 0.03 151)` | Tinted backgrounds for selected rows, "generating" wells |
| `--accent` | `oklch(0.70 0.125 66)` | Warm amber — highlights, "ready to share" badge, lamp glow |
| `--accent-text` | `oklch(0.50 0.11 60)` | Amber as readable text/icon on light |

### Dark theme

| Role | OKLCH | Use |
|------|-------|-----|
| `--bg` | `oklch(0.168 0.006 158)` | App background (darkroom wall, whisper of green) |
| `--surface` | `oklch(0.208 0.008 158)` | Cards, panels, inputs |
| `--surface-2` | `oklch(0.188 0.007 158)` | Sidebar, toolbars |
| `--elevated` | `oklch(0.248 0.009 158)` | Popovers, menus, dialogs |
| `--border` | `oklch(0.300 0.010 158)` | Hairlines, dividers |
| `--border-strong` | `oklch(0.380 0.012 158)` | Focused/active borders |
| `--ink` | `oklch(0.950 0.004 155)` | Body text (~14:1 on bg) |
| `--ink-strong` | `oklch(0.985 0.003 155)` | Headings |
| `--muted` | `oklch(0.700 0.010 155)` | Secondary text (~5.4:1 on bg) |
| `--faint` | `oklch(0.560 0.010 155)` | Placeholder, disabled |
| `--primary` | `oklch(0.585 0.140 152)` | Primary button fill — **near-white text on it** |
| `--primary-hover` | `oklch(0.640 0.145 152)` | Primary hover (brighten, not darken, in dark) |
| `--primary-text` | `oklch(0.780 0.130 152)` | Luminous safelight green for links/active/icons on dark |
| `--primary-wash` | `oklch(0.30 0.05 152)` | Selected rows, "generating" wells |
| `--accent` | `oklch(0.800 0.110 68)` | Warm amber highlight / glow |
| `--accent-text` | `oklch(0.820 0.105 68)` | Amber text/icon on dark |

### Semantic state (both themes, theme-adjusted L)

`--success` reuses primary green family. `--warning` `oklch(0.72 0.14 75)`.
`--danger` `oklch(0.58 0.18 27)` (light) / `oklch(0.66 0.17 27)` (dark).
`--info` `oklch(0.62 0.10 230)`. Each ships a `-wash` tint for backgrounds.
State is **never color-only**: pair with icon + text.

### Rules honored

- `--primary` chroma ≤ 0.23 ✓. Primary/accent differ in hue (151 vs 66) **and**
  lightness ✓ (contrast ≫ 1.7). ink-vs-bg ≥ 7:1 both themes ✓.
- White text on green fills and on amber fills where L is mid (Helmholtz-Kohlrausch).
  Dark text only on the pale `--accent` light value where it tests ≥4.5:1.
- No warm-beige bg, no AI-purple, no gradient text, no glass.

## Typography

One family does the whole product (per product register). No display/body pairing.

- **UI / Latin:** `Inter Variable` (system-ui, -apple-system fallback). Tuned for
  dense labels, tabular numerals enabled for cost/usage figures (`font-variant-
  numeric: tabular-nums`).
- **Arabic:** `Tajawal` (weights 400/500/700/800) — modern geometric Arabic, friendly
  and current; leads the RTL stack, falls back to system Arabic. Arabic headings drop the
  negative tracking (it collapses joined letters) and use weight 700.
- **Mono (prompts, MCP config, IDs):** `JetBrains Mono Variable`.

**Fixed rem scale** (not fluid — product UI):

| Token | Size / line-height | Use |
|-------|--------------------|-----|
| `text-xs` | 0.75rem / 1.1 | Meta, badges, table captions |
| `text-sm` | 0.8125rem / 1.45 | Secondary, labels |
| `text-base` | 0.9375rem / 1.55 | Body, inputs (15px) |
| `text-md` | 1.0625rem / 1.4 | Card titles, section leads |
| `text-lg` | 1.375rem / 1.3 | Page titles |
| `text-xl` | 1.75rem / 1.2 | Studio / hero headings |
| `text-2xl` | 2.25rem / 1.15 | Onboarding / installer headings |

Scale ratio ~1.2. Weights: 400 body, 500 labels/buttons, 600 headings. Letter-
spacing -0.011em on headings ≥ `text-lg`. `text-wrap: balance` on h1–h3, `pretty`
on prose. Prose capped 68ch.

## Spacing & Layout

- **4px base grid.** Spacing scale: 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Logical properties everywhere** (`margin-inline`, `padding-inline-start`,
  `inset-inline`) for RTL/LTR parity. Direction set on `<html dir>`.
- App shell: persistent **left sidebar** (collapsible, 264px → 64px rail), top bar
  with project context + global search/command palette + theme/lang switch.
- Content max-width 1200px for forms/settings; galleries go edge-to-edge fluid.
- Responsive is **structural**: sidebar collapses to a rail then a drawer; gallery
  grid `repeat(auto-fill, minmax(220px, 1fr))`; settings tabs → accordion on narrow.
- Radii: `--r-sm 8px`, `--r-md 12px`, `--r-lg 16px`, `--r-xl 22px` (panels/modals),
  `--r-full 999px` (pills, avatars). Inputs and buttons share `--r-md`.
- Elevation via **layered, low-spread shadows** with a **lit-from-above key light**:
  every `--shadow-md/lg` carries an `inset 0 1px 0 var(--highlight)` top sheen (white at
  ~65% in light, ~6% in dark) so raised surfaces read as physically lit, not flat. In dark,
  the surface-step + hairline still does most of the separating.
- **Tactile buttons.** Filled buttons (`primary`, `danger`) use `--btn-raised`: an inset top
  highlight + crisp drop shadow that lifts on hover (`--btn-raised-hover`) and presses in on
  `:active` (translate-y + flatten to `--btn-surface`). Secondary buttons get the lighter
  `--btn-surface` raise. This is the Stripe/Linear-class tactile control — never gradients,
  never glass.

## Components

Every interactive component ships **default, hover, focus-visible, active,
disabled, loading**. Consistent vocabulary across all screens.

- **Buttons:** `primary` (green fill), `secondary` (surface + border), `ghost`
  (text only), `danger`. Sizes sm/md/lg. Spinner replaces leading icon when loading.
- **Inputs / selects / textarea:** `--surface` fill, `--border`, focus ring =
  2px `--primary` outline at 35% + border-strong. Labels above, hint/error below.
- **Segmented control:** for **Batch / Flex / Standard** tier and model picker —
  shows per-option cost hint inline.
- **Project context bar:** client avatar + name + model/tier chips, pinned in top
  bar; the anchor of "which client am I in."
- **Cards (used sparingly):** project cards and image tiles only. Never nested.
- **Image tile:** the hero element — image fills, metadata on hover overlay
  (prompt, model, tier, share state). Skeleton shimmer while generating.
- **Command palette** (`Cmd/Ctrl-K`): jump to project, change settings, start a
  generation, switch theme/lang.
- **Empty states teach:** "Create your first project" with the one next action;
  generate-studio empty state shows a sample prompt structure.
- **Skeletons, not spinners**, for content loads; spinner only inside buttons and
  the live generation tile.
- **Toasts** bottom-inline-end; quiet, auto-dismiss, with undo where relevant.

## Motion

- 150–250ms, `ease-out` (quart/expo) for enter, shorter for exit. Tokens:
  `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`; durations `--d-fast 140ms`,
  `--d 200ms`, `--d-slow 320ms` (only for the generation reveal).
- Motion conveys **state**: panel open, tier change, generation start→reveal
  (image crossfades up from skeleton), toast in/out. No page-load choreography.
- Generation tile is the one place warmth appears in motion: a soft amber pulse on
  the "generating" well, resolving to the image.
- **prefers-reduced-motion: reduce** → all transitions become ≤1 crossfade or
  instant; the amber pulse becomes a static label.

## Theming & i18n implementation notes

- Tokens defined as CSS custom properties under `:root[data-theme="light"]` /
  `[data-theme="dark"]`; Tailwind v4 `@theme` maps them so utilities stay on-brand.
- Theme + language switch are global (top bar **and** command palette **and**
  settings) — "settings follow you."
- All strings via `react-i18next` (`ar`, `en`); `dir` derives from active locale;
  numerals localized where natural (Arabic-Indic optional, tabular for costs).
