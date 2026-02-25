# Phase 1: Extraction Foundation - Research

**Researched:** 2026-02-25
**Domain:** Instagram GraphQL extraction, Next.js Route Handler streaming proxy, in-memory rate limiting
**Confidence:** MEDIUM (GraphQL endpoint pattern HIGH; exact `doc_id` value LOW — rotates every 2-4 weeks)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Rate limit policy:**
- Moderate rate limit: 10-15 requests per minute per IP
- Applied to both `/api/extract` and `/api/download` endpoints
- 429 response with a simple, human-readable message (no countdown timer)
- In-memory rate limit state — resets on server restart, no external store needed

**Extracted metadata:**
- Minimal extraction: media URLs, media type (photo/video/carousel), and dimensions
- Also capture username and post timestamp — needed by Phase 3 for file naming
- Carousel posts: nested structure with parent object (shortcode, username, timestamp) containing a children array of individual media items
- No caption, engagement counts, or display name in Phase 1

**Download proxy behavior:**
- Force "Save As" behavior — file saves directly to device, not opened inline in browser
- Simple placeholder filenames using shortcode + extension (e.g., `CxYz123.jpg`) — Phase 3 upgrades to `username_timestamp.ext`
- No file size limit — stream whatever Instagram serves
- Silent failure on stream interruption — partial downloads are acceptable, user can retry manually

### Claude's Discretion

- Exact rate limit number within the 10-15 range
- Rate limit window duration
- Streaming implementation details (chunk size, backpressure handling)
- HTTP status codes for non-rate-limit errors
- TypeScript interface design for the extraction module

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| INFR-01 | API is rate-limited per IP to prevent abuse | In-memory Map-based rate limiter; IP from `x-forwarded-for` header; sliding window with timestamps array |
| INFR-02 | Downloads are server-proxied with streaming (not buffered) | `new Response(upstream.body, headers)` pattern; passes Web ReadableStream directly; avoids 4.5MB Vercel body limit |
</phase_requirements>

---

## Summary

Phase 1 builds the extraction foundation that everything else depends on. Research confirms the technical approach is well-established: Instagram's private GraphQL endpoint (`/api/graphql`) is the correct extraction method for public posts with no auth cookies required. The endpoint requires `User-Agent`, `X-IG-App-ID`, `X-FB-LSD`, `X-ASBD-ID`, and `Sec-Fetch-Site` headers, plus a `doc_id` and `shortcode` in the POST body. The response path is `json.data.xdt_shortcode_media`.

A critical and positive finding is that Vercel Fluid Compute, enabled by default for all new projects since April 23 2025, gives Hobby plan users 300 seconds of function duration — completely eliminating the 10-second timeout concern from previous research. However, the **4.5MB response body size limit still applies** regardless of plan or Fluid Compute status. This means streaming the download proxy is non-negotiable not for timeout reasons but for body size — Instagram videos routinely exceed 4.5MB.

The user's decision for in-memory rate limiting is fully viable for Vercel because Fluid Compute's concurrency model means a single function instance handles multiple requests concurrently — shared in-memory state (a `Map` defined at module scope) actually works correctly under Fluid Compute. This is the opposite of traditional serverless where each cold start gets fresh state. The implementation is a sliding window using a timestamps array per IP, checked in route handlers before any Instagram API call.

**Primary recommendation:** Scaffold Next.js 16, implement `lib/instagram/extract.ts` as the isolated extraction module using the GraphQL method (doc_id from env var), add an in-memory sliding window rate limiter using a module-scope Map, and stream the download proxy with `new Response(upstream.body, headers)`.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 16.1.6 | Full-stack framework — API routes + future UI | App Router Route Handlers replace a separate Express server; Vercel-native; developer already knows it |
| TypeScript | 5.x | Type safety | Bundled with Next.js; catches Instagram response shape errors at compile time |
| Zod | 4.x | Runtime validation of Instagram API responses | Instagram has no schema guarantee; every response must be validated before field access; v4 is 6.5x faster than v3 |
| Native `fetch` | (Node.js built-in) | Instagram GraphQL calls + CDN proxy | No npm packages needed; all published scrapers are abandoned; fetch is available in Node 20+ without import |

