---
phase: 02-core-ui-and-download-flow
plan: 01
subsystem: ui
tags: [react, nextjs, tailwind, typescript, hooks]

# Dependency graph
requires:
  - phase: 01-extraction-foundation
    provides: InstagramPost types, parseInstagramShortcode, /api/extract endpoint, error codes
provides:
  - URL input form with Enter key + Fetch button submit
  - useInstagramPost hook (idle/loading/success/error state machine)
  - Client-side URL validation before API call
  - Instagram gradient pulsing skeleton loading state
  - Inline red error messages with warning icon
  - Centered single-column page layout shifting to top when results appear
affects: [02-02-media-preview, 02-03-download]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - State machine pattern via discriminated union (idle/loading/success/error) in useInstagramPost hook
    - Client-side validation before API call using existing parseInstagramShortcode
    - CSS keyframe animation for Instagram gradient pulse via .skeleton-gradient utility class

key-files:
  created:
    - src/hooks/useInstagramPost.ts
    - src/components/UrlInput.tsx
    - src/components/LoadingSkeleton.tsx
    - src/components/ErrorMessage.tsx
  modified:
    - src/app/page.tsx
    - src/app/layout.tsx
    - src/app/globals.css

key-decisions:
  - "FetchState as discriminated union (idle/loading/success/error) ensures at-most-one state is active at any time"
  - "Client-side validation rejects non-Instagram URLs immediately with no API call — parseInstagramShortcode returns null"
  - "HTTP error mapping: 429->rate limit, 403->private, 404->not found, 400->invalid URL, other->generic"

patterns-established:
  - "State machine in hooks: discriminated union FetchState; derive post/error/loading from state.status"
  - "UrlInput is a pure controlled component — all fetch logic lives in useInstagramPost hook, not the component"
  - "CSS animation via globals.css @keyframes + utility class (.skeleton-gradient), not inline styles"

requirements-completed: [INPT-01, INPT-02, INPT-03, INPT-04, ERRH-01, ERRH-02, ERRH-03, ERRH-04, DSGN-03]

# Metrics
duration: 2min
completed: 2026-02-26
---

# Phase 2 Plan 01: Core Input, Fetch Hook, Loading Skeleton, and Error Display Summary

**URL input form wired to /api/extract with Instagram gradient skeleton loading state, typed inline error messages, and layout that centers on empty state and shifts to top with results**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-02-26T18:28:41Z
- **Completed:** 2026-02-26T18:30:38Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments
- Built useInstagramPost hook with discriminated union state machine managing idle/loading/success/error transitions
- Built UrlInput with controlled input, Enter key handler, disabled state during loading, and submit trimming
- Built LoadingSkeleton with pulsing Instagram gradient (pink/purple/orange) at 4:5 aspect ratio
- Built ErrorMessage with inline SVG warning triangle and red text, ARIA live region
- Wired entire input-to-API data flow: paste URL → validate → fetch → show skeleton → show result/error
- Updated layout.tsx metadata and replaced Next.js boilerplate page with real app layout

## Task Commits

Each task was committed atomically:

1. **Task 1: Page layout, URL input component, and fetch hook** - `6134921` (feat)
2. **Task 2: Loading skeleton and error message components** - `63430ed` (feat)

**Plan metadata:** (docs commit — see final commit)

## Files Created/Modified
- `src/hooks/useInstagramPost.ts` - Custom hook with FetchState discriminated union, fetchPost(), reset()
- `src/components/UrlInput.tsx` - Controlled URL input with Fetch button, Enter key, disabled-during-load
- `src/components/LoadingSkeleton.tsx` - Instagram gradient pulsing card (4:5 aspect ratio) + metadata bar
- `src/components/ErrorMessage.tsx` - Red inline error with SVG warning triangle, ARIA role=alert
- `src/app/page.tsx` - Replaced boilerplate: centered column, header, result area with conditional renders
- `src/app/layout.tsx` - Updated metadata title and description
- `src/app/globals.css` - Added @keyframes gradient-pulse and .skeleton-gradient utility class

## Decisions Made
- Used discriminated union `FetchState` type instead of three separate booleans — prevents impossible states (loading+error simultaneously)
- Derive `post`, `error`, `loading` from `state.status` in return value — consumers don't need to know about the union
- HTTP 400 always maps to "Please enter a valid Instagram post URL." — aligns with context decision on error tone

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Plan 01 complete: full input → API → feedback loop established
- Plan 02 can import `useInstagramPost` and receive `post: InstagramPost` to build media previews
- The post data placeholder div (showing shortcode/type/items count) is the exact replacement target for Plan 02

---
*Phase: 02-core-ui-and-download-flow*
*Completed: 2026-02-26*

## Self-Check: PASSED

Files verified:
- FOUND: src/app/page.tsx
- FOUND: src/app/layout.tsx
- FOUND: src/app/globals.css
- FOUND: src/components/UrlInput.tsx
- FOUND: src/components/LoadingSkeleton.tsx
- FOUND: src/components/ErrorMessage.tsx
- FOUND: src/hooks/useInstagramPost.ts

Commits verified:
- FOUND: 6134921 (feat(02-01): page layout, URL input component, and fetch hook)
- FOUND: 63430ed (feat(02-01): loading skeleton and error message components)
