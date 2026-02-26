---
phase: 02-core-ui-and-download-flow
plan: 02
subsystem: ui
tags: [react, nextjs, tailwind, typescript, media, carousel, download]

# Dependency graph
requires:
  - phase: 02-01
    provides: useInstagramPost hook, page layout, FetchState machine, InstagramPost/MediaItem types
  - phase: 01-02
    provides: /api/download streaming proxy endpoint, Content-Disposition attachment header
provides:
  - PhotoPreview: full-width image with dimensions label and Download Photo button
  - VideoPreview: thumbnail+play overlay, click-to-play inline video, Download Video button
  - Carousel: one-item-at-a-time slider with arrows, dot indicators, per-item download buttons
  - DownloadButton: hidden anchor technique triggering /api/download proxy for file save
  - MediaPreview: router component delegating to Photo/Video/Carousel based on post.type
  - Full end-to-end user flow: paste URL → preview → download file
affects: [02-03-polish]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Hidden anchor technique for triggering streaming downloads without popup blockers
    - Two-state thumbnail/playing pattern for video components (no library needed)
    - Carousel state as currentIndex + playingIndex — resets playback on navigation
    - Arrow buttons as absolutely-positioned overlays on relative media container

key-files:
  created:
    - src/components/DownloadButton.tsx
    - src/components/PhotoPreview.tsx
    - src/components/VideoPreview.tsx
    - src/components/MediaPreview.tsx
    - src/components/Carousel.tsx
  modified:
    - src/app/page.tsx
    - src/app/layout.tsx
    - src/components/UrlInput.tsx
    - src/components/MediaPreview.tsx

key-decisions:
  - "Hidden anchor download technique (create <a>, click, remove) avoids popup blocker vs window.open"
  - "Two-state (thumbnail/playing) video approach requires no video library — useState is sufficient"
  - "Carousel tracks currentIndex + playingIndex separately — navigating away stops video playback"
  - "Explicit Viewport export in layout.tsx over inline <meta> tag — Next.js App Router best practice"

patterns-established:
  - "Download trigger: construct /api/download URL with encodeURIComponent(url), shortcode, ext; fire via hidden <a>"
  - "Video preview: <img> thumbnail with absolute-positioned play button; swap to <video autoPlay> on click"
  - "Carousel per-item filename: shortcode-{N} (e.g. ABC123-1, ABC123-2) for multi-file downloads"

requirements-completed: [PREV-01, PREV-02, PREV-03, DWNL-01, DWNL-02, DWNL-03, DSGN-04]

# Metrics
duration: 2min
completed: 2026-02-26
---

# Phase 2 Plan 02: Media Preview Components and Download Buttons Summary

**Photo/video/carousel preview components with per-item download buttons and mobile-responsive layout completing the full paste-to-download user flow**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-26T18:33:02Z
- **Completed:** 2026-02-26T18:35:18Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Built DownloadButton using hidden anchor technique to trigger /api/download proxy without popup blocker issues
- Built PhotoPreview with full-width `<img>`, dimensions label, and Download Photo button
- Built VideoPreview with two states: thumbnail+play overlay → inline `<video autoPlay>` on click
- Built Carousel with currentIndex state, left/right chevron arrows, dot indicators, and per-item download buttons
- Built MediaPreview as router component delegating to Photo/Video/Carousel by post.type
- Wired page.tsx to render MediaPreview when extraction succeeds (removed Plan 01 debug placeholder)
- Mobile responsiveness: UrlInput buttons at 44px+ height, page has sm:px-0 padding, explicit Viewport export
- Full end-to-end flow now works: paste URL → extract → preview → click download → browser saves file

## Task Commits

Each task was committed atomically:

1. **Task 1: Photo and video preview components with download buttons** - `12693f4` (feat)
2. **Task 2: Carousel component and mobile responsiveness** - `b86dd2b` (feat)

**Plan metadata:** (docs commit — see final commit)

## Files Created/Modified
- `src/components/DownloadButton.tsx` - Hidden anchor download trigger with arrow-down SVG icon
- `src/components/PhotoPreview.tsx` - Image card with dimensions badge and Download Photo button
- `src/components/VideoPreview.tsx` - Thumbnail/playing state machine with play circle overlay
- `src/components/MediaPreview.tsx` - Router delegating to Photo/Video/Carousel by post.type, shows @username
- `src/components/Carousel.tsx` - Slider with arrows, dot indicators, type badge, per-item download
- `src/app/page.tsx` - Replace debug placeholder with MediaPreview; add sm:px-0 for mobile
- `src/app/layout.tsx` - Add explicit Viewport export (device-width, initialScale=1)
- `src/components/UrlInput.tsx` - Increase padding to py-3/min-h-[44px] for tappable mobile target

## Decisions Made
- Used hidden anchor technique (`document.createElement('a')`) rather than `window.open` — `window.open` is blocked by popup blockers in some browsers when not called directly from a trusted user event
- DownloadButton encodes `shortcode-{N}` per carousel item (e.g. `shortcode-1`, `shortcode-2`) so each downloaded file has a unique name
- Viewport export in layout.tsx uses Next.js `Viewport` type (not inline `<meta>` tag) — aligns with App Router conventions

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Plan 02 complete: full input → extract → preview → download flow is live
- Plan 03 (polish) can iterate on UI refinements; all preview components are in place
- All 7 requirements for this plan (PREV-01–03, DWNL-01–03, DSGN-04) are satisfied

---
*Phase: 02-core-ui-and-download-flow*
*Completed: 2026-02-26*

## Self-Check: PASSED

Files verified:
- FOUND: src/components/DownloadButton.tsx
- FOUND: src/components/PhotoPreview.tsx
- FOUND: src/components/VideoPreview.tsx
- FOUND: src/components/MediaPreview.tsx
- FOUND: src/components/Carousel.tsx
- FOUND: src/app/page.tsx
- FOUND: src/app/layout.tsx
- FOUND: src/components/UrlInput.tsx

Commits verified:
- FOUND: 12693f4 (feat(02-02): photo and video preview components with download buttons)
- FOUND: b86dd2b (feat(02-02): carousel component and mobile responsiveness)