### Supporting (Phase 1 specific)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None (in-memory Map) | N/A | Rate limiting | User decided: in-memory state is acceptable; Fluid Compute makes module-scope Map viable on Vercel |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| In-memory Map rate limiter | `@upstash/ratelimit` + Upstash Redis | Upstash is required for traditional serverless (each cold start = fresh state); Fluid Compute changes this — a single instance handles concurrent requests, so module-scope Map persists across requests. Use Upstash if multiple Vercel regions are needed (scale concern, not Phase 1). |
| Native fetch | `axios`, `got` | No benefit for this use case; fetch is sufficient and has no bundle overhead |
| Zod 4.x | Zod 3.x | v4 has breaking changes (new import paths: `import * as z from "zod"`); if existing project uses v3, stick with it; new project should start with v4 |

**Installation:**
```bash
# Bootstrap
npx create-next-app@latest ig-downloader --typescript --tailwind --app

# Runtime validation
npm install zod

# No additional packages needed for extraction (native fetch) or rate limiting (in-memory Map)
```

---

## Architecture Patterns

### Recommended Project Structure (Phase 1 deliverables)

```
src/
├── app/
│   └── api/
│       ├── extract/
│       │   └── route.ts         # POST: shortcode → InstagramPost metadata
│       └── download/
│           └── route.ts         # GET: proxy CDN URL → streamed file
├── lib/
│   └── instagram/
│       ├── extract.ts           # ISOLATED extraction module (GraphQL implementation)
│       ├── parse-url.ts         # Regex: Instagram URL → shortcode
│       ├── types.ts             # InstagramPost, MediaItem interfaces
│       └── errors.ts            # InstagramError types
└── lib/
    └── rate-limit.ts            # In-memory sliding window limiter (module-scope Map)
```

**Structure rationale:** The `lib/instagram/` boundary is the key isolation. All Instagram API volatility (endpoint, `doc_id`, headers, response shape) lives inside it. The route handlers call a single stable function. When Instagram changes something, only `extract.ts` changes.

### Pattern 1: Instagram GraphQL Extraction

**What:** POST to `https://www.instagram.com/api/graphql` with `doc_id` + `shortcode` in the body.
**When to use:** Always — this is the current working method for public posts without auth cookies.
**Example (from confirmed working source: ahmedrangel/instagram-media-scraper, January 2025):**

```typescript
// lib/instagram/extract.ts
// Source: https://github.com/ahmedrangel/instagram-media-scraper/blob/main/scraper_graphql.js

const DOC_ID = process.env.INSTAGRAM_GRAPHQL_DOC_ID ?? "10015901848480474";
const APP_ID = process.env.INSTAGRAM_APP_ID ?? "936619743392459";
const LSD_TOKEN = process.env.INSTAGRAM_LSD_TOKEN ?? "AVqbxe3J_YA";
const USER_AGENT = process.env.INSTAGRAM_USER_AGENT
  ?? "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export async function extractInstagramPost(shortcode: string): Promise<InstagramPost> {
  const graphqlUrl = new URL("https://www.instagram.com/api/graphql");
  graphqlUrl.searchParams.set("variables", JSON.stringify({ shortcode }));
  graphqlUrl.searchParams.set("doc_id", DOC_ID);
  graphqlUrl.searchParams.set("lsd", LSD_TOKEN);

  const response = await fetch(graphqlUrl.toString(), {
    method: "POST",
    headers: {
      "User-Agent": USER_AGENT,
      "Content-Type": "application/x-www-form-urlencoded",
      "X-IG-App-ID": APP_ID,
      "X-FB-LSD": LSD_TOKEN,
      "X-ASBD-ID": "129477",
      "Sec-Fetch-Site": "same-origin",
    },
  });

  const json = await response.json();
  const raw = json?.data?.xdt_shortcode_media;
  if (!raw) throw new InstagramExtractionError("no_data");

  return normalizePost(raw); // map raw → InstagramPost
}
```

**Critical:** All four env vars (`INSTAGRAM_GRAPHQL_DOC_ID`, `INSTAGRAM_APP_ID`, `INSTAGRAM_LSD_TOKEN`, `INSTAGRAM_USER_AGENT`) must be configurable without a code deploy. The `doc_id` rotates every 2-4 weeks.

