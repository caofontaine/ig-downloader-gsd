# Architecture Research

**Domain:** Instagram media downloader web app
**Researched:** 2026-02-25
**Confidence:** MEDIUM — extraction-layer patterns are well-understood; specific Instagram API endpoints change frequently and have LOW confidence on exact current state

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Browser (Client)                            │
│                                                                      │
│  ┌──────────────┐  ┌───────────────────┐  ┌────────────────────┐   │
│  │  URL Input   │  │  Media Preview    │  │  Download Button   │   │
│  │  + Validate  │  │  (photo/video)    │  │  (per item or all) │   │
│  └──────┬───────┘  └─────────┬─────────┘  └────────┬───────────┘   │
│         │                    │                      │               │
└─────────┼────────────────────┼──────────────────────┼───────────────┘
          │                    │                      │
          │ POST /api/extract  │ (renders response)   │ GET /api/download
          ▼                    │                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Next.js Server                                │
│                                                                      │
│  ┌──────────────────────┐     ┌───────────────────────────────────┐ │
│  │   /api/extract       │     │   /api/download                   │ │
│  │                      │     │                                   │ │
│  │  1. Parse shortcode  │     │  1. Validate URL param            │ │
│  │  2. Rate limit check │     │  2. Rate limit check              │ │
│  │  3. Fetch from IG    │     │  3. Fetch from Instagram CDN      │ │
│  │  4. Return metadata  │     │  4. Stream response to client     │ │
│  │     + media URLs     │     │     (pipe, no buffer)             │ │
│  └──────────┬───────────┘     └───────────────────────────────────┘ │
│             │                                                        │
│  ┌──────────▼───────────┐     ┌───────────────────────────────────┐ │
│  │  Extraction Layer    │     │   Rate Limiter (in-memory / Redis) │ │
│  │                      │     │   - Per-IP tracking               │ │
│  │  Primary:            │     │   - Sliding window                │ │
│  │    Instagram GraphQL │     └───────────────────────────────────┘ │
│  │    private endpoint  │                                            │
│  │  Fallback:           │                                            │
│  │    oEmbed / embed    │                                            │
│  │    page scrape       │                                            │
│  └──────────────────────┘                                            │
└─────────────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     Instagram Infrastructure                          │
│                                                                      │
│  ┌─────────────────────┐     ┌─────────────────────────────────┐   │
│  │  GraphQL Endpoint   │     │  CDN (scontent-*.cdninstagram)  │   │
│  │  instagram.com/     │     │  - Signed, expiring URLs        │   │
│  │  graphql/query      │     │  - Must stream immediately      │   │
│  └─────────────────────┘     └─────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| URL Input | Accept paste, validate format, extract shortcode, trigger fetch on Enter | React controlled input + Zod regex validation |
| Extract API route | Rate-limit, call Instagram, normalize response, return media metadata | Next.js App Router route handler (`app/api/extract/route.ts`) |
| Extraction layer | Turn shortcode into media URLs from Instagram's private GraphQL | Isolated service module, swappable implementation |
| Media Preview | Render photo thumbnails or video preview; show carousel items | React component array, lazy image loading |
| Download API route | Accept media URL param, proxy-fetch from Instagram CDN, stream to browser | Next.js route handler with `response.body` pipe (no buffering) |
| Rate Limiter | Track per-IP request counts within a sliding window | `@upstash/ratelimit` + Upstash Redis (or in-memory Map for dev) |

## Recommended Project Structure

```
src/
├── app/
│   ├── page.tsx                 # Main UI — URL input + results display
│   ├── layout.tsx               # Root layout, fonts, dark mode provider
│   ├── globals.css              # Instagram gradient vars, base styles
│   └── api/
│       ├── extract/
│       │   └── route.ts         # POST: shortcode → media metadata
│       └── download/
│           └── route.ts         # GET: proxy CDN URL → streamed file
├── components/
│   ├── url-input.tsx            # Paste field + submit button + Enter handler
│   ├── media-preview.tsx        # Single photo/video preview card
│   ├── carousel-preview.tsx     # Carousel grid with per-item download
│   └── error-message.tsx        # Typed error states (invalid URL, private, etc.)
├── lib/
│   ├── instagram/
│   │   ├── extract.ts           # Primary extraction logic (GraphQL)
│   │   ├── parse-url.ts         # Regex shortcode extraction from URL
│   │   ├── types.ts             # InstagramPost, MediaItem, etc.
│   │   └── errors.ts            # InstagramError types (private, not-found, etc.)
│   ├── rate-limit.ts            # Per-IP limiter configuration
│   └── download.ts              # Proxy stream helper
└── hooks/
    └── use-instagram-fetch.ts   # Client-side fetch state (loading/data/error)
```

