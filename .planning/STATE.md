# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-25)

**Core value:** Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.
**Current focus:** Phase 1: Extraction Foundation

## Current Position

Phase: 1 of 4 (Extraction Foundation)
Plan: 1 of TBD in current phase
Status: In progress
Last activity: 2026-02-25 — Plan 01-01 complete: Next.js scaffold + foundation modules

Progress: [█░░░░░░░░░] 10%

## Performance Metrics

**Velocity:**
- Total plans completed: 1
- Average duration: 3 minutes
- Total execution time: 3 minutes

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-extraction-foundation | 1 | 3 min | 3 min |

**Recent Trend:**
- Last 5 plans: 01-01 (3 min)
- Trend: -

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

### Pending Todos

None.

### Blockers/Concerns

- [Phase 1]: Vercel streaming download behavior under Vercel Fluid Compute needs empirical validation — test with 50MB+ video after Phase 1 API routes are deployed.
- [Phase 1]: Instagram `doc_id` may rotate before Phase 1 is fully deployed — monitor `ahmedrangel/instagram-media-scraper` if extraction starts failing.

## Session Continuity

Last session: 2026-02-25
Stopped at: Completed 01-01-PLAN.md — Next.js scaffold, types, errors, URL parser, rate limiter
Resume file: .planning/phases/01-extraction-foundation/01-01-SUMMARY.md