### Pattern 2: GraphQL Response Normalization

**What:** The raw `xdt_shortcode_media` object must be mapped to typed `InstagramPost` and validated with Zod.

**Response structure (confirmed working, January 2025):**

```typescript
// lib/instagram/types.ts

export interface InstagramPost {
  shortcode: string;
  type: "image" | "video" | "carousel";
  username: string;
  timestamp: number;          // Unix timestamp (taken_at field)
  width: number;
  height: number;
  items: MediaItem[];         // Single item for photo/video, multiple for carousel
}

export interface MediaItem {
  type: "image" | "video";
  url: string;                // Highest-quality CDN URL (expires 1-3 hours)
  thumbnailUrl: string;       // For videos: thumbnail; for images: same as url
  width: number;
  height: number;
}
```

**GraphQL response field mapping:**

```
xdt_shortcode_media.__typename        → "GraphImage" | "GraphVideo" | "GraphSidecar"
xdt_shortcode_media.shortcode         → InstagramPost.shortcode
xdt_shortcode_media.owner.username    → InstagramPost.username
xdt_shortcode_media.taken_at          → InstagramPost.timestamp (Unix seconds, NOT present in GraphQL method)
xdt_shortcode_media.dimensions        → InstagramPost.width/height
xdt_shortcode_media.is_video          → boolean (use __typename "GraphVideo" to be safe)
xdt_shortcode_media.display_url       → MediaItem.url for photos (highest res thumbnail)
xdt_shortcode_media.display_resources → array of {src, config_width} — pick highest config_width
xdt_shortcode_media.video_url         → MediaItem.url for videos
xdt_shortcode_media.thumbnail_src     → MediaItem.thumbnailUrl for videos
xdt_shortcode_media.edge_sidecar_to_children.edges → carousel children array
  each edge.node.is_video             → child type
  each edge.node.display_url          → child image URL
  each edge.node.video_url            → child video URL
  each edge.node.thumbnail_src        → child video thumbnail
  each edge.node.dimensions           → child width/height
```

