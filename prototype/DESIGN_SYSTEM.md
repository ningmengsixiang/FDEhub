# FDEhub Design System
**Version:** 1.0  
**Status:** Prototype baseline  
**Visual direction:** Black & Gold Cyberpunk / Material 3 structure

This document is the single visual and interaction standard for every FDEhub page. The homepage is the visual master. Secondary pages must reuse the same shell, tokens, typography, surfaces, interaction states and responsive rules instead of inventing independent styles.

## 1. Brand and visual principles

- **Technical, confident, restrained.** Use near-black surfaces, precise orange-gold accents, thin borders and restrained glow. Do not fill every surface with gradients or neon effects.
- **Product first.** Clear information hierarchy and predictable navigation take priority over decorative effects.
- **One system, multiple page compositions.** Landing, listing, detail, community, workspace and form pages may have different content structures, but share the same design language.
- **Warm daylight / deep night.** Both themes use the same spacing, component geometry and hierarchy. Only tokens, contrast and logo variant change.
- **Material 3 interaction grammar.** Use consistent filled, outlined and icon controls, clear focus states, accessible labels and predictable touch targets.

## 2. Design tokens

### Dark theme (default)

| Token | Value | Use |
|---|---|---|
| `--fde-bg` | `#08090B` | Page canvas |
| `--fde-surface-1` | `#101114` | Secondary surface |
| `--fde-surface-2` | `#17181B` | Cards / panels |
| `--fde-surface-3` | `#202125` | Elevated / hover surface |
| `--fde-line` | `#2B2C30` | Default border |
| `--fde-line-strong` | `#51483F` | Focus / emphasis border |
| `--fde-accent` | `#FF9500` | Primary action / highlight |
| `--fde-accent-soft` | `#FFB86B` | Secondary highlight |
| `--fde-text` | `#F3F3F5` | Primary text |
| `--fde-text-secondary` | `#B7B7BF` | Body copy |
| `--fde-text-muted` | `#85858E` | Metadata |

### Light theme

| Token | Value | Use |
|---|---|---|
| `--fde-bg` | `#F5F1EA` | Page canvas |
| `--fde-surface-1` | `#F0E8DE` | Secondary surface |
| `--fde-surface-2` | `#FFFDF9` | Cards / panels |
| `--fde-surface-3` | `#F2EAE0` | Elevated / hover surface |
| `--fde-line` | `#DDD1C4` | Default border |
| `--fde-line-strong` | `#BFB2A4` | Focus / emphasis border |
| `--fde-accent` | `#B65D00` | Primary action / highlight |
| `--fde-accent-soft` | `#9D4D00` | Secondary highlight |
| `--fde-text` | `#201B16` | Primary text |
| `--fde-text-secondary` | `#655B50` | Body copy |
| `--fde-text-muted` | `#81766B` | Metadata |

Theme state lives on `<html data-theme="dark|light">`. The prototype remembers the selected theme in browser local storage. The footer is intentionally dark in both themes and always uses the night logo variant.

## 3. Typography

- **Latin:** Roboto. **Chinese:** Noto Sans SC. Fallback: system sans-serif.
- **Homepage hero:** 42–60 px, weight 800, line-height 1.08–1.12.
- **Secondary page H1:** 34–58 px responsive, weight 800, line-height 1.12.
- **Section heading:** 22–28 px, weight 700–750.
- **Card heading:** 16–19 px, weight 650–700, line-height 1.4–1.5.
- **Body:** 13–16 px, line-height 1.7–1.9.
- **Eyebrow / category:** 10–11 px, uppercase or short English labels, letter spacing 0.12–0.15em.
- **Metadata:** 10–12 px; never use muted metadata as the only way to communicate a critical state.

## 4. Layout and spacing

- **Desktop content width:** max 1440 px.
- **Desktop page gutter:** 64 px.
- **Tablet gutter:** 36 px.
- **Mobile gutter:** 28 px.
- **Spacing unit:** 8 px. Prefer 8 / 16 / 24 / 32 / 48 / 64 px.
- **Header:** 72 px desktop, 62 px mobile.
- **Page hero:** 300 px minimum desktop, 250 px minimum mobile; use a title, concise lead and optional breadcrumb/actions.
- **Section vertical spacing:** 54 px desktop, 42 px mobile.
- **Grid gap:** 16 px default; use 12–14 px for dense homepage feature cards.
- **Card radius:** 16 px; larger feature panels may use 18 px.
- **Controls:** 10 px radius for fields; pill shape for primary, outlined and icon actions.

