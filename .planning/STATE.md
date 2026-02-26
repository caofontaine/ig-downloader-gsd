---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: unknown
last_updated: "2026-02-26T19:02:01.603Z"
progress:
  total_phases: 2
  completed_phases: 2
  total_plans: 6
  completed_plans: 6
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-26)

**Core value:** Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.
**Current focus:** Phase 3: Polish and Differentiators — Plan 2 of 3 complete

## Current Position

Phase: 3 of 4 (Polish and Differentiators) — in progress
Plan: 2 of 3 in current phase (Plan 03-02 complete)
Status: Plan 03-02 complete — username_timestamp file naming, DownloadAllButton with JSZip ZIP creation for carousel posts
Last activity: 2026-02-26 — Plan 03-02 complete: descriptive filenames, Download All ZIP feature

Progress: [██████░░░░] 60%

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
| 03-polish-and-differentiators | 2 | ~6 min | ~3 min |

**Recent Trend:**
- Last 5 plans: 01-01 (3 min), 01-02 (2 min), 01-03 (~3 min code), 02-01 (2 min), 02-02 (2 min)
- Trend: stable ~2-3 min/plan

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

### Pending Todos

None.

### Blockers/Concerns

- [Phase 1]: Vercel streaming download behavior under Vercel Fluid Compute needs empirical validation — test with 50MB+ video after Phase 1 API routes are deployed.
- [Phase 1]: Instagram `doc_id` may rotate before Phase 1 is fully deployed — monitor `ahmedrangel/instagram-media-scraper` if extraction starts failing.

## Session Continuity

Last session: 2026-02-26
Stopped at: Completed 03-02-PLAN.md — descriptive file naming (username_YYYYMMDD), DownloadAllButton with JSZip ZIP download for carousels
Resume file: .planning/phases/03-polish-and-differentiators/03-02-SUMMARY.md
