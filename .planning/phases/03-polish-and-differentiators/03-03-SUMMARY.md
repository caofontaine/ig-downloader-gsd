---
phase: 03-polish-and-differentiators
plan: 03
subsystem: ui
tags: [uat, verification, dark-mode, file-naming, zip-download, timestamp, hydration]

# Dependency graph
requires:
  - phase: 03-01-polish-and-differentiators
    provides: CSS variable theme system, gradient stripe, dark mode toggle, ThemeToggle component
  - phase: 03-02-polish-and-differentiators
    provides: username_YYYYMMDD file naming, DownloadAllButton, JSZip ZIP downloads, download-utils.ts
provides:
  - Human-verified Phase 3 feature set (gradient branding, dark mode, file naming, ZIP download)
  - Timestamp derivation from shortcode for posts where GraphQL omits taken_at
  - ISO date format in filenames (YYYYMMDD via Date.toISOString slicing)
  - Millisecond-precision media ID handling for timestamp derivation
  - Hydration warning suppression for data-theme attribute on html element
affects: [04-launch-and-deployment]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Timestamp derivation: extract epoch from Instagram media ID (first 32 bits = seconds since epoch, divide by 1000 if millisecond-precision ID)
    - ISO date slicing: new Date(ms).toISOString().slice(0, 10).replace(/-/g, '') for YYYYMMDD
    - Hydration suppression: suppressHydrationWarning on <html> element avoids false-positive React warning for data-theme set by inline script

key-files:
  created: []
  modified:
    - src/lib/download-utils.ts
    - src/app/layout.tsx

key-decisions:
  - "Timestamp derived from shortcode/media ID bit manipulation when GraphQL taken_at is absent — no API call needed, Instagram media IDs embed creation epoch"
  - "Millisecond-precision check: if derived timestamp > year 2100 in seconds, divide by 1000 — handles both 32-bit second-epoch and newer millisecond-precision IDs"
  - "suppressHydrationWarning on <html> element: data-theme set by inline script before React hydrates causes React mismatch warning; suppression is the correct Next.js pattern"
  - "ISO date format (YYYYMMDD) via toISOString().slice(0,10) is unambiguous, locale-independent, and sorts chronologically"

patterns-established:
  - "Instagram ID timestamp derivation: parseInt(id, 10) >> 0 then check magnitude, divide by 1000 if millisecond-precision"
  - "Hydration warning suppression: suppressHydrationWarning on elements modified by pre-hydration inline scripts"

requirements-completed: [DSGN-01, DSGN-02, DWNL-04, DWNL-05, DWNL-06]

# Metrics
duration: 24h (includes human UAT gap; code fixes ~15min)
completed: 2026-02-26
---

# Phase 3 Plan 03: UAT Verification Summary

**All Phase 3 features verified by human: gradient stripe, dark mode persistence, username_YYYYMMDD file naming, and carousel ZIP download — plus 3 bugs found and fixed during UAT**

## Performance

- **Duration:** ~15 min code execution + human UAT review
- **Started:** 2026-02-26
- **Completed:** 2026-02-26
- **Tasks:** 1 (checkpoint: human-verify)
- **Files modified:** 2 (during bug fixes)

## Accomplishments
- All Phase 3 features verified end-to-end by human: gradient branding, dark mode toggle/persistence, username_YYYYMMDD file naming, carousel ZIP download
- 3 bugs found and fixed during UAT before final approval:
  1. Timestamp derivation from shortcode — files named correctly even when taken_at is absent
  2. Millisecond-precision Instagram media ID handling — correct epoch extraction for newer post IDs
  3. React hydration warning suppressed — clean console in production

## Task Commits

This plan had a single checkpoint task; all code work was UAT-driven bug fixes:

**Bug fix 1: Derive post timestamp from shortcode, use ISO date format for filenames** - `f9b1fcc` (fix)
**Bug fix 2: Handle millisecond-precision Instagram media IDs for timestamp derivation** - `e0f0ab9` (fix)
**Bug fix 3: Suppress hydration warning for theme attribute on html element** - `2635eba` (fix)