## 5. Shared page shell

Every page must use:
1. Shared sticky `.cyber-header` with brand lockup, primary navigation, theme toggle, workspace entry and join CTA.
2. `.page-hero` or homepage `.cyber-hero` with one clear H1 and concise value proposition.
3. Main `.section` blocks, consistent content width and shared cards.
4. Shared `.cyber-footer` with the night logo, core navigation and social/project links.

Do not create a second navigation, logo treatment or unrelated footer for a feature page. Keep the active navigation item visible with the orange underline.

## 6. Components

### Page hero
- Dark: subtle orange radial glow, near-black gradient, thin lower border and low-opacity technical line texture.
- Light: warm ivory gradient with a softer orange glow.
- H1 uses high contrast and generous line-height; paragraph width is capped around 780 px.
- Breadcrumbs are optional and always sit above the eyebrow/title.

### Content card
Use `.content-card` for knowledge, playbooks, cases, resources and feature summaries.
- Default surface uses a restrained two-tone gradient and a 1 px border.
- A short orange top accent is allowed; avoid thick outlines and large glow shadows.
- Hover: lift by no more than 3 px, warm border, subtle shadow.
- Each card should contain category, title, useful description and one clear next action.
- Interactive cards must expose a visible focus state and use a real anchor or button.

### Buttons
- **Filled:** one primary action per visible region where possible.
- **Outlined:** secondary / navigation actions.
- **Icon button:** theme, menu or contextual utility only; provide an accessible label.
- Do not use multiple visually equal primary buttons for unrelated actions.

### Search and filters
- Search uses one full-width text field and one submit action.
- Filter chips are grouped and have one selected state.
- Search and filter should combine; an empty result state must explain how to recover.

### Detail / article
- Article body max width around 900 px.
- Table of contents is sticky on desktop and moves above content on mobile.
- Headings have scroll offset for sticky navigation.
- Code / examples use a dark or theme-aware block with wrapping and accessible contrast.
- Detail pages offer a clear return link and one relevant next action.

### Forms
- Group related fields and label them clearly.
- Mark required fields using native required validation and explain expected input.
- Consent text must be adjacent to its checkbox.
- Success / error status is rendered next to the submit action.
- Never imply that a browser-local prototype submission is a real reservation, account creation or server-side submission.

### Workspace
- Keep profile identity, metrics, saved items, history, published posts and consultation items visually separated.
- Empty states use plain language and a next action.
- Local prototype data must be explicitly described as browser-local.

## 7. Responsive rules

- At 1250 px and below, tighten desktop navigation spacing; at 900 px and below, collapse it into the mobile menu.
- At 900 px and below, convert multi-column article/form layouts to one column; keep contents and side panels readable.
- At 760 px and below, use 1-column content grids except compact metrics (2 columns).
- At 480 px and below, reduce card padding and typography but preserve minimum touch target size.
- Never cause horizontal scrolling in the 320 px viewport range.

## 8. Interaction and data rules

- Shared JavaScript: `assets/site.js`. Shared styles: `assets/site.css`.
- Theme, responsive navigation, filters, search, bookmarks, recent history, member profile, community publishing, consultation list, case detail and resource detail reuse the shared local prototype layer.
- All browser-local data uses a `fdehub_demo_*` namespace in localStorage.
- Do not store passwords, authentication tokens, secrets or sensitive personal data in the prototype.
- Production services must replace local storage with authenticated APIs, authorization checks, server validation, audit trails and content moderation.
- Keep case content clearly marked as simulated / reference content until verified projects are approved for publication.

## 9. Page creation checklist

Before adding a page:
- Reuse the common header and footer from an existing page.
- Use the correct active nav state.
- Use one `.page-hero`, one H1 and the standard content width.
- Build sections with `.section`, `.grid` and `.content-card`.
- Reuse existing form, detail, filter and workspace components.
- Add real links and functional controls; no decorative buttons without behavior.
- Add dark and light theme behavior for every custom component.
- Test desktop, tablet and mobile; verify keyboard focus and labels.
- Run the local-link, duplicate-ID and JavaScript syntax checks.
- Update `README.md` and this standard when introducing new components.

## 10. Implementation files

- `assets/site.css` — design tokens and shared visual components.
- `assets/site.js` — shared local prototype interactions.
- `templates/page-template.html` — starting scaffold for new secondary pages.
- `README.md` — page inventory, preview instructions and prototype boundaries.