### Structure Rationale

- **`lib/instagram/` as isolated module:** The extraction implementation will need updating when Instagram changes its API (every 2-4 weeks for doc_ids). Isolating it means updates touch only `lib/instagram/extract.ts` without rippling across the codebase.
- **`app/api/extract/` and `app/api/download/` as separate routes:** Separation of concerns — extraction returns metadata fast; download is a streaming operation with different timeout/size characteristics.
- **`components/` flat (not nested by page):** This app has one significant UI surface; over-organizing early creates friction.

## Architectural Patterns

### Pattern 1: Server-Side Extraction (Mandatory)

**What:** All calls to Instagram's internal APIs happen on the Next.js server, never in the browser.
**When to use:** Always — this is not optional.
**Trade-offs:** Adds server hop latency (~100-300ms); eliminates CORS issues entirely; protects extraction implementation from client inspection; allows server-side rate limiting.

**Example:**
```typescript
// app/api/extract/route.ts
export async function POST(req: Request) {
  const { url } = await req.json();
  const shortcode = parseInstagramShortcode(url); // lib/instagram/parse-url.ts
  if (!shortcode) return Response.json({ error: 'invalid_url' }, { status: 400 });

  const limited = await checkRateLimit(req); // lib/rate-limit.ts
  if (limited) return Response.json({ error: 'rate_limited' }, { status: 429 });

  const post = await extractInstagramPost(shortcode); // lib/instagram/extract.ts
  return Response.json(post);
}
```

### Pattern 2: Streaming Proxy Download (Required for Video)

**What:** The download route fetches from Instagram's CDN and pipes the stream directly to the client without buffering the full file in memory.
**When to use:** Always for downloads — buffering large video files in Vercel functions will hit the 4.5MB response body limit and cause 413 errors.
**Trade-offs:** Cannot know total size before streaming starts (no Content-Length); clean UX requires setting Content-Disposition header to force browser download.

**Example:**
```typescript
// app/api/download/route.ts
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mediaUrl = searchParams.get('url');
  const filename = searchParams.get('filename') ?? 'media';

  // IMPORTANT: fetch from Instagram CDN with required Referer header
  const upstream = await fetch(mediaUrl, {
    headers: { 'Referer': 'https://www.instagram.com/' }
  });

  // Pipe the stream — do NOT call .arrayBuffer() or .blob()
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    }
  });
}
```

### Pattern 3: Swappable Extraction Implementation

**What:** The extraction layer (`lib/instagram/extract.ts`) is a single function behind a stable interface. The internals (which Instagram endpoint, which headers, which doc_id) can change without affecting callers.
**When to use:** From day one — Instagram's internal APIs change every 2-4 weeks.
**Trade-offs:** Slight indirection; pays off massively when maintenance is required.

**Example:**
```typescript
// lib/instagram/types.ts
export interface InstagramPost {
  shortcode: string;
  type: 'image' | 'video' | 'carousel';
  items: MediaItem[];
}

export interface MediaItem {
  type: 'image' | 'video';
  url: string;            // Highest-quality CDN URL (expires ~1-3 hours)
  thumbnailUrl: string;
  width: number;
  height: number;
}

// lib/instagram/extract.ts — stable interface, volatile internals
export async function extractInstagramPost(shortcode: string): Promise<InstagramPost> {
  // Implementation changes when Instagram changes endpoints
  // Current approach: POST to graphql/query with doc_id + shortcode
}
```

## Data Flow

### Request Flow: URL to Metadata

