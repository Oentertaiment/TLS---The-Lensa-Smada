# THE LENSA SMADA (TLS) — Brand & Design System Guidelines

**Tagline:** Stories • Facts • Perspectives  
**Descriptor:** Official Student Journalism Media — SMA Negeri 2 Baubau  
**Single Source of Truth Tokens:** [`src/styles/design-tokens.css`](../src/styles/design-tokens.css)

## 1. Visual Identity & Color Palette

| Role | Token | Hex | Usage & Contrast |
| --- | --- | --- | --- |
| Obsidian Black | `--primitive-obsidian-950` | `#0A0A0C` | Primary ink (light), main canvas (dark), header & footer chrome |
| Dark Surface | `--primitive-obsidian-900` | `#141418` | Elevated cards, ticker bar, dark-mode surfaces |
| Crisp White | `--primitive-neutral-0` | `#FFFFFF` | Light canvas, card backgrounds, primary ink on dark |
| Subtle Surface | `--primitive-neutral-50` | `#F4F4F6` | Secondary panels, image placeholders, subtle badges |
| Electric Purple | `--primitive-purple-600` | `#5D2BFF` | Primary brand accent (light), Featured card, Berita badge (**5.8:1** w/ `#FFFFFF`) |
| Editorial Lime | `--primitive-lime-300` | `#EEFF73` | High-contrast highlight, dark-mode focus/accent, Prestasi badge (**17.3:1** w/ `#0A0A0C`) |
| Deep Cyan | `--primitive-cyan-700` | `#0369A1` | Kegiatan Sekolah badge (**5.93:1** w/ `#FFFFFF`, WCAG AA compliant) |
| Muted Text (Light) | `--primitive-neutral-600` | `#5C5C66` | Secondary body & metadata on light (**6.4:1** w/ `#FFFFFF`) |
| Muted Text (Dark) | `--primitive-neutral-400` | `#A1A1AA` | Secondary body & metadata on dark (**7.8:1** w/ `#0A0A0C`) |

## 2. Typography Stack

- **Display & UI Sans:** `Plus Jakarta Sans Variable` (`--font-sans`) — tight display tracking (`-0.035em` H1, `-0.025em` H2, `-0.015em` H3), `text-wrap: balance` on headings.
- **Editorial Serif Accent:** `Source Serif 4 Variable` (`--font-serif`) — reserved for pull quotes (`<blockquote>`) and editorial callouts to bridge modern digital journalism with print heritage.
- **Tabular Numerals:** Dates, reader counts, rankings, and archive counters always use `tabular-nums`.

## 3. Logo & Clear Space

- Component: `src/components/brand/TlsLogo.tsx`
- Mark: Three square letter tiles **T / L / S** with an accent underline rule.
  - On dark surfaces: **T** in Editorial Lime (`#EEFF73` / `#0A0A0C`), **L** & **S** in Dark Surface (`#141418` / `#FFFFFF`).
  - On light surfaces: **T** in Electric Purple (`#5D2BFF` / `#FFFFFF`), **L** & **S** in Obsidian (`#0A0A0C` / `#FFFFFF`).
- Never distort aspect ratio, recolor unofficially, or crowd the clear space around the wordmark.

## 4. Accessibility & Motion Standards

- **WCAG 2.2 AA Focus Not Obscured:** `scroll-padding-top: var(--header-sticky-offset)` ensures sticky navigation never hides focused elements.
- **Focus Indicators:** Visible `2px` solid ring (`#5D2BFF` in light, `#EEFF73` in dark) with `2px` offset.
- **Reduced Motion:** All keyframes, parallax, Ken Burns, ticker marquee, and hover lifts degrade gracefully to static layouts under `prefers-reduced-motion: reduce`.
- **Touch Targets:** Minimum `44px` height on coarse pointers / mobile controls.

## 5. Voice & Tone

- **Clear & Verified:** Lead with facts (`5W+1H`), crisp Indonesian editorial language, zero sensationalism.
- **Student-Centered:** Energetic yet credible—reflecting student voices across news, activities, achievements, stories, opinions, and multimedia.