**Plan metadata:** (docs commit — next)

## Files Created/Modified
- `src/lib/download-utils.ts` - Updated: timestamp derivation from shortcode bit manipulation, millisecond-precision ID detection
- `src/app/layout.tsx` - Updated: suppressHydrationWarning on `<html>` element

## Decisions Made
- **Timestamp from shortcode:** Instagram media IDs encode creation time in their first 32 bits (seconds since epoch). When `taken_at` is absent from GraphQL response, extract timestamp from the shortcode/media ID — no extra API call needed.
- **Millisecond-precision check:** Newer Instagram media IDs use millisecond-precision timestamps. If derived value exceeds ~year 2100 as seconds, divide by 1000. Handles both legacy and current ID formats.
- **suppressHydrationWarning on `<html>`:** The flash-prevention inline script in `<head>` sets `data-theme` before React hydrates. React reports a mismatch warning since it sees an attribute it didn't set. The `suppressHydrationWarning` prop is the correct Next.js/React pattern for this case — it suppresses without hiding real issues.
- **ISO date format:** `toISOString().slice(0, 10).replace(/-/g, '')` produces YYYYMMDD — unambiguous, locale-independent, and chronologically sortable.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Timestamp absent — files named with shortcode fallback instead of YYYYMMDD**
- **Found during:** Task 1 (human verification — download photo test)
- **Issue:** GraphQL response omits `taken_at` for many posts. download-utils.ts fallback produced `username_shortcode.ext` instead of `username_YYYYMMDD.ext`
- **Fix:** Added timestamp derivation in `download-utils.ts` using Instagram media ID bit manipulation (first 32 bits = seconds since epoch)
- **Files modified:** src/lib/download-utils.ts
- **Verification:** Downloaded files show correct date-based names; build passes
- **Committed in:** f9b1fcc

**2. [Rule 1 - Bug] Millisecond-precision media IDs produced year-4000+ derived timestamps**
- **Found during:** Task 1 (follow-up after fix 1 — newer post tested)
- **Issue:** Some Instagram media IDs use millisecond-precision encoding. Treating them as seconds-since-epoch produced timestamps far in the future (year 4000+)
- **Fix:** Added magnitude check: if derived epoch > 4102444800 (year 2100), divide by 1000 to convert ms→s
- **Files modified:** src/lib/download-utils.ts
- **Verification:** Filenames correct for both older and newer post formats; build passes
- **Committed in:** e0f0ab9

**3. [Rule 1 - Bug] React hydration warning in browser console for data-theme on `<html>`**
- **Found during:** Task 1 (browser console check during dark mode verification)
- **Issue:** Flash-prevention inline script sets `data-theme` on `<html>` before React hydrates. React sees a server-rendered `<html>` with no `data-theme` and a client-hydrated one with it — logs a hydration mismatch warning
- **Fix:** Added `suppressHydrationWarning` to `<html>` element in layout.tsx
- **Files modified:** src/app/layout.tsx
- **Verification:** Console warning gone; dark mode still works correctly; build passes
- **Committed in:** 2635eba

---

**Total deviations:** 3 auto-fixed (3 bugs — all correctness issues discovered during UAT)
**Impact on plan:** All fixes necessary for correct behavior. Fixes 1 and 2 together ensure filenames always follow the YYYYMMDD convention as specified. Fix 3 removes console noise that would concern users in production.

## Issues Encountered
- Instagram GraphQL `taken_at` field is frequently absent — more common than expected. The shortcode-based timestamp derivation is now the primary path, with taken_at as the preferred override when present.

## User Setup Required
None — no external service configuration required.

## Next Phase Readiness
- All Phase 3 requirements verified: DSGN-01, DSGN-02, DWNL-04, DWNL-05, DWNL-06
- File naming is robust: works for all post types, with or without GraphQL taken_at
- Dark mode is clean: no hydration warnings, no flash of wrong theme
- Ready for Phase 4: Launch and Deployment

---
*Phase: 03-polish-and-differentiators*
*Completed: 2026-02-26*