```
User pastes URL
    ↓
[URL Input Component]
  - Validates Instagram URL pattern (regex)
  - Extracts shortcode client-side (cosmetic validation only)
  - Triggers POST /api/extract on submit or Enter key
    ↓
[/api/extract route handler]
  - Checks per-IP rate limit
  - Calls lib/instagram/extract.ts with shortcode
    ↓
[Instagram GraphQL endpoint]
  - POST https://www.instagram.com/graphql/query
  - Payload: doc_id + shortcode variable
  - Returns: nested JSON with image/video URLs
    ↓
[Extraction layer normalizes response]
  - Maps raw JSON → InstagramPost typed object
  - Selects highest-resolution media URLs
  - Handles carousel edge_sidecar_to_children
    ↓
[Client receives metadata]
  - Renders MediaPreview or CarouselPreview
  - Media URLs are Instagram CDN URLs (expire 1-3 hours)
  - CDN URLs shown in UI only; actual fetch happens server-side on download
```

### Request Flow: Download

```
User clicks Download
    ↓
[Client-side handler]
  - Calls GET /api/download?url=[cdn_url]&filename=[shortcode_ext]
    ↓
[/api/download route handler]
  - Checks per-IP rate limit
  - Fetches from Instagram CDN with required headers
    (Referer: https://www.instagram.com/ is required — omitting it → 403)
  - Pipes stream response to client
  - Sets Content-Disposition: attachment header
    ↓
[Browser receives streamed file]
  - Browser download dialog triggered
  - File saved with provided filename
```

### Key Data Flows

1. **URL Parsing:** Client-side regex extracts shortcode for UX feedback; server re-validates — never trust client-provided shortcode without server validation.
2. **CDN URL lifetime:** Instagram CDN URLs (scontent-*.cdninstagram.com) expire within 1-3 hours. The app must proxy downloads immediately — do not store CDN URLs in any database or cache.
3. **Carousel handling:** The GraphQL response nests carousel items under `edge_sidecar_to_children.edges`. Each edge is a full MediaItem with its own image/video URLs.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-1k users | In-memory rate limiter Map is fine; single Vercel deployment; no caching needed |
| 1k-10k users | Switch rate limiter to Upstash Redis (serverless Redis, free tier generous); add Vercel Edge Config for feature flags |
| 10k+ users | Add caching layer for metadata (short TTL, ~5min) since Instagram CDN URLs expire anyway; consider Railway/Fly for dedicated compute if Vercel costs spike from bandwidth |

### Scaling Priorities