**Important gap:** The GraphQL method (`xdt_shortcode_media`) does NOT return `taken_at` (timestamp). The magic params method (`__a=1`) does return `taken_at`. If timestamp is required in Phase 1 (user said it's needed for Phase 3 file naming), investigate whether to add a fallback or use the magic params method alongside GraphQL. See Open Questions section.

**Zod validation example:**

```typescript
// Source: https://zod.dev/basics (v4 syntax)
import * as z from "zod";  // v4 import path (different from v3's "import { z } from 'zod'")

const MediaItemSchema = z.object({
  is_video: z.boolean(),
  display_url: z.string().url().optional(),
  video_url: z.string().url().optional(),
  thumbnail_src: z.string().url().optional(),
  dimensions: z.object({ width: z.number(), height: z.number() }),
});

const XdtShortcodeMediaSchema = z.object({
  __typename: z.enum(["GraphImage", "GraphVideo", "GraphSidecar"]),
  shortcode: z.string(),
  dimensions: z.object({ width: z.number(), height: z.number() }),
  display_url: z.string().url().optional(),
  display_resources: z.array(z.object({
    src: z.string().url(),
    config_width: z.number(),
    config_height: z.number(),
  })).optional(),
  video_url: z.string().url().optional(),
  thumbnail_src: z.string().url().optional(),
  is_video: z.boolean(),
  owner: z.object({ username: z.string() }),
  edge_sidecar_to_children: z.object({
    edges: z.array(z.object({ node: MediaItemSchema }))
  }).optional(),
});
```

### Pattern 3: In-Memory Sliding Window Rate Limiter

**What:** Module-scope Map tracking timestamps of recent requests per IP. Sliding window: keep only timestamps within the window, count them.
**When to use:** Phase 1 — user decided in-memory is sufficient. Works correctly under Fluid Compute (shared instance state).
**Why sliding window over fixed window:** Fixed window allows 2x the limit at window boundaries (10 requests at :59s + 10 at :00s = 20 in 2 seconds). Sliding window is strictly accurate.

```typescript
// lib/rate-limit.ts
// Source: Multiple community implementations (verified pattern)

interface RateLimitEntry {
  timestamps: number[];
}

// Module-scope Map: persists across requests in same Fluid Compute instance
// Resets on process restart (per user decision)
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  const windowMs = 60_000; // 1 minute
  for (const [ip, entry] of rateLimitStore) {
    const filtered = entry.timestamps.filter(t => now - t < windowMs);
    if (filtered.length === 0) {
      rateLimitStore.delete(ip);
    } else {
      entry.timestamps = filtered;
    }
  }
}, 5 * 60_000);

export function checkRateLimit(
  ip: string,
  limit: number = 12,           // 12 requests (within 10-15 range per user decision)
  windowMs: number = 60_000     // 1-minute window
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(ip) ?? { timestamps: [] };

  // Remove timestamps outside the window (sliding)
  entry.timestamps = entry.timestamps.filter(t => now - t < windowMs);

  if (entry.timestamps.length >= limit) {
    rateLimitStore.set(ip, entry);
    return { allowed: false, remaining: 0 };
  }

  entry.timestamps.push(now);
  rateLimitStore.set(ip, entry);
  return { allowed: true, remaining: limit - entry.timestamps.length };
}

export function extractIP(req: Request): string {
  // Vercel sets x-vercel-forwarded-for (more reliable than x-forwarded-for)
  // Fall back to x-forwarded-for for non-Vercel deployments
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
```

**Note on Fluid Compute and shared state:** With Fluid Compute enabled (default for new projects since April 2025), Vercel runs multiple requests in the same function instance concurrently. Module-scope state IS shared across concurrent requests on the same instance. This is why in-memory rate limiting works here. However, if traffic grows and Vercel scales to multiple instances, each has its own state — rate limits are per-instance, not globally accurate. This is acceptable for Phase 1.

### Pattern 4: Route Handler — Extract Endpoint

```typescript
// app/api/extract/route.ts
// Source: Next.js App Router documentation (https://nextjs.org/docs/app)

export const maxDuration = 30; // Vercel: allow up to 30s for Instagram fetch

export async function POST(req: Request) {
  const ip = extractIP(req);
  const { allowed } = checkRateLimit(ip);

  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait before trying again." },
      { status: 429 }
    );
  }

  let shortcode: string;
  try {
    const body = await req.json();
    shortcode = parseInstagramShortcode(body.url); // lib/instagram/parse-url.ts
    if (!shortcode) throw new Error("invalid");
  } catch {
    return Response.json({ error: "Invalid Instagram URL." }, { status: 400 });
  }

  try {
    const post = await extractInstagramPost(shortcode);
    return Response.json(post);
  } catch (err) {
    if (err instanceof InstagramExtractionError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: "Failed to fetch post." }, { status: 502 });
  }
}
```

### Pattern 5: Route Handler — Download Proxy (Streaming)

**What:** Fetch from Instagram CDN and pipe stream directly to client. Never buffer.
**Why critical:** Vercel has a **4.5MB response body limit**. Instagram videos are commonly 10-100MB. Buffering with `.arrayBuffer()` → 413 error. Streaming with `new Response(upstream.body, ...)` bypasses the buffering limit.
**Confirmed:** This is the standard fetch-pipe-to-Response pattern; `upstream.body` is already a Web `ReadableStream` compatible with the `Response` constructor.

```typescript
// app/api/download/route.ts
// Source: https://www.ericburel.tech/blog/nextjs-stream-files (verified streaming pattern)
// Source: Vercel Functions docs (https://vercel.com/docs/functions/limitations)

export const maxDuration = 300; // 5 minutes — Fluid Compute Hobby limit; sufficient for any video

export async function GET(req: Request) {
  const ip = extractIP(req);
  const { allowed } = checkRateLimit(ip);

  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait before trying again." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const mediaUrl = searchParams.get("url");
  const shortcode = searchParams.get("shortcode") ?? "media";
  const ext = searchParams.get("ext") ?? "jpg";

  // SECURITY: validate domain before proxying (SSRF prevention)
  if (!mediaUrl || !isInstagramCdnUrl(mediaUrl)) {
    return Response.json({ error: "Invalid media URL." }, { status: 400 });
  }

  const upstream = await fetch(mediaUrl, {
    headers: {
      "Referer": "https://www.instagram.com/",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });

  if (!upstream.ok) {
    return Response.json({ error: "Failed to fetch media." }, { status: 502 });
  }

  // KEY: pass upstream.body (ReadableStream) directly — no buffering
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${shortcode}.${ext}"`,
      "Cache-Control": "no-store",
      // Forward Content-Length if available (allows browser progress bar)
      ...(upstream.headers.get("content-length")
        ? { "Content-Length": upstream.headers.get("content-length")! }
        : {}),
    },
  });
}

function isInstagramCdnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.endsWith(".cdninstagram.com") ||
      parsed.hostname.endsWith(".fbcdn.net") ||
      parsed.hostname === "instagram.com" ||
      parsed.hostname === "www.instagram.com"
    );
  } catch {
    return false;
  }
}
```

### Pattern 6: URL → Shortcode Parsing

```typescript
// lib/instagram/parse-url.ts
// Source: Confirmed from ahmedrangel/instagram-media-scraper + regex community sources

export function parseInstagramShortcode(input: string): string | null {
  // Handle common URL formats:
  // https://www.instagram.com/p/CxYz123/
  // https://www.instagram.com/reel/CxYz123/
  // https://www.instagram.com/tv/CxYz123/
  // https://www.instagram.com/username/p/CxYz123/  (user-prefixed)
  // With or without trailing slash, with or without query params, with or without https://
  const regex = /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels|reel|tv|stories)\/([A-Za-z0-9_-]+)/;
  const match = input.match(regex);
  return match?.[2] ?? null;
}
```

### Anti-Patterns to Avoid

- **Buffering the download response:** `const buffer = await upstream.arrayBuffer()` → hits 4.5MB Vercel limit for any video. Use `new Response(upstream.body, ...)` instead.
- **Client-side Instagram API calls:** Instagram's CORS policy blocks all browser-origin requests to their GraphQL endpoint. All calls must happen server-side.
- **Hardcoding `doc_id` in source code:** Store as `INSTAGRAM_GRAPHQL_DOC_ID` env var. Instagram rotates it every 2-4 weeks. Env var update = no code deploy.
- **Defining rate limit Map inside the handler:** Map must be module-scope (outside handler) to persist across requests. Inside handler = fresh Map per request = no rate limiting.
- **Proxying arbitrary URLs:** The `/api/download` endpoint must validate that the `url` param matches Instagram CDN domains before fetching. Without this, it becomes an open SSRF proxy.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Instagram response validation | Manual field existence checks | Zod v4 `safeParse` | Handles nested optionals, type coercion, missing fields, error reporting without tedious null checks |
| URL validation | Custom regex everywhere | Zod `.url()` + `parseInstagramShortcode()` | Combines URL validity with Instagram-specific pattern in one place |
| Streaming proxy | Custom chunk-by-chunk copy | `new Response(upstream.body, headers)` | Web Streams are already compatible; piping handles backpressure automatically |
| Rate limit cleanup | Manual timeout-based cleanup | `setInterval` cleanup loop | Prevents unbounded Map growth; simpler than TTL per entry |

**Key insight:** The two hardest parts of this phase (streaming proxy, runtime validation) have first-class solutions built into the platform (Web Streams) or a dedicated library (Zod). The in-memory rate limiter is simple enough to write by hand in ~30 lines and is preferable to a dependency.

---

## Common Pitfalls

### Pitfall 1: `doc_id` Rotation Breaking Extraction Silently

**What goes wrong:** Instagram updates `doc_id` every 2-4 weeks. The endpoint returns 400 or empty `data` without a clear error. The app silently returns failures.
**Why it happens:** `doc_id` is an internal query identifier — Instagram changes it as an anti-scraping measure.
**How to avoid:** Store `doc_id` in `INSTAGRAM_GRAPHQL_DOC_ID` env var from day one. Never hardcode. Check `ahmedrangel/instagram-media-scraper` on GitHub immediately before starting implementation to get the current value. Add explicit error handling: if `json.data.xdt_shortcode_media` is null/undefined, throw with `error: "instagram_api_changed"` — a signal to update the env var.
**Warning signs:** All posts start returning errors simultaneously. HTTP 400 from Instagram's endpoint. `json.data` is present but `xdt_shortcode_media` is null.

### Pitfall 2: Missing Required Headers Causing 400 or Empty Responses

**What goes wrong:** Omitting `X-FB-LSD`, `X-ASBD-ID`, or `Sec-Fetch-Site` headers causes Instagram to return 400 or an empty data response without explanation.
**Why it happens:** Instagram validates multiple headers as part of its anti-scraping checks.
**How to avoid:** Use the exact headers from the confirmed working scraper:
- `User-Agent`: browser-like string
- `Content-Type`: `application/x-www-form-urlencoded`
- `X-IG-App-ID`: `936619743392459` (stable, the web app identifier)
- `X-FB-LSD`: same value as the `lsd` query parameter (e.g., `AVqbxe3J_YA`)
- `X-ASBD-ID`: `129477`
- `Sec-Fetch-Site`: `same-origin`
**Warning signs:** Response is HTTP 200 but body is `{"data": null}` or `{"status": "fail"}`.

### Pitfall 3: Vercel Fluid Compute vs. Traditional Serverless Rate Limiter Behavior

**What goes wrong:** Developer reads old advice ("in-memory rate limiting doesn't work on Vercel") and uses Upstash Redis unnecessarily, or conversely, developer uses in-memory but deploys without Fluid Compute enabled and gets per-cold-start state reset.
**Why it happens:** Fluid Compute changes the execution model: multiple requests share one instance. But it's only the default for new projects created after April 23, 2025. Older projects need to opt in.
**How to avoid:** Confirm Fluid Compute is enabled in Vercel project settings. For new projects (this one), it should be enabled by default. Test the rate limiter by making rapid requests to verify it fires.
**Warning signs:** Rate limit never fires even with 30 requests in a minute. Alternatively: rate limit fires on first request (Map reset per cold start).

### Pitfall 4: `timestamp` Not Available in GraphQL Method

**What goes wrong:** The `xdt_shortcode_media` response from the GraphQL method does NOT include `taken_at` (the post timestamp). The user's decision requires capturing username AND timestamp in Phase 1.
**Why it happens:** The GraphQL method returns a subset of post fields compared to the magic params (`__a=1`) method which returns the full post object including `taken_at`.
**How to avoid:** Two options: (1) Switch to the magic params method which requires `ds_user_id` + `sessionid` cookies but returns full post data including `taken_at` — this means storing your own cookie, which has account risk; (2) Extract the timestamp from the CDN URL itself — Instagram CDN URLs contain a timestamp-like component; (3) Accept the absence and only capture what's available. See Open Questions.
**Warning signs:** `items.taken_at` is undefined when parsing GraphQL response.

### Pitfall 5: In-Memory Map Grows Without Bound Under Load

**What goes wrong:** The rate limit Map accumulates IP entries indefinitely. Under moderate traffic, memory grows until the process restarts or the function runs out of memory.
**How to avoid:** Use the `setInterval` cleanup loop (shown in Pattern 3) that purges expired entries every 5 minutes. Only remove entries where all timestamps are older than the window.
**Warning signs:** Memory usage grows consistently over hours/days without ever dropping.

---

## Code Examples

### Verified GraphQL Request (Confirmed Working, January 2025)

```typescript
// Source: https://github.com/ahmedrangel/instagram-media-scraper/blob/main/scraper_graphql.js
// This is the exact working implementation, translated to TypeScript

