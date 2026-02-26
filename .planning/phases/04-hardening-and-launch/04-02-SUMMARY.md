---
phase: 04-hardening-and-launch
plan: 02
subsystem: infra
tags: [render, deployment, production, vercel, next.js]

# Dependency graph
requires:
  - phase: 04-01
    provides: render.yaml blueprint, /api/health + /api/status endpoints, 503 degradation for missing config
provides:
  - Production deployment of ig-downloader on Render.com free tier
  - End-to-end verification of all four Instagram URL formats on live deployment
  - Confirmed working: dark mode, error handling, carousel ZIP download, video playback
affects: [post-launch monitoring, doc_id rotation response]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Remove platform-specific route config (maxDuration) before deploying to non-Vercel hosting"

key-files:
  created: []
  modified:
    - src/app/api/extract/route.ts

key-decisions:
  - "Remove Vercel-specific maxDuration export from extract route — Render.com does not recognize it and it adds noise"

patterns-established:
  - "Human UAT on production deployment is the final gate — automated checks cover endpoints but not UX flows"

requirements-completed: [INFR-03]

# Metrics
duration: 20min
completed: 2026-02-26
---

# Phase 4 Plan 02: Deploy and Verify on Render.com Summary

**Production deployment to Render.com verified end-to-end across all four Instagram URL formats (photo, video, Reel, carousel), with dark mode, error handling, and ZIP download confirmed on the live public URL.**

## Performance

- **Duration:** ~20 min (build verification + Render deploy + human UAT)
- **Started:** 2026-02-26T22:00:00Z
- **Completed:** 2026-02-26T22:23:42Z
- **Tasks:** 2 (1 auto + 1 human-verify checkpoint)
- **Files modified:** 1

## Accomplishments

- Removed Vercel-specific `maxDuration` export from extract route and confirmed production build succeeds
- Deployed to Render.com via Blueprint (render.yaml from Plan 04-01)
- Human verified all four URL formats end-to-end on production: photo, video, Reel, carousel
- Confirmed dark mode, error handling, rate limiting, and ZIP download work on the live deployment

## Task Commits

Each task was committed atomically:

1. **Task 1: Verify production build and endpoints locally** - `b4a4cad` (chore)
2. **Task 2: Deploy to Render.com and verify all URL formats** - human-verify checkpoint (approved by user)

**Plan metadata:** (created in this completion step)

## Files Created/Modified

- `src/app/api/extract/route.ts` - Removed `export const maxDuration = 30` (Vercel-specific, not applicable on Render)

## Decisions Made

- Removed `maxDuration` from extract route: this is a Vercel route segment config that Render ignores. Keeping it adds confusion for anyone reading the codebase and may cause warnings in non-Vercel environments.

## Deviations from Plan

None - plan executed exactly as written. The auto task found and removed one line of Vercel-specific config as specified; the checkpoint was approved after successful production verification.

## Issues Encountered

None. Build succeeded cleanly, Render deploy completed without errors, and all UAT scenarios passed on first attempt.

## User Setup Required

None for this plan. The `INSTAGRAM_GRAPHQL_DOC_ID` and `INSTAGRAM_CANARY_POST_URL` environment variables were configured in the Render dashboard during deployment (per Plan 04-01 instructions).

## Next Phase Readiness

Phase 4 (Hardening and Launch) is now complete. The app is live at a public `.onrender.com` URL with:
- All extraction paths verified on production
- Graceful degradation when `INSTAGRAM_GRAPHQL_DOC_ID` is missing
- `/api/health` and `/api/status` for operational monitoring
- No known blockers

Post-launch actions (outside this project plan):
- Monitor `ahmedrangel/instagram-media-scraper` for `doc_id` rotation
- Rotate `INSTAGRAM_GRAPHQL_DOC_ID` in the Render dashboard if extraction starts failing
- Watch Render free tier spin-down behavior (services sleep after 15 min inactivity — first request after sleep will be slow)

---
*Phase: 04-hardening-and-launch*
*Completed: 2026-02-26*
