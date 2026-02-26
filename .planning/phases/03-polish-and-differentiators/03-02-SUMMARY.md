---
phase: 03-polish-and-differentiators
plan: 02
subsystem: ui
tags: [jszip, download, file-naming, carousel, zip, client-side]

# Dependency graph
requires:
  - phase: 03-01-polish-and-differentiators
    provides: CSS variable theme system, all components adapted to dark mode
  - phase: 02-core-ui-and-download-flow
    provides: DownloadButton, Carousel, PhotoPreview, VideoPreview, MediaPreview components
provides:
  - Descriptive download filenames: username_YYYYMMDD.ext for single items
  - Carousel per-item filenames: username_YYYYMMDD_N.ext (1-based index)
  - ZIP download of all carousel items via JSZip (client-side)
  - ZIP named username_YYYYMMDD_shortcode.zip
  - DownloadAllButton component with loading state (spinner + "Creating ZIP...")
  - Shared filename utilities in src/lib/download-utils.ts
affects: [03-03]

# Tech tracking
tech-stack:
  added:
    - jszip ^3.10.1 (production dep, dynamic import for bundle splitting)
  patterns:
    - Dynamic import for heavy client libs: `await import("jszip")` on user action only
    - Shared utility extraction: download-utils.ts with formatDateFromTimestamp, buildFilename, buildZipFilename
    - Prop threading: username + timestamp passed from InstagramPost through MediaPreview -> child components -> DownloadButton
    - Hidden anchor download technique for both single files and ZIP blobs

key-files:
  created:
    - src/lib/download-utils.ts
    - src/components/DownloadAllButton.tsx
  modified:
    - src/components/DownloadButton.tsx
    - src/components/MediaPreview.tsx
    - src/components/PhotoPreview.tsx
    - src/components/VideoPreview.tsx
    - src/components/Carousel.tsx
    - src/app/globals.css
    - package.json
    - package-lock.json

key-decisions:
  - "JSZip loaded via dynamic import (not static) — keeps ~100KB out of initial bundle, only loaded when user clicks Download All"
  - "Filename utilities extracted to src/lib/download-utils.ts — cleanest sharing between DownloadButton and DownloadAllButton"
  - "DownloadAllButton uses outlined style (var(--surface) bg + var(--border) border) to visually contrast with solid DownloadButton"
  - "Timestamp null fallback: username_shortcode.ext / username_shortcode.zip — graceful degradation when GraphQL omits taken_at"
  - "DownloadButton updated from hardcoded bg-zinc-900 to CSS variables (var(--foreground)/var(--background)) — resolves debt from 03-01"

patterns-established:
  - "Dynamic import pattern: heavy client libs loaded only on user action to minimize initial bundle"
  - "Filename convention: username_YYYYMMDD.ext (single), username_YYYYMMDD_N.ext (carousel), username_YYYYMMDD_shortcode.zip (ZIP)"
  - "Utility module pattern: src/lib/*.ts for shared pure functions used by multiple components"

requirements-completed: [DWNL-04, DWNL-05, DWNL-06]

# Metrics
duration: 4min
completed: 2026-02-26
---

# Phase 3 Plan 02: Descriptive File Naming and Carousel ZIP Download Summary

**username_YYYYMMDD filename convention for all downloads plus client-side ZIP of all carousel items via JSZip with dynamic import**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-26T20:12:24Z
- **Completed:** 2026-02-26T20:16:30Z
- **Tasks:** 2
- **Files modified:** 10 (8 modified + 2 created)

## Accomplishments
- Descriptive download filenames: single photos/videos get `username_YYYYMMDD.ext`, carousel items get `username_YYYYMMDD_N.ext`
- ZIP download for carousel posts: DownloadAllButton fetches all items via /api/media, creates ZIP with JSZip, downloads as `username_YYYYMMDD_shortcode.zip`
- JSZip loaded dynamically (not in initial bundle) — only fetched when user clicks Download All
- Shared utility module `src/lib/download-utils.ts` with formatDateFromTimestamp, buildFilename, buildZipFilename
- DownloadButton updated to use CSS variables — resolves dark mode styling debt from Plan 03-01
- Spinner + "Creating ZIP..." loading state during ZIP creation; button disabled while creating

## Task Commits

Each task was committed atomically:

1. **Task 1: File naming convention — prop threading and utility creation** - `45ae966` (feat)
2. **Task 2: JSZip dependency and DownloadAllButton component** - `7984f3b` (feat)

**Plan metadata:** (docs commit — next)

## Files Created/Modified
- `src/lib/download-utils.ts` - Created: formatDateFromTimestamp, buildFilename, buildZipFilename exports
- `src/components/DownloadAllButton.tsx` - Created: client-side ZIP creation with JSZip, loading state, outlined style
- `src/components/DownloadButton.tsx` - Updated: accept username/timestamp/itemIndex props, use buildFilename, CSS variables
- `src/components/MediaPreview.tsx` - Updated: pass username and timestamp down to PhotoPreview, VideoPreview, Carousel
- `src/components/PhotoPreview.tsx` - Updated: accept username/timestamp, forward to DownloadButton
- `src/components/VideoPreview.tsx` - Updated: accept username/timestamp, forward to DownloadButton
- `src/components/Carousel.tsx` - Updated: accept username/timestamp/itemIndex, render DownloadAllButton below per-item button
- `src/app/globals.css` - Added: @keyframes spin for spinner animation in DownloadAllButton
- `package.json` - Added: jszip ^3.10.1 as production dependency
- `package-lock.json` - Updated: jszip lockfile entries

## Decisions Made
- **JSZip dynamic import:** `await import("jszip")` inside the click handler — keeps ~100KB out of the initial page bundle. Only loaded when user actually clicks Download All.
- **Utility file extraction:** Created `src/lib/download-utils.ts` rather than duplicating the 10 lines or importing from a component file. Cleanest architecture per plan spec.
- **DownloadAllButton visual treatment:** Outlined style (`var(--surface)` bg, `var(--border)` border, `var(--foreground)` text) contrasts clearly with solid DownloadButton (`var(--foreground)` bg, `var(--background)` text).
- **DownloadButton CSS variable migration:** Updated from hardcoded `bg-zinc-900 text-white hover:bg-zinc-700` to CSS variables — was deferred from 03-01, resolved naturally here since button was being modified anyway.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] DownloadButton dark mode styling resolved**
- **Found during:** Task 1 (DownloadButton.tsx update)
- **Issue:** Plan 03-01 deferred updating DownloadButton's hardcoded `bg-zinc-900 text-white` to CSS variables. Since Task 1 was already modifying DownloadButton, leaving hardcoded colors would cause poor UX.
- **Fix:** Applied the inverted button pattern (var(--foreground) bg + var(--background) text) established in 03-01 while adding new props.
- **Files modified:** src/components/DownloadButton.tsx
- **Verification:** Build passes, button visually correct in both themes
- **Committed in:** 45ae966 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Fix was explicitly flagged as debt in 03-01 SUMMARY.md. Resolved opportunistically with zero extra scope.

## Issues Encountered
None.

## User Setup Required
None — no external service configuration required.

## Next Phase Readiness
- File naming and ZIP download fully implemented — key differentiators from competitors
- Plan 03-03 can build on top of established patterns
- All builds pass, no TypeScript errors
- DownloadButton now fully theme-aware (all dark mode debt from Phase 2 resolved)

---
*Phase: 03-polish-and-differentiators*
*Completed: 2026-02-26*