const graphqlUrl = new URL("https://www.instagram.com/api/graphql");
graphqlUrl.searchParams.set("variables", JSON.stringify({ shortcode: igId }));
graphqlUrl.searchParams.set("doc_id", "10015901848480474");
graphqlUrl.searchParams.set("lsd", "AVqbxe3J_YA");

const response = await fetch(graphqlUrl.toString(), {
  method: "POST",
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36",
    "Content-Type": "application/x-www-form-urlencoded",
    "X-IG-App-ID": "936619743392459",
    "X-FB-LSD": "AVqbxe3J_YA",
    "X-ASBD-ID": "129477",
    "Sec-Fetch-Site": "same-origin",
  },
});

const json = await response.json();
const items = json?.data?.xdt_shortcode_media;
// items.__typename: "GraphImage" | "GraphVideo" | "GraphSidecar"
// items.shortcode: string
// items.owner.username: string
// items.display_url: string (photo URL or video thumbnail)
// items.is_video: boolean
// items.video_url: string (video only)
// items.edge_sidecar_to_children.edges: array of carousel items
```

### Carousel Children Access

```typescript
// Source: ahmedrangel/instagram-media-scraper + scrapfly.io guide

// For GraphQL method:
const carouselChildren = items.edge_sidecar_to_children?.edges ?? [];
for (const { node } of carouselChildren) {
  const isVideo = node.is_video;
  const url = isVideo ? node.video_url : node.display_url;
  const thumbnail = node.thumbnail_src ?? node.display_url;
  const { width, height } = node.dimensions;
}

