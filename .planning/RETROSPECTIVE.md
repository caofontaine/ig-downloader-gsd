# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — IG Downloader MVP

**Shipped:** 2026-02-26
**Phases:** 4 | **Plans:** 11 | **Sessions:** ~6

### What Was Built
- Server-side Instagram extraction via custom GraphQL with Zod validation and SSRF protection
- Preview-first UI: URL input, photo/video/carousel previews, per-item and bulk download
- Dark mode with CSS custom properties, Instagram-gradient branding, flash-free persistence
- Client-side ZIP downloads for carousels with descriptive filenames (username_timestamp.ext)
- Production deployment on Render.com with health checks, /api/status, and env-driven config

### What Worked
- Risk-first phase ordering: proving Instagram extraction worked (Phase 1) before any UI eliminated the biggest risk immediately
- Clean type contracts: Zod schemas defined in Phase 1 carried through all 4 phases without modification
- UAT checkpoints (Plans 02-03, 03-03): caught real bugs (header disappearing, Instagram CDN blocking Referer, hydration mismatch, timestamp precision) that would have been missed by static verification
- Config externalization: moving doc_id to env vars proved valuable when deployment target changed from Vercel to Render

### What Was Inefficient
- Phase 2 ROADMAP checkbox left unchecked despite all plans completing — small oversight in progress tracking
- SUMMARY one-liner fields not populated — made accomplishment extraction require manual aggregation
- Some scope creep in Phase 3 UAT (fixing timestamp derivation, adding suppressHydrationWarning) — though these were genuine bugs

### Patterns Established
- data-theme attribute + CSS custom properties for theming (no Tailwind dark: variant needed)
- Hidden anchor download technique for browser-compatible file saves
- Dynamic import for heavy libraries (JSZip) loaded on user action only
- Instagram media ID bit manipulation for timestamp extraction when GraphQL doesn't return taken_at
- SSRF protection via hostname allowlist before any proxy fetch

### Key Lessons
1. Instagram's GraphQL API uses XDT-prefixed typenames (XDTGraphImage, etc.) — any extraction code must handle this prefix, not the older Graph* prefix
2. Instagram CDN blocks requests with wrong Referer — all media previews need a server-side proxy (/api/media), not direct CDN URLs in img/video src
3. Pre-hydration inline scripts that modify the DOM need suppressHydrationWarning on the affected element — a common Next.js pattern for theme initialization
4. Render.com deployment doesn't support Vercel-specific route segment configs (maxDuration) — clean them before deploying to non-Vercel platforms

### Cost Observations
- Model mix: ~60% sonnet (execution, verification, integration check), ~30% opus (planning, auditing), ~10% haiku (research)
- Sessions: ~6 across 2 days
- Notable: 11 plans across 4 phases completed in 2 calendar days — GSD workflow overhead was minimal relative to execution speed

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.0 | ~6 | 4 | First milestone — established full GSD workflow |

### Cumulative Quality

| Milestone | Tests | Coverage | Requirements Satisfied |
|-----------|-------|----------|----------------------|
| v1.0 | UAT only | N/A | 24/24 (100%) |

### Top Lessons (Verified Across Milestones)

1. Risk-first phase ordering prevents building on unvalidated foundations
2. UAT checkpoints catch real integration bugs that static analysis misses
