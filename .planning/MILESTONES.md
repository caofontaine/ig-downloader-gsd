# Milestones

## v1.0 IG Downloader MVP (Shipped: 2026-02-26)

**Phases completed:** 4 phases, 11 plans
**Timeline:** 2 days (2026-02-25 → 2026-02-26)
**Source:** 2,025 LOC (TypeScript/TSX/CSS)
**Commits:** 57

**Key accomplishments:**
- Server-side Instagram extraction via custom GraphQL integration with Zod-validated types, streaming download proxy, and SSRF protection
- Complete preview-first UI: paste URL, see photo/video/carousel preview, download at max quality
- Dark mode with CSS custom properties, Instagram-gradient branding, and flash-free theme persistence
- Client-side ZIP downloads for carousel posts with descriptive filename conventions (username_timestamp.ext)
- Production deployment on Render.com with health checks, config externalization, and 503 graceful degradation
- 24/24 v1 requirements satisfied (audit passed with tech_debt status — 7 non-critical items accepted)

**Tech debt accepted:**
- 502/no_data shows generic error instead of specific message
- 3 secondary Instagram env vars not declared in render.yaml (have hardcoded defaults)
- DownloadAllButton silently swallows ZIP creation errors
- Minor dead code (unused reset(), unnecessary export)
- animate-pulse-once CSS class undefined (cosmetic no-op)

**Archives:** [ROADMAP](milestones/v1.0-ROADMAP.md) | [REQUIREMENTS](milestones/v1.0-REQUIREMENTS.md) | [AUDIT](milestones/v1.0-MILESTONE-AUDIT.md)

---

