# IG Downloader

## What This Is

A web application that lets users download Instagram photos and videos at their highest available quality by pasting a post URL. It supports single posts, videos, and carousel posts (multiple media in one post). The app previews media before downloading and provides a clean, Instagram-branded experience.

## Core Value

Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can paste an Instagram post URL and fetch media metadata
- [ ] User sees a preview of the media (photo thumbnail, video preview) before downloading
- [ ] User can download individual photos at highest available quality
- [ ] User can download individual videos at highest available quality
- [ ] User can download all items from a carousel post at once
- [ ] User can select and download individual items from a carousel post
- [ ] User can press Enter key to initiate fetching (not just click the button)
- [ ] App has Instagram-inspired gradient branding (pinks, purples, oranges)
- [ ] App supports dark mode
- [ ] App displays clear error messages for invalid URLs, private posts, and other failure states
- [ ] App is rate-limited per IP to prevent abuse
- [ ] App is mobile-responsive enough to be usable, but desktop is the primary target
- [ ] App is deployed and publicly accessible

### Out of Scope

- Instagram Stories downloads — requires authenticated session, deferred to v1.5/v2
- Private post access — no Instagram login/auth flow in v1
- Download history / remembering past downloads
- Mobile-native app
- Reels-specific page (Reels URLs should work if they resolve to a standard post format)
- Bulk/batch downloading across multiple URLs

## Context

- Public Instagram posts expose media URLs that can be extracted without authentication via various methods (embed endpoints, GraphQL, scraping)
- Instagram frequently changes its internal APIs and page structure, so the extraction method needs to be resilient or easily updatable
- Carousel posts can contain a mix of photos and videos in a single post
- "Highest quality" means the largest resolution variant Instagram serves for that media
- The developer has React experience and has used Next.js and Node.js/Express

## Constraints

- **Access**: Public posts only — no Instagram authentication in v1
- **Instagram API stability**: Instagram doesn't offer an official public download API; extraction methods may break and need updating
- **Rate limiting**: Must protect the service from abuse (per-IP rate limiting)
- **Deployment**: Should work on a platform with a free/low-cost tier (Vercel, Railway, etc.)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Public posts only for v1 | Avoids auth complexity, keeps scope manageable | — Pending |
| Stories deferred to v1.5/v2 | Requires authenticated session, different extraction flow | — Pending |
| Preview-first UX (not instant download) | User should see what they're getting before downloading | — Pending |
| Instagram gradient branding with dark mode | Clean, recognizable aesthetic tied to the platform | — Pending |
| Rate limiting per IP | Protect service from abuse without requiring user accounts | — Pending |

---
*Last updated: 2026-02-25 after initialization*
