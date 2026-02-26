---
phase: 03-polish-and-differentiators
plan: 01
subsystem: ui
tags: [css-variables, dark-mode, theming, instagram-gradient, tailwindcss]

# Dependency graph
requires:
  - phase: 02-core-ui-and-download-flow
    provides: All components (PhotoPreview, VideoPreview, Carousel, MediaPreview, UrlInput, LoadingSkeleton)
provides:
  - CSS custom property theme system (light/dark) via [data-theme] attribute
  - Soft pastel gradient accent stripe below header
  - Dark mode toggle component (ThemeToggle) with localStorage persistence
  - Flash-prevention inline script in layout.tsx
  - All components adapted to CSS variables for full theme support
affects: [03-02, 03-03]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - data-theme attribute on html element for theme switching (not Tailwind dark: variant)
    - CSS custom properties (--surface, --border, --text-secondary, etc.) consumed via inline styles
    - Flash-prevention: dangerouslySetInnerHTML inline script reads localStorage before React hydrates
    - Inverted button pattern: var(--foreground) bg + var(--background) text for natural contrast inversion

key-files:
  created:
    - src/components/ThemeToggle.tsx
  modified:
    - src/app/globals.css
    - src/app/layout.tsx
    - src/app/page.tsx
    - src/components/UrlInput.tsx
    - src/components/PhotoPreview.tsx
    - src/components/VideoPreview.tsx
    - src/components/Carousel.tsx
    - src/components/MediaPreview.tsx

key-decisions:
  - "data-theme attribute on html element (not Tailwind dark: variant) — works with CSS custom properties without Tailwind config changes"
  - "Inline script in layout.tsx <head> reads localStorage and sets data-theme before React hydrates — prevents flash of wrong theme"
  - "Gradient stripe uses soft pastel colors (#f7a8b8/#c4a0d4/#f5c28a) not saturated Instagram colors — premium/understated per user decision"
  - "App defaults to light mode, no system preference detection — explicit user choice to control their own default"
  - "Inverted button (var(--foreground) bg + var(--background) text) provides natural contrast in both themes without conditional logic"
  - "ErrorMessage keeps text-red-600, LoadingSkeleton keeps skeleton-gradient — both work acceptably in both themes"

patterns-established:
  - "Theme pattern: [data-theme=dark] attribute on html + CSS custom properties consumed via inline style={{ color: 'var(--...)' }}"
  - "Component pattern: Keep structural Tailwind classes, replace only color classes with CSS variable inline styles"
  - "No Tailwind dark: variant — project uses data-theme attribute approach throughout"

requirements-completed: [DSGN-01, DSGN-02]

# Metrics
duration: 2min
completed: 2026-02-26
---

# Phase 3 Plan 01: Gradient Branding and Dark Mode Summary

**Soft pastel Instagram gradient stripe and full dark mode toggle with localStorage persistence — all components adapted to CSS variable theme system**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-26T20:07:31Z
- **Completed:** 2026-02-26T20:09:37Z
- **Tasks:** 2
- **Files modified:** 9 (8 modified + 1 created)

## Accomplishments
- Theme infrastructure: CSS custom properties for light/dark palette, [data-theme] attribute system, flash-prevention inline script, gradient stripe
- ThemeToggle component with sun/moon icon, localStorage persistence, SSR-safe useEffect initialization
- All 5 UI components (UrlInput, PhotoPreview, VideoPreview, Carousel, MediaPreview) fully adapted to CSS variables

## Task Commits

Each task was committed atomically:

1. **Task 1: Theme infrastructure** - `e69679a` (feat)
2. **Task 2: Component dark mode adaptation** - `5bc7d86` (feat)

**Plan metadata:** (docs commit — next)

## Files Created/Modified
- `src/app/globals.css` - CSS custom property palette for light/dark, gradient-stripe utility, removed prefers-color-scheme media query
- `src/app/layout.tsx` - Flash-prevention inline script in head, sets data-theme from localStorage before hydration
- `src/app/page.tsx` - Gradient stripe div below header, ThemeToggle in footer, CSS variable-based colors
- `src/components/ThemeToggle.tsx` - Created: sun/moon icon toggle, localStorage persistence, SSR-safe
- `src/components/UrlInput.tsx` - Input and button colors via CSS variables
- `src/components/PhotoPreview.tsx` - Card, badge, text colors via CSS variables
- `src/components/VideoPreview.tsx` - Card, badge, text colors via CSS variables (video area stays bg-black)
- `src/components/Carousel.tsx` - Card, dots, badge, counter colors via CSS variables
- `src/components/MediaPreview.tsx` - Username text via CSS variable

## Decisions Made
- **data-theme attribute approach (not Tailwind dark: variant):** Works natively with CSS custom properties; no Tailwind config changes needed; more explicit control.
- **Flash prevention via inline script:** `dangerouslySetInnerHTML` script in `<head>` reads localStorage and sets `data-theme` before React hydrates, preventing FOUC.
- **Pastel gradient colors:** `#f7a8b8 / #c4a0d4 / #f5c28a` — softer version of Instagram's palette. Premium, understated, not the bold #e1306c/#833ab4/#f77737 used in loading skeleton.
- **Inverted button pattern:** `backgroundColor: 'var(--foreground)', color: 'var(--background)'` — natural contrast inversion in both themes with zero conditional logic.
- **ErrorMessage unchanged:** `text-red-600` reads fine on both light and dark backgrounds. Out of scope for this plan.
- **LoadingSkeleton unchanged:** `.skeleton-gradient` with bold Instagram colors works as a loading animation on both backgrounds.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None — no external service configuration required.

## Next Phase Readiness
- Theme system fully established — Plan 03-02 (download UX improvements) and 03-03 can build on top of this
- DownloadButton.tsx still uses hardcoded `bg-zinc-900 text-white` — acceptable for now, will be addressed in 03-02
- All builds pass, no TypeScript errors

---
*Phase: 03-polish-and-differentiators*
*Completed: 2026-02-26*