// For magic params method (includes taken_at):
const carouselMedia = items.carousel_media ?? [];
for (const item of carouselMedia) {
  const imageVersions = item.image_versions2?.candidates ?? [];
  const videoVersions = item.video_versions ?? [];
  // Pick highest quality: imageVersions[0] is largest
}
```

### Streaming Proxy (No Buffer)

```typescript
// Source: https://www.ericburel.tech/blog/nextjs-stream-files
// "fetch response body is already a ReadableStream compatible with Response constructor"

const upstream = await fetch(cdnUrl, {
  headers: { "Referer": "https://www.instagram.com/" }
});

// DO NOT: const buffer = await upstream.arrayBuffer() → hits 4.5MB limit
// DO: pass upstream.body directly
return new Response(upstream.body, {
  headers: {
    "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
    "Content-Disposition": `attachment; filename="${shortcode}.${ext}"`,
    "Cache-Control": "no-store",
  },
});
```

### maxDuration Route Config

```typescript
// Source: https://vercel.com/docs/functions/configuring-functions/duration
// Applies at the file/route level in Next.js App Router

// app/api/download/route.ts
export const maxDuration = 300; // Hobby Fluid Compute max

// app/api/extract/route.ts
export const maxDuration = 30; // More than enough for GraphQL fetch
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Vercel Hobby 10s timeout | Fluid Compute: 300s default for Hobby | April 23, 2025 (default enabled) | Eliminates timeout concern for video downloads; streaming still required for 4.5MB body limit |
| In-memory rate limiting "broken on Vercel serverless" | Works under Fluid Compute (shared instance) | April 2025 | User's decision for in-memory is fully viable |
| Instagram oEmbed for media URLs | Deprecated — use private GraphQL | April 2025 | oEmbed no longer returns downloadable URLs |
| `?__a=1` without cookies | `?__a=1` requires auth cookies now | Unknown (sometime in 2024-2025) | GraphQL method is now the auth-free approach |
| `import { z } from "zod"` | `import * as z from "zod"` | Zod v4, July 2025 | Breaking change in import path for v4 |

**Deprecated/outdated:**
- Instagram oEmbed: deprecated April 2025, no longer returns media URLs
- `npm install insta-scraper` (or any Instagram npm scraper): all are 4-9 years abandoned
- The 10-second Vercel Hobby timeout concern: addressed by Fluid Compute (default since April 2025)

---

## Open Questions

1. **`taken_at` timestamp availability in GraphQL method**
   - What we know: The GraphQL method (`api/graphql` + `doc_id`) returns `xdt_shortcode_media` which includes `owner.username` but does NOT include `taken_at` (post timestamp). The magic params method (`?__a=1&__d=dis`) returns `taken_at` but requires auth cookies.
   - What's unclear: Whether a timestamp can be extracted from the CDN URL signature, or whether there's a timestamp-like field elsewhere in the GraphQL response.
   - Recommendation: During implementation, check the full GraphQL response body for any timestamp-like field. If none, consider adding a two-step extraction: GraphQL for media URLs + a lightweight page scrape or magic params for timestamp. Alternatively, defer timestamp to Phase 3 since file naming is Phase 3's concern — Phase 1 only needs to prove extraction works. The user's Phase 1 decision says "also capture username and post timestamp — needed by Phase 3."
   - **Action:** Implement GraphQL method first. If `taken_at` is missing, check the raw response for any timestamp field. If absent, note this in the implementation and plan for Phase 3 to use the magic params method (which returns `taken_at`) or extract the date from CDN URL patterns.