1. **First bottleneck:** Bandwidth cost from proxying video downloads. At scale, consider redirect-to-CDN-URL pattern for videos (user's browser fetches directly from Instagram CDN) to eliminate egress costs. The tradeoff: some browsers cannot download cross-origin media files directly without CORS issues. Test this early.
2. **Second bottleneck:** Rate limiting accuracy at high concurrency. In-memory rate limiting per serverless instance doesn't share state across instances — requires Redis for accurate cross-instance limits.

## Anti-Patterns

### Anti-Pattern 1: Buffering Media in API Response

**What people do:** `const buffer = await upstream.arrayBuffer(); return new Response(buffer, ...)`
**Why it's wrong:** Vercel serverless functions cap response bodies at 4.5MB. Instagram videos routinely exceed 10-100MB. This causes 413 errors for any non-trivial video.
**Do this instead:** Pipe the ReadableStream directly: `return new Response(upstream.body, headers)` — no intermediate buffer.

### Anti-Pattern 2: Client-Side Instagram API Calls

**What people do:** Fetch `https://www.instagram.com/graphql/query` from browser JavaScript.
**Why it's wrong:** Instagram's CORS policy blocks browser-origin requests. You will get a CORS error on every request. Additionally, exposing extraction logic client-side reveals implementation details that users can abuse.
**Do this instead:** All Instagram API calls happen in Next.js API routes (server-side only).

### Anti-Pattern 3: Hardcoding doc_id Without a Maintenance Plan

**What people do:** Hardcode the current `doc_id` value (e.g., `8845758582119845`) and deploy without a way to update it.
**Why it's wrong:** Instagram rotates these identifiers every 2-4 weeks. When it rotates, all extractions silently return 400s or empty data. The only fix requires a code deploy.
**Do this instead:** Store the `doc_id` in an environment variable (`INSTAGRAM_GRAPHQL_DOC_ID`). When Instagram rotates it (detectable from failing health checks), update the env var and redeploy — no code change required.

### Anti-Pattern 4: Storing or Caching CDN URLs

**What people do:** Cache the full extraction response (including CDN URLs) in Redis or a database to avoid repeated Instagram API calls.
**Why it's wrong:** Instagram CDN URLs (scontent-*.cdninstagram.com) are signed and expire within 1-3 hours. Cached URLs become invalid. Users get 403 errors when attempting to download from stale URLs.
**Do this instead:** If caching metadata, store only the post `shortcode` as the cache key and re-fetch CDN URLs from Instagram on every download request, or set cache TTL to under 30 minutes.

### Anti-Pattern 5: Missing the Referer Header on CDN Fetches

**What people do:** `fetch(instagramCdnUrl)` with no extra headers.
**Why it's wrong:** Instagram's CDN returns 403 Forbidden when the `Referer` header is absent or does not match `https://www.instagram.com/`. This is a hotlink protection mechanism.
**Do this instead:** Always include `headers: { 'Referer': 'https://www.instagram.com/' }` when fetching from Instagram CDN in the download proxy route.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Instagram GraphQL API | Server-side POST from Next.js API route | Unofficial, undocumented; doc_id rotates every 2-4 weeks; no auth needed for public posts |
| Instagram CDN (scontent-*.cdninstagram.com) | Server-side streaming proxy | Requires Referer header; URLs expire 1-3 hours; cannot be cached long-term |
| Upstash Redis | HTTP API via `@upstash/ratelimit` SDK | Serverless-compatible; free tier sufficient for early scale; env-var configured |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| UI components ↔ API routes | Fetch (client → server) | JSON for extract; streamed binary for download |
| API routes ↔ extraction layer | Direct function call (server-side only) | No HTTP hop between route handler and extraction logic |
| Extraction layer ↔ rate limiter | Direct function call | Checked before any Instagram API call to prevent abuse reaching upstream |
| Download route ↔ CDN | Streamed `fetch()` with pipe | No intermediate buffer; stream piped directly to client response |

## Sources

- [riad-azz/instagram-video-downloader (GitHub)](https://github.com/riad-azz/instagram-video-downloader) — Next.js App Router pattern reference (MEDIUM confidence)
- [ahmedrangel/instagram-media-scraper (GitHub)](https://github.com/ahmedrangel/instagram-media-scraper) — GraphQL and magic-parameter extraction approaches (MEDIUM confidence, working as of 2025)
- [Scrapfly: How to Scrape Instagram in 2026](https://scrapfly.io/blog/posts/how-to-scrape-instagram) — Current extraction methods, doc_id volatility details (MEDIUM confidence)
- [DEV: Solving Image Download with Server-Side Proxy in Next.js](https://dev.to/bilelsalemdev/solving-image-download-with-a-server-side-proxy-in-nextjs-21g4) — Streaming proxy implementation (HIGH confidence, verified pattern)
- [Vercel Functions Limitations (official docs)](https://vercel.com/docs/functions/limitations) — 4.5MB payload limit, 300s max duration, streaming capabilities (HIGH confidence)
- [Next.js App Router API Routes (official docs)](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) — Route handler patterns (HIGH confidence)
- [DEV: Building a Scalable Social Media Video Downloader NestJS + Next.js](https://dev.to/fabwaseem/building-a-scalable-social-media-video-downloader-open-source-nestjs-nextjs-project-egm) — yt-dlp + Next.js pattern reference (MEDIUM confidence)
- Instagram CDN URL expiration behavior — documented across multiple community reports (Zapier, RSS-Bridge, Drupal, GitHub issues) (MEDIUM confidence — consistent across sources)
- Instagram Referer header requirement — documented in yt-dlp community and scraping guides (MEDIUM confidence)

---
*Architecture research for: Instagram media downloader web app*
*Researched: 2026-02-25*
