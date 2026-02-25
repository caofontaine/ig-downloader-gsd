# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-25)

**Core value:** Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.
**Current focus:** Phase 1: Extraction Foundation

## Current Position

Phase: 1 of 4 (Extraction Foundation)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-02-25 — Roadmap created, ready for Phase 1 planning

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: -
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
- [Research]: Vercel Hobby 10s timeout must be validated for video downloads in Phase 1 — may need Railway or Vercel Pro

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 1]: Current Instagram GraphQL `doc_id` value must be sourced immediately before starting extraction work — it rotates every 2-4 weeks, any research value may already be stale. Check `ahmedrangel/instagram-media-scraper` on GitHub at implementation time.
- [Phase 1]: Vercel Hobby 10-second timeout may kill video downloads — must test empirically in Phase 1 before committing to deployment platform.

## Session Continuity

Last session: 2026-02-25
Stopped at: Roadmap created — 4 phases, 24/24 requirements mapped
Resume file: None