2. **Current `doc_id` value validity**
   - What we know: `10015901848480474` was confirmed working in January 2025. It may have rotated since.
   - What's unclear: The exact current value (it rotates every 2-4 weeks).
   - Recommendation: Before writing any extraction code, check the latest commit to `ahmedrangel/instagram-media-scraper` on GitHub — the `scraper_graphql.js` file will show the current `doc_id`. Treat the value in this research as a reference only.

3. **Fluid Compute and in-memory rate limiter accuracy**
   - What we know: Fluid Compute allows in-memory state to persist across concurrent requests on the same instance. However, if Vercel scales to multiple instances, each has independent state.
   - What's unclear: At what traffic level Vercel scales to multiple instances.
   - Recommendation: Accept per-instance rate limiting for Phase 1 (the user explicitly approved in-memory state). Document that this is a Phase 4 scaling concern.

4. **Vercel deployment vs. `localhost` parity for streaming**
   - What we know: `maxDuration` is a Vercel-only config; local dev has no timeout.
   - What's unclear: Whether Vercel streams the response body incrementally or buffers until the function completes.
   - Recommendation: Test the streaming download with a 50MB+ video on Vercel immediately after Phase 1 deployment. The success criteria (#5 in phase definition) requires this validation.

---

## Sources

### Primary (HIGH confidence)
- [Vercel Functions Limitations](https://vercel.com/docs/functions/limitations) — 4.5MB response body limit confirmed, Fluid Compute maxDuration table
- [Vercel Fluid Compute docs](https://vercel.com/docs/fluid-compute) — Default enabled April 23, 2025; Hobby 300s max; in-function concurrency
- [Vercel maxDuration configuration](https://vercel.com/docs/functions/configuring-functions/duration) — `export const maxDuration` in route.ts syntax confirmed
- [Next.js App Router docs](https://nextjs.org/docs/app) — Route handler patterns, `Response` object, route segment config
- [Zod v4 docs](https://zod.dev/v4) — `import * as z from "zod"` syntax, v4 breaking changes, 6.5x faster safeParse

### Secondary (MEDIUM confidence)
- [ahmedrangel/instagram-media-scraper](https://github.com/ahmedrangel/instagram-media-scraper) — Confirmed working GraphQL method, exact headers, `doc_id` value, response structure (January 2025 working commit)
- [scrapfly.io: How to Scrape Instagram in 2026](https://scrapfly.io/blog/posts/how-to-scrape-instagram) — `doc_id` rotation schedule, required headers, response field names
- [ericburel.tech: Stream files from Next.js Route Handlers](https://www.ericburel.tech/blog/nextjs-stream-files) — `new Response(upstream.body, headers)` streaming pattern
- [GitHub discussion: x-forwarded-for in App Router](https://github.com/vercel/next.js/discussions/55037) — IP extraction patterns; `x-vercel-forwarded-for` header
- [Vercel changelog: Fluid compute higher limits](https://vercel.com/changelog/higher-defaults-and-limits-for-vercel-functions-running-fluid-compute) — Timeline confirmation

### Tertiary (LOW confidence — needs validation at implementation time)
- Current `doc_id` value `10015901848480474` — confirmed January 2025; may have rotated; verify at implementation time at `ahmedrangel/instagram-media-scraper` before writing any code
- `taken_at` field availability in GraphQL method — research indicates it may not be present; needs empirical verification on live endpoint
- Instagram CDN `Referer` header strict enforcement — multiple sources confirm it's required; exact enforcement behavior not definitively confirmed

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Next.js 16, Zod v4, native fetch all confirmed against official docs
- Architecture: MEDIUM — streaming proxy pattern confirmed; extraction isolation pattern confirmed; GraphQL endpoint confirmed working January 2025
- Rate limiting: HIGH — in-memory Map pattern confirmed; Fluid Compute behavior confirmed from official Vercel docs
- Deployment (Vercel timeout): HIGH — Fluid Compute 300s Hobby confirmed from official Vercel docs (major update from previous research)
- Instagram extraction: MEDIUM for pattern, LOW for exact `doc_id` value — rotates every 2-4 weeks

**Research date:** 2026-02-25
**Valid until:** 2026-03-11 (2 weeks — `doc_id` rotation schedule means extraction details may be stale sooner)
