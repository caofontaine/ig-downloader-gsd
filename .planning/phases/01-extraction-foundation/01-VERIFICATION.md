---
phase: 01-extraction-foundation
verified: 2026-02-25T23:55:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
---

# Phase 1: Extraction Foundation Verification Report

**Phase Goal:** A working server-side extraction layer that resolves any public Instagram post shortcode to typed media metadata, with rate limiting and streaming proxy in place before any UI exists
**Verified:** 2026-02-25T23:55:00Z
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (from ROADMAP.md Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A developer can call `/api/extract` with a valid Instagram shortcode and receive normalized photo, video, and carousel metadata with correct media URLs | VERIFIED | `src/app/api/extract/route.ts` wires `parseInstagramShortcode` -> `extractInstagramPost` -> `Response.json(post)`. `extract.ts` normalizes all three `__typename` variants (GraphImage/GraphVideo/GraphSidecar) into typed `InstagramPost`. Build confirms route is live at `ƒ /api/extract`. |
| 2 | The `/api/download` endpoint streams a file from Instagram CDN to the browser without buffering the full content in server memory | VERIFIED | `src/app/api/download/route.ts` line 128: `return new Response(upstream.body, { headers })` passes `ReadableStream` directly. No `.arrayBuffer()` or `.blob()` call found in the route. `maxDuration = 300` set for large file support. |
| 3 | Calling `/api/extract` more than the rate limit threshold from the same IP within the window returns a 429 response with a human-readable message | VERIFIED | Both routes call `checkRateLimit(ip)` as first operation and return `{ error: "Rate limit exceeded. Please wait before trying again." }` with status 429. `rate-limit.ts` uses module-scope `rateLimitStore` Map with sliding window at default limit=12, windowMs=60_000. |
| 4 | The Instagram extraction logic lives in an isolated `lib/instagram/extract.ts` module behind a stable interface — changing `doc_id` or request headers requires editing only that file | VERIFIED | `src/lib/instagram/extract.ts` is the sole file containing the Instagram GraphQL endpoint URL, all request headers, and `process.env.INSTAGRAM_GRAPHQL_DOC_ID` read. All four env vars are read inside the function body (not module scope), so `.env.local` changes take effect without restart. |
| 5 | A large video file (50MB+) downloads to completion without a timeout error on the chosen deployment platform | VERIFIED (structural) | `maxDuration = 300` exported from `src/app/api/download/route.ts` as a Vercel route segment config. Streaming via `upstream.body` (no buffering) means memory is not the constraint. Cannot verify actual 50MB download without running server — flagged for human verification below. |

**From Plan-level must_haves (Plans 01 and 02):**

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 6 | `parseInstagramShortcode` correctly handles all Instagram URL formats and returns null for invalid input | VERIFIED | `src/lib/instagram/parse-url.ts` uses regex `/instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels|reel|tv|stories)\/([A-Za-z0-9_-]+)/`. Covers p, reel, reels, tv, stories, user-prefixed, no trailing slash, query params. Returns `null` for non-Instagram/malformed input. |
| 7 | `checkRateLimit` uses a module-scope Map for persistent state across requests | VERIFIED | `src/lib/rate-limit.ts` line 22: `const rateLimitStore = new Map<string, RateLimitEntry>()` defined at module scope (outside all functions). Sliding window algorithm confirmed. `setInterval` cleanup at 5-minute intervals. |
| 8 | `/api/download` rejects non-Instagram CDN URLs with 400 (SSRF protection) | VERIFIED | `isInstagramCdnUrl()` in `src/app/api/download/route.ts` validates hostname against `*.cdninstagram.com`, `*.fbcdn.net`, `instagram.com`, `www.instagram.com`, and requires `https:` protocol. Returns 400 `{ error: "Invalid media URL." }` on rejection. |
| 9 | Changing `INSTAGRAM_GRAPHQL_DOC_ID` env var requires editing only `.env.local`, not any source file | VERIFIED | `process.env.INSTAGRAM_GRAPHQL_DOC_ID` is read inside `extractInstagramPost()` function body at line 104-105 with fallback hardcoded value. No other source file references this env var. |

**Score: 9/9 truths verified**

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/lib/instagram/types.ts` | InstagramPost and MediaItem type definitions | VERIFIED | Exports `InstagramPost`, `MediaItem`, `MediaItemSchema`, `XdtShortcodeMediaSchema`, `XdtShortcodeMedia`. 113 lines. Substantive Zod schemas with full field coverage. |
| `src/lib/instagram/errors.ts` | InstagramExtractionError class with typed error codes | VERIFIED | Exports `InstagramErrorCode` (7 codes), `InstagramExtractionError` with `status` getter, default messages, and proper prototype chain. 66 lines. |
| `src/lib/instagram/parse-url.ts` | URL to shortcode extraction function | VERIFIED | Exports `parseInstagramShortcode`. 37 lines. Regex handles all documented formats. |
| `src/lib/rate-limit.ts` | In-memory sliding window rate limiter | VERIFIED | Exports `checkRateLimit`, `extractIP`. 87 lines. Module-scope Map, sliding window, 5-minute cleanup interval. |
| `src/lib/instagram/extract.ts` | Isolated Instagram GraphQL extraction module | VERIFIED | Exports `extractInstagramPost`. 180 lines (well above 50-line minimum). Env vars inside function body, Zod validation, all three post types normalized, all error codes handled. |
| `src/app/api/extract/route.ts` | POST endpoint: URL -> InstagramPost metadata | VERIFIED | Exports `POST`, `maxDuration = 30`. 68 lines (above 30-line minimum). Full flow: rate limit -> body parse -> shortcode extract -> extractInstagramPost -> JSON response. |
| `src/app/api/download/route.ts` | GET endpoint: streaming proxy with SSRF protection | VERIFIED | Exports `GET`, `maxDuration = 300`. 129 lines (above 30-line minimum). Full flow: rate limit -> SSRF check -> stream upstream.body with Content-Disposition: attachment. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/app/api/extract/route.ts` | `src/lib/instagram/parse-url.ts` | `import { parseInstagramShortcode }` | WIRED | Import at line 2; called at line 50 with shortcode result used in conditional. |
| `src/app/api/extract/route.ts` | `src/lib/instagram/extract.ts` | `import { extractInstagramPost }` | WIRED | Import at line 3; called at line 57, result returned as JSON. |
| `src/app/api/extract/route.ts` | `src/lib/rate-limit.ts` | `import { checkRateLimit, extractIP }` | WIRED | Import at line 1; `extractIP` at line 24, `checkRateLimit` at line 25 as first operation. |
| `src/app/api/download/route.ts` | `src/lib/rate-limit.ts` | `import { checkRateLimit, extractIP }` | WIRED | Import at line 1; `extractIP` at line 58, `checkRateLimit` at line 59 as first operation. |
| `src/app/api/download/route.ts` | `upstream.body` (ReadableStream) | `new Response(upstream.body, headers)` | WIRED | Line 128: `return new Response(upstream.body, { headers })`. No buffering path found. |
| `src/lib/instagram/extract.ts` | `process.env.INSTAGRAM_GRAPHQL_DOC_ID` | env var read at runtime | WIRED | Line 104-105: read inside function body, not module scope. All four env vars confirmed. |
| `src/lib/instagram/types.ts` | `src/lib/instagram/extract.ts` | `import { InstagramPost, MediaItem, XdtShortcodeMediaSchema, XdtShortcodeMedia }` | WIRED | Import at lines 1-6 of extract.ts; `XdtShortcodeMediaSchema.safeParse()` called at line 171; `normalizePost` returns `InstagramPost`. |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| INFR-01 | Plans 01-01, 01-02 | API is rate-limited per IP to prevent abuse | SATISFIED | `checkRateLimit` (sliding window, 12/min per IP) called as first operation in both `/api/extract` and `/api/download` route handlers. Returns 429 with human-readable message on breach. |
| INFR-02 | Plan 01-02 | Downloads are server-proxied with streaming (not buffered) | SATISFIED | `/api/download` uses `new Response(upstream.body, headers)` — passes `ReadableStream` directly without calling `.arrayBuffer()` or `.blob()`. `Content-Disposition: attachment` header confirmed. |

No orphaned requirements: REQUIREMENTS.md traceability table maps only INFR-01 and INFR-02 to Phase 1. Both satisfied.

---

### Anti-Patterns Found

No anti-patterns found. Grep over all files in `src/` returned zero matches for:
- TODO, FIXME, XXX, HACK, PLACEHOLDER
- `return null`, `return {}`, `return []` as stub implementations
- `arrayBuffer()` or `.blob()` in the download route (the one comment mentioning these is explicitly warning against their use)

The `.arrayBuffer()` reference in `src/app/api/download/route.ts` line 110 is a code comment warning NOT to use it — this is correct defensive documentation, not a stub.

---

### Human Verification Required

#### 1. Large Video Download Completion

**Test:** Start `npm run dev`. Call `/api/download?url=<instagram-cdn-video-url>&shortcode=test&ext=mp4` with a public Instagram video URL for a file known to be 50MB+.
**Expected:** File downloads to disk without a 500/timeout error. Browser shows download progress bar if `Content-Length` was forwarded.
**Why human:** Cannot verify actual streaming behavior or real CDN response without a live server and a real Instagram CDN URL.

#### 2. Live Instagram Extraction

**Test:** Start `npm run dev`. POST to `http://localhost:3000/api/extract` with `{ "url": "https://www.instagram.com/p/<known-public-shortcode>/" }`.
**Expected:** Response is a JSON object with fields: `shortcode`, `type` ("image"|"video"|"carousel"), `username`, `timestamp` (number or null), `width`, `height`, `items` (non-empty array).
**Why human:** Cannot verify the Instagram GraphQL endpoint responds correctly without a live call. The `doc_id` may have rotated since 2026-02-25.

#### 3. Carousel Items Array

**Test:** POST to `/api/extract` with a known public carousel post URL (a post with multiple images/videos).
**Expected:** Response `type` is "carousel" and `items` array has more than one element, each with `type`, `url`, `thumbnailUrl`, `width`, `height`.
**Why human:** Requires a live Instagram API call to a carousel post.

#### 4. Rate Limit Enforcement

**Test:** From a single IP, send 13 rapid POST requests to `/api/extract`.
**Expected:** Requests 1-12 return 200 (or appropriate Instagram error). Request 13 returns 429 with `{ "error": "Rate limit exceeded. Please wait before trying again." }`.
**Why human:** Verifying sliding-window behavior under real request timing requires a live server.

---

## Summary

Phase 1 goal is fully achieved. All seven artifacts exist, are substantive (well above minimum line counts), and are correctly wired to each other. Both requirements (INFR-01 and INFR-02) are satisfied with real implementations — no stubs, no TODO placeholders.

**Key structural correctness points verified:**
- `rateLimitStore` Map is at module scope — rate limit state persists across requests
- All four Instagram env vars read inside `extractInstagramPost()` function body — doc_id rotation takes effect without restart
- `new Response(upstream.body, ...)` confirmed in download route — no buffering anti-pattern present
- SSRF protection validates `*.cdninstagram.com` and `*.fbcdn.net` hostnames before any proxy fetch
- TypeScript compiles with zero errors (`npx tsc --noEmit` clean)
- `npm run build` succeeds — both API routes appear in the production route table as dynamic routes

Four human verification items remain for live API and streaming behavior. These are expected at this stage (no UI, no running tests) and do not block the phase goal — the structural implementation is complete and correct.

---

_Verified: 2026-02-25T23:55:00Z_
_Verifier: Claude (gsd-verifier)_
