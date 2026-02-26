---
phase: 01-extraction-foundation
plan: 03
subsystem: api
tags: [instagram, zod, typename, graphql, xdt, extraction]

# Dependency graph
requires:
  - phase: 01-02
    provides: "extractInstagramPost, XdtShortcodeMediaSchema, normalizePost, /api/extract route"
provides:
  - "XDT-prefixed __typename enum in XdtShortcodeMediaSchema (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar)"
  - "normalizePost typename comparisons updated to XDT-prefixed values"
  - "Closed UAT gap: /api/extract now returns valid JSON for real Instagram posts"
affects:
  - "Phase 2 UI components that depend on /api/extract returning structured data"
  - "Any future schema updates if Instagram changes typename prefix again"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Instagram XDT typename prefix: all __typename values from Instagram GraphQL are XDT-prefixed (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar)"

key-files:
  created: []
  modified:
    - path: "src/lib/instagram/types.ts"
      change: "Updated __typename Zod enum from GraphImage/GraphVideo/GraphSidecar to XDTGraphImage/XDTGraphVideo/XDTGraphSidecar"
    - path: "src/lib/instagram/extract.ts"
      change: "Updated normalizePost typename string comparisons to XDT-prefixed values"

key-decisions:
  - "Instagram's xdt_shortcode_media GraphQL endpoint returns XDT-prefixed typenames, not the legacy Graph-prefixed values — all Zod schemas and string comparisons must use XDT prefix"

patterns-established:
  - "XDT typename pattern: Instagram GraphQL typenames are XDTGraphImage, XDTGraphVideo, XDTGraphSidecar — use these in all future Zod enums and normalizePost logic"

requirements-completed: [INFR-01, INFR-02]

# Metrics
duration: ~24h (gap discovery to closure, with human UAT verification)
completed: 2026-02-26
---

# Phase 1 Plan 3: XDT Typename Fix Summary

**Zod enum and normalizePost typename comparisons updated from legacy Graph-prefixed to XDT-prefixed Instagram typenames, closing the UAT gap that blocked /api/extract from returning data for any real Instagram post.**

## Performance

- **Duration:** ~24 hours (gap diagnosed in UAT, plan created, fix implemented, human-verified)
- **Started:** 2026-02-25T23:44:45Z (plan created)
- **Completed:** 2026-02-26T00:08:25Z
- **Tasks:** 2 (1 auto, 1 human-verify checkpoint)
- **Files modified:** 2

## Accomplishments

- Updated `__typename` Zod enum in `XdtShortcodeMediaSchema` from `["GraphImage", "GraphVideo", "GraphSidecar"]` to `["XDTGraphImage", "XDTGraphVideo", "XDTGraphSidecar"]`
- Updated `normalizePost` typename string comparisons in `extract.ts` to match XDT-prefixed values
- Human UAT confirmed: POST /api/extract returns valid JSON (shortcode, type, username, items array) for a real Instagram post — UAT gap closed
- TypeScript compiled with zero errors; build succeeded

## Task Commits

Each task was committed atomically:

1. **Task 1: Update __typename enum and typename comparisons to XDT-prefixed values** - `d0a22fa` (fix)
2. **Task 2: Human-verify checkpoint** - (no code commit — human verification only; user responded "approved")

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `src/lib/instagram/types.ts` - Updated `__typename` enum to `["XDTGraphImage", "XDTGraphVideo", "XDTGraphSidecar"]` and updated comment block documenting the field mapping
- `src/lib/instagram/extract.ts` - Updated `normalizePost` typename comparisons: `"GraphSidecar"` -> `"XDTGraphSidecar"`, `"GraphVideo"` -> `"XDTGraphVideo"`

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Use XDT-prefixed typenames in Zod enum | Instagram's xdt_shortcode_media endpoint returns XDT-prefixed values; the legacy Graph-prefixed enum caused Zod parse failures on every real post |
| Two-file targeted fix only | Plan specified minimal scope: enum update in types.ts + two comparison updates in extract.ts. No other changes to avoid regression risk |

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None — this was a targeted two-file fix. TypeScript compiled cleanly on first attempt. Human UAT confirmed the fix closes the extraction gap.

## User Setup Required

None - no external service configuration required. The fix is code-only.

## Next Phase Readiness

- /api/extract is now fully functional end-to-end for real Instagram posts
- UAT gap that was blocking Phase 1 completion is closed
- Phase 2 UI components can now safely call POST /api/extract and receive structured metadata
- All prior UAT tests remain passing (invalid URL -> 400, SSRF -> 400, rate limit -> 429, dev server -> starts)

## Self-Check: PASSED

Both modified files (src/lib/instagram/types.ts, src/lib/instagram/extract.ts) exist on disk. Task commit d0a22fa verified in git log.

---
*Phase: 01-extraction-foundation*
*Completed: 2026-02-26*
