# MoneyEstate design rules

Rules the owner has corrected us into. Each has the reason and the words that created it.
Read this before building or changing any UI.

## Surfaces

- **The home hero is a full-bleed photograph with a transparent nav, a white serif headline with one italic accent word, and a white search bar over the photo. Never put a listing card or listing photo inside the hero.**
  Why: the owner supplied two reference screenshots of this layout; the earlier text-and-ledger hero and the DLF Almeda card were rejected. *Inferred:* a single listing image in the hero looked dull and is not what a hero is for.
  <!-- 2026-12-11: "remove this image from herosection, and redesign the hero section" / "this is the reference, inspiration, make it like this, premium" -->
- **Use the supplied MoneyEstate logo. `public/logo.png` is the cropped M emblem (navbar and favicon, on its pale-green tile); `public/logo-full.png` is the full lockup with wordmark. Never redraw it or substitute a text mark.**
  Why: the owner supplied a specific logo; the wordmark is unreadable at navbar size, so the emblem is cropped from it.
  <!-- 2026-12-11: "use this logo." -->
- **Any `fixed` or `absolute` panel opened from the header (mobile menu, popovers) must be rendered outside `<header>`.**
  Why: the header has a `backdrop-filter`, which makes it the containing block for fixed descendants and collapses them to the bar's height. This broke the mobile menu.
  <!-- 2026-12-11: "fix the hamburger menu in small screens" -->

## Color

- **One accent colour (emerald, `--accent`). No user-selectable colour themes. Light and dark mode are the only switch.**
  Why: *inferred:* a theme picker made the brand feel inconsistent and less premium.
  <!-- 2026-12-11: "also remove the multi color theme option" -->
- **In light mode the page background is pure white (`--surface: 255 255 255`). No grey or tinted page backgrounds. Use `bg-surface`, never `bg-white`, so dark mode flips correctly.**
  Why: owner's request for a complete white background; tokens keep dark mode working.
  <!-- 2026-12-11: "use a complete white background" -->
- **Colours come from the tokens (`ink`, `muted`, `line`, `subtle`, `accent`, `accent-hover`, `soft`, `softline`, `surface`). No raw hex colour classes such as `text-[#0F172A]`.**
  Why: tokens are what let light and dark mode swap; hardcoded hex stays light in dark mode.
  <!-- 2026-12-11: tokenised 22 files while adding dark mode -->

## Typography

- **Headings and display text use Instrument Serif (`font-display`, `.t-hero`, `.t-section`, `.t-em` for the italic accent). Body and UI use Hanken Grotesk. Never use Inter or system sans for display text.**
  Why: *inferred:* Inter everywhere looked generic and not premium; the owner asked for better typography.
  <!-- 2026-12-11: "use better typography" -->

## Motion

- **Switching light and dark mode must animate: a circular reveal from the toggle where the View Transitions API exists, a colour fade otherwise. Never swap instantly. Under reduced motion, apply the change without animation.**
  Why: the owner wants the modes to transition into each other.
  <!-- 2026-12-11: "modes should transition into eachother." -->

## Copy

- **Section headings are one word or a very short phrase with at most one short supporting line. No eyebrow labels, section numbers, stat-row templates, icon-card grids or gradient text.**
  Why: the site must look premium and not AI-made; fewer words, only what is needed.
  <!-- 2026-12-11: "use less words, only what is needed, so that it can have a very premium look, It should not look AI made." -->
