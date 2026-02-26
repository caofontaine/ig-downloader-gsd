---
phase: 01-extraction-foundation
plan: 02
subsystem: api
tags: [instagram, graphql, extraction, rate-limiting, ssrf, streaming, nextjs, zod]

# Dependency graph
requires:
  - phase: 01-01
    provides: "InstagramPost types, Zod schemas, InstagramExtractionError, parseInstagramShortcode, checkRateLimit, extractIP"
provides:
  - "extractInstagramPost function calling Instagram GraphQL API with Zod validation"
  - "POST /api/extract endpoint: URL -> InstagramPost JSON with rate limiting"
  - "GET /api/download endpoint: streaming CDN proxy with SSRF protection and attachment headers"
affects:
  - "Phase 2 UI components that call /api/extract and /api/download"
  - "Phase 3 or Phase 4 if rate limiting is upgraded to Redis"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Env vars read inside function body (not module scope) for zero-restart config rotation"
    - "Streaming proxy via new Response(upstream.body) to avoid Vercel 4.5MB buffer limit"
    - "SSRF protection via hostname allowlist before proxying any URL"
    - "Rate limit check as first operation in every API route handler"

key-files:
  created:
    - path: "src/lib/instagram/extract.ts"
      exports: ["extractInstagramPost"]
    - path: "src/app/api/extract/route.ts"
      exports: ["POST", "maxDuration"]
    - path: "src/app/api/download/route.ts"
      exports: ["GET", "maxDuration"]
  modified: []

key-decisions:
  - "Env vars read inside extractInstagramPost body (not module scope) so doc_id changes take effect without server restart"
  - "Download route maxDuration=300 (Vercel Fluid Compute Hobby max) for large video streaming"
  - "isInstagramCdnUrl validates *.cdninstagram.com and *.fbcdn.net only (SSRF protection)"
  - "Content-Disposition: attachment on all downloads forces Save As per user decision"
  - "Content-Length forwarded from upstream when present to enable browser download progress bar"

patterns-established:
  - "API route pattern: extractIP -> checkRateLimit -> validate input -> business logic -> typed error handling"
  - "Streaming pattern: fetch(cdnUrl).body -> new Response(upstream.body, headers) — no buffering"

requirements-completed: [INFR-01, INFR-02]

# Metrics
duration: 2min
completed: 2026-02-25
---

# Phase 1 Plan 2: Instagram Extraction Module and API Routes Summary

**Instagram GraphQL extraction module with Zod validation, streaming download proxy with SSRF protection, and rate-limited /api/extract and /api/download endpoints ready for frontend integration.**

## Performance

- **Duration:** 2 minutes
- **Started:** 2026-02-25T23:38:01Z
- **Completed:** 2026-02-25T23:39:49Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- extractInstagramPost calls Instagram's GraphQL API with all required headers, validates response with XdtShortcodeMediaSchema, and normalizes image/video/carousel into InstagramPost
- POST /api/extract wires parseInstagramShortcode -> extractInstagramPost -> JSON with rate limiting as first operation
- GET /api/download streams CDN media without buffering (new Response(upstream.body)) with SSRF protection, Content-Disposition: attachment, and forwarded Content-Length

## Task Commits

Each task was committed atomically:

1. **Task 1: Instagram extraction module** - `056b283` (feat)
2. **Task 2: /api/extract and /api/download route handlers** - `dd03bee` (feat)

**Plan metadata:** (docs commit follows)

## Files Created/Modified

- `src/lib/instagram/extract.ts` - extractInstagramPost: reads 4 env vars inside function, POSTs to instagram.com/api/graphql, Zod validates, normalizes all post types
- `src/app/api/extract/route.ts` - POST endpoint: rate limit -> parse shortcode -> extract -> return JSON (maxDuration=30)
- `src/app/api/download/route.ts` - GET streaming proxy: rate limit -> SSRF check -> stream upstream.body (maxDuration=300)

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| Env vars inside function body | doc_id rotates every 2-4 weeks; reading inside function means .env.local update takes effect on next call without restart |
| maxDuration=300 on download | Vercel Fluid Compute Hobby max; required for large video files that may take minutes |
| Only *.cdninstagram.com and *.fbcdn.net allowed | Minimum viable SSRF allowlist — all Instagram CDN traffic routes through these domains |
| Content-Disposition: attachment | Explicit user decision: forces "Save As" dialog, not inline browser playback |
| Content-Length forwarded when present | Enables browser progress bar for large downloads with no code cost |

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None — TypeScript compiled cleanly on first attempt, build succeeded with both routes visible in route table.

## User Setup Required

**INSTAGRAM_GRAPHQL_DOC_ID rotates every 2-4 weeks.** If /api/extract starts returning 502 with "no_data" or "instagram_api_changed" errors after deployment:

1. Check current value: https://github.com/ahmedrangel/instagram-media-scraper/blob/main/scraper_graphql.js
2. Update in `.env.local`: `INSTAGRAM_GRAPHQL_DOC_ID=<new_value>`
3. Redeploy or restart dev server (env var is read at call time, so no code change needed)

Other env vars (INSTAGRAM_APP_ID, INSTAGRAM_LSD_TOKEN, INSTAGRAM_USER_AGENT) have stable defaults that rarely change.

## Next Phase Readiness

- /api/extract and /api/download are fully functional API routes ready for frontend integration
- Phase 2 UI components can call POST /api/extract with { url } and GET /api/download?url=&shortcode=&ext=
- Both routes return human-readable JSON error messages suitable for display in UI
- Rate limiting at 12/min per IP is active on both endpoints

## Self-Check: PASSED

All created files exist on disk. Both task commits (056b283, dd03bee) verified in git log.

---
*Phase: 01-extraction-foundation*
*Completed: 2026-02-25*
