# IG Downloader

## What This Is

A web application that lets users download Instagram photos and videos at their highest available quality by pasting a post URL. Supports single posts, videos, Reels, and carousel posts. Features preview-first UX, dark mode, Instagram-gradient branding, ZIP downloads for carousels, and descriptive file naming. Deployed on Render.com.

## Core Value

Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.

## Requirements

### Validated

- ✓ User can paste an Instagram post URL and fetch media metadata — v1.0
- ✓ User sees a preview of the media (photo thumbnail, video preview) before downloading — v1.0
- ✓ User can download individual photos at highest available quality — v1.0
- ✓ User can download individual videos at highest available quality — v1.0
- ✓ User can download all items from a carousel post at once (ZIP) — v1.0
- ✓ User can select and download individual items from a carousel post — v1.0
- ✓ User can press Enter key to initiate fetching — v1.0
- ✓ App has Instagram-inspired gradient branding (pinks, purples, oranges) — v1.0
- ✓ App supports dark mode — v1.0
- ✓ App displays clear error messages for invalid URLs, private posts, and other failure states — v1.0
- ✓ App is rate-limited per IP to prevent abuse — v1.0
- ✓ App is mobile-responsive — v1.0
- ✓ App is deployed and publicly accessible — v1.0

### Active

(None — next milestone not yet planned)

### Out of Scope

- Instagram Stories downloads — requires authenticated session, deferred to v2
- Private post access — no Instagram login/auth flow
- Download history / remembering past downloads
- Mobile-native app
- Bulk/batch downloading across multiple URLs

## Context

Shipped v1.0 with 2,025 LOC (TypeScript/TSX/CSS) across 4 phases in 2 days.
Tech stack: Next.js 16, TypeScript, Tailwind CSS v4, Zod, JSZip.
Deployed on Render.com (free tier) with health checks and config externalization.

Instagram extraction uses custom GraphQL calls with XDT-prefixed typenames. The `doc_id` is configurable via environment variable for zero-downtime rotation when Instagram changes it.

Known tech debt: 7 non-critical items accepted at milestone completion (see MILESTONES.md).

## Constraints

- **Access**: Public posts only — no Instagram authentication
- **Instagram API stability**: Instagram doesn't offer an official public download API; extraction methods may break and need updating
- **Rate limiting**: Per-IP rate limiting (12 req/min default, configurable via env vars)
- **Deployment**: Render.com free tier — may have cold start delays

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Public posts only for v1 | Avoids auth complexity, keeps scope manageable | ✓ Good — shipped clean without auth overhead |
| Stories deferred to v2 | Requires authenticated session, different extraction flow | — Pending |
| Preview-first UX (not instant download) | User should see what they're getting before downloading | ✓ Good — natural flow, prevents accidental downloads |
| Instagram gradient branding with dark mode | Clean, recognizable aesthetic tied to the platform | ✓ Good — premium feel, user approved pastel variant |
| Rate limiting per IP | Protect service from abuse without requiring user accounts | ✓ Good — 12 req/min configurable via env |
| Custom GraphQL extraction (not npm scrapers) | All npm Instagram scrapers are abandoned/broken | ✓ Good — full control, XDT typename fix took <5 min |
| Separate /api/extract and /api/download routes | Different timeout characteristics (30s vs 300s) | ✓ Good — clean separation of concerns |
| Render.com deployment (not Vercel) | Free tier without cold start issues, blueprint deployment | ✓ Good — simple deploy, removed Vercel-specific config |
| CSS custom properties for dark mode (not Tailwind dark:) | Works with data-theme attribute, no Tailwind config needed | ✓ Good — clean theme switching, flash-free |
| JSZip via dynamic import | Keeps ~100KB out of initial bundle | ✓ Good — loaded only on Download All click |
| Timestamp from media ID bit manipulation | GraphQL doesn't return taken_at; derived from shortcode | ✓ Good — millisecond-precision detection works |

---
*Last updated: 2026-02-26 after v1.0 milestone*
