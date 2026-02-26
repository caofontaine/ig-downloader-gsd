---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: unknown
last_updated: "2026-02-26T22:31:12.422Z"
progress:
  total_phases: 4
  completed_phases: 4
  total_plans: 11
  completed_plans: 11
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-26)

**Core value:** Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.
**Current focus:** Phase 4: Hardening and Launch — COMPLETE

## Current Position

Phase: 4 of 4 (Hardening and Launch) — COMPLETE
Plan: 2 of 2 in current phase (Plan 04-02 complete)
Status: ALL PHASES COMPLETE — app deployed to Render.com, all four URL formats verified end-to-end on production
Last activity: 2026-02-26 — Plan 04-02 complete: production deployment to Render.com, end-to-end UAT passed (photo, video, Reel, carousel)

Progress: [██████████] 100%

## Performance Metrics

**Velocity:**
- Total plans completed: 3
- Average duration: ~8 minutes (including 24h human UAT gap for plan 03)
- Total execution time: 5 minutes code execution + human UAT

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-extraction-foundation | 3 | ~8 min | ~3 min |
| 02-core-ui-and-download-flow | 2 | ~4 min | ~2 min |
| 03-polish-and-differentiators | 3 | ~6 min + UAT | ~3 min |

**Recent Trend:**
- Last 5 plans: 01-03 (~3 min code), 02-01 (2 min), 02-02 (2 min), 03-01 (2 min), 03-02 (4 min), 03-03 (~15 min fixes + UAT)
- Trend: stable ~2-4 min/plan code execution

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Init]: Public posts only for v1 — avoids auth complexity
- [Init]: Preview-first UX — user sees media before any download button
- [Init]: Rate limiting per IP — no user accounts needed
- [Research]: Extract Instagram media via custom GraphQL calls to /api/graphql — all npm scrapers are abandoned
- [Research]: Separate /api/extract and /api/download routes — different timeout characteristics
- [Research]: Vercel Hobby 10s timeout concern resolved — Fluid Compute gives Hobby users 300s (default since April 2025)
- [01-01]: doc_id 10015901848480474 verified current at ahmedrangel/instagram-media-scraper (Feb 2026)
- [01-01]: timestamp typed as number | null — GraphQL method does not return taken_at; null handling deferred to Plan 02
- [01-01]: Rate limit default: 12 req/min (within user-approved 10-15 range)
- [Phase 01-02]: Env vars read inside extractInstagramPost body so doc_id rotations take effect without server restart
- [Phase 01-02]: Download route maxDuration=300 for Vercel Fluid Compute Hobby tier to handle large video streaming
- [Phase 01-02]: SSRF protection via hostname allowlist: *.cdninstagram.com and *.fbcdn.net only
- [Phase 01-02]: Content-Disposition: attachment on all downloads forces Save As dialog per user decision
- [Phase 01-03]: Instagram xdt_shortcode_media returns XDT-prefixed typenames (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar) — Zod enum and normalizePost comparisons must use XDT prefix
- [Phase 02-01]: FetchState as discriminated union (idle/loading/success/error) — prevents impossible states and enables clean boolean derivation
- [Phase 02-01]: HTTP error mapping: 429→rate limit, 403→private, 404→not found, 400→invalid URL, other→generic
- [Phase 02-01]: CSS skeleton animation via @keyframes + .skeleton-gradient utility class in globals.css
- [Phase 02-02]: Hidden anchor download technique (<a> create/click/remove) avoids popup blockers vs window.open
- [Phase 02-02]: Two-state (thumbnail/playing) video approach — useState sufficient, no library needed
- [Phase 02-02]: Carousel tracks currentIndex + playingIndex separately — navigating away stops video playback
- [Phase 02-02]: Explicit Viewport export in layout.tsx using Next.js Viewport type (App Router convention)
- [Phase 03-01]: data-theme attribute on html element (not Tailwind dark: variant) — works with CSS custom properties without Tailwind config changes
- [Phase 03-01]: Inline script in layout.tsx <head> reads localStorage and sets data-theme before React hydrates — prevents flash of wrong theme
- [Phase 03-01]: Gradient stripe uses soft pastel colors (#f7a8b8/#c4a0d4/#f5c28a) — premium/understated per user decision
- [Phase 03-01]: App defaults to light mode, no system preference detection — explicit user choice
- [Phase 03-01]: Inverted button pattern (var(--foreground) bg + var(--background) text) provides natural contrast in both themes
- [Phase 03-02]: JSZip loaded via dynamic import (not static) — keeps ~100KB out of initial bundle, loaded only on user action
- [Phase 03-02]: Filename utilities extracted to src/lib/download-utils.ts — shared by DownloadButton and DownloadAllButton
- [Phase 03-02]: DownloadAllButton uses outlined style (var(--surface)/var(--border)) to contrast with solid DownloadButton
- [Phase 03-02]: Filename convention: username_YYYYMMDD.ext (single), username_YYYYMMDD_N.ext (carousel item), username_YYYYMMDD_shortcode.zip (ZIP)
- [Phase 03-03]: Timestamp derived from Instagram media ID bit manipulation when GraphQL taken_at absent — first 32 bits = seconds since epoch; divide by 1000 if millisecond-precision ID
- [Phase 03-03]: suppressHydrationWarning on <html> element — correct Next.js pattern for pre-hydration inline scripts setting attributes React didn't render
- [Phase 04-01]: missing_config error code maps to HTTP 503 — distinguishes service misconfiguration from upstream Instagram failures (502)
- [Phase 04-01]: render.yaml uses sync:false for INSTAGRAM_GRAPHQL_DOC_ID — set in Render dashboard, never committed to git
- [Phase 04-01]: plan: free in render.yaml per user decision (Render free tier)
- [Phase 04-01]: /api/status always returns 200 — endpoint health is independent of extraction health; degraded state reported in body
- [Phase 04-01]: Canary test in /api/status is optional — only runs when INSTAGRAM_CANARY_POST_URL is set, uses dynamic import
- [Phase 04-02]: maxDuration removed from extract route — Vercel-specific route segment config is a no-op on Render and adds confusion

### Pending Todos

None.

### Blockers/Concerns

- [Phase 1]: Vercel streaming download behavior under Vercel Fluid Compute needs empirical validation — test with 50MB+ video after Phase 1 API routes are deployed.
- [Phase 1]: Instagram `doc_id` may rotate before Phase 1 is fully deployed — monitor `ahmedrangel/instagram-media-scraper` if extraction starts failing.

## Session Continuity

Last session: 2026-02-26
Stopped at: Completed 04-02-PLAN.md — production deployment to Render.com, all four URL formats verified end-to-end on production. ALL PHASES COMPLETE.
Resume file: .planning/phases/04-hardening-and-launch/04-02-SUMMARY.md
