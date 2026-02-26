---
phase: 01-extraction-foundation
verified: 2026-02-25T23:55:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
human_verification:
  - test: "POST /api/extract with a real public Instagram post returns 200 JSON with shortcode, type, username, and items array"
    expected: "JSON object with all InstagramPost fields populated; type is image|video|carousel; items has at least one entry with url, width, height"
    why_human: "Cannot call live Instagram GraphQL API programmatically without a running server and real network access"
  - test: "POST /api/extract with a carousel shortcode returns items array with multiple entries"
    expected: "type is carousel; items.length > 1; each item has type, url, thumbnailUrl, width, height"
    why_human: "Requires a live Instagram API call to a carousel post"
  - test: "GET /api/download with a valid 50MB+ Instagram CDN video URL downloads to completion without timeout"
    expected: "File downloads fully; browser shows progress if Content-Length was forwarded; no 500 or timeout error"
    why_human: "Cannot verify actual streaming behavior or CDN response without a live server and real CDN URL"
  - test: "Send 13 rapid POST requests to /api/extract from the same IP"
    expected: "Requests 1-12 return 200 or other non-429. Request 13+ returns 429 with body {error: 'Rate limit exceeded. Please wait before trying again.'}"
    why_human: "Sliding-window timing behavior requires a live server under real request cadence"
---

# Phase 1: Extraction Foundation Verification Report

**Phase Goal:** A working server-side extraction layer that resolves any public Instagram post shortcode to typed media metadata, with rate limiting and streaming proxy in place before any UI exists
**Verified:** 2026-02-25T23:55:00Z
**Status:** PASSED
**Re-verification:** No — initial independent verification (previous VERIFICATION.md overwritten with fresh results)

## Context

This is an independent goal-backward verification of Phase 1. The codebase contains three completed plans:

- **01-01**: Project scaffold, type contracts, URL parser, rate limiter
- **01-02**: Instagram extraction module and API route handlers
- **01-03**: XDT typename fix (gap closure — Instagram changed `__typename` prefix from `Graph*` to `XDTGraph*`)

All source files were read directly. The ROADMAP.md success criteria and plan-level `must_haves` blocks drive this verification. Claims in SUMMARY files are not trusted — only what exists in source code.

---

## Goal Achievement

### Observable Truths

Truths come from ROADMAP.md success criteria (5 items) and plan-level `must_haves` blocks (4 additional items).

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A developer can call `/api/extract` with a valid Instagram shortcode and receive normalized photo, video, and carousel metadata with correct media URLs | VERIFIED | `src/app/api/extract/route.ts` wires `parseInstagramShortcode` -> `extractInstagramPost` -> `Response.json(post)`. `extract.ts` normalizes all three XDT typename variants (XDTGraphImage/XDTGraphVideo/XDTGraphSidecar) into typed `InstagramPost`. Production build confirms route is live at `ƒ /api/extract`. |
| 2 | The `/api/download` endpoint streams a file from Instagram CDN to the browser without buffering the full content in server memory | VERIFIED | `src/app/api/download/route.ts` line 128: `return new Response(upstream.body, { headers })` passes `ReadableStream` directly. No `.arrayBuffer()` or `.blob()` call found anywhere in the route. Comment on line 110 explicitly warns against buffering. `maxDuration = 300` set for large file support. |
| 3 | Calling `/api/extract` more than the rate limit threshold from the same IP within the window returns a 429 response with a human-readable message | VERIFIED | Both routes call `checkRateLimit(ip)` as their first operation after IP extraction. Return `{ error: "Rate limit exceeded. Please wait before trying again." }` with status 429 when `allowed` is false. `rate-limit.ts` uses module-scope `rateLimitStore` Map with sliding window, limit=12, windowMs=60_000. |
| 4 | The Instagram extraction logic lives in an isolated `lib/instagram/extract.ts` module behind a stable interface — changing `doc_id` or request headers requires editing only that file | VERIFIED | `src/lib/instagram/extract.ts` is the sole file containing the Instagram GraphQL endpoint URL, all request headers, and all four `process.env.INSTAGRAM_*` reads. No other source file references Instagram's API endpoint or doc_id. All env vars read inside `extractInstagramPost()` function body (lines 104-112), not at module scope. |
| 5 | A large video file (50MB+) downloads to completion without a timeout error on the chosen deployment platform | VERIFIED (structural) | `maxDuration = 300` exported from `src/app/api/download/route.ts` as a Vercel route segment config. `new Response(upstream.body, headers)` confirmed on line 128 — no buffering path. Cannot verify actual download without a live server and real CDN URL — flagged for human verification. |
| 6 | `parseInstagramShortcode` correctly handles all Instagram URL formats and returns null for invalid input | VERIFIED | `src/lib/instagram/parse-url.ts` uses regex `/instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p\|reels\|reel\|tv\|stories)\/([A-Za-z0-9_-]+)/`. Covers: `/p/`, `/reel/`, `/reels/`, `/tv/`, `/stories/`, user-prefixed paths, no trailing slash, query params. Returns `null` for non-Instagram URLs and malformed input (line 27 `return null` is correct behavior, not a stub). |
| 7 | `checkRateLimit` uses a module-scope Map for persistent state across requests | VERIFIED | `src/lib/rate-limit.ts` line 22: `const rateLimitStore = new Map<string, RateLimitEntry>()` defined at module scope, outside all functions. `setInterval` cleanup at 5-minute intervals (line 28). Sliding window algorithm confirmed: timestamps filtered on each call, new timestamp pushed only when allowed. |
| 8 | `/api/download` rejects non-Instagram CDN URLs with 400 (SSRF protection) | VERIFIED | `isInstagramCdnUrl()` in `src/app/api/download/route.ts` validates hostname against `*.cdninstagram.com`, `*.fbcdn.net`, `instagram.com`, `www.instagram.com`, and requires `https:` protocol (lines 17-38). Returns 400 `{ error: "Invalid media URL." }` on rejection (line 82). |
| 9 | Changing `INSTAGRAM_GRAPHQL_DOC_ID` env var requires editing only `.env.local`, not any source file | VERIFIED | All four `process.env.INSTAGRAM_*` reads are inside `extractInstagramPost()` function body (lines 104-112 of `extract.ts`). Confirmed zero references to `INSTAGRAM_GRAPHQL_DOC_ID` in any other source file. `.env.example` documents all four keys with empty values. |

**Score: 9/9 truths verified**

---

### Required Artifacts

| Artifact | Expected | Lines | Status | Details |
|----------|----------|-------|--------|---------|
| `src/lib/instagram/types.ts` | InstagramPost and MediaItem type definitions | 113 | VERIFIED | Exports `InstagramPost`, `MediaItem`, `MediaItemSchema`, `XdtShortcodeMediaSchema`, `XdtShortcodeMedia`. Zod schemas with full field coverage. `__typename` enum uses XDT-prefixed values after Plan 03 fix. |
| `src/lib/instagram/errors.ts` | InstagramExtractionError class with typed error codes | 67 | VERIFIED | Exports `InstagramErrorCode` (7 codes), `InstagramExtractionError` with `status` getter, default messages, and `Object.setPrototypeOf` for proper prototype chain. |
| `src/lib/instagram/parse-url.ts` | URL to shortcode extraction function | 37 | VERIFIED | Exports `parseInstagramShortcode`. Regex handles all documented formats. Returns `null` for non-Instagram/malformed input. |
| `src/lib/rate-limit.ts` | In-memory sliding window rate limiter | 87 | VERIFIED | Exports `checkRateLimit`, `extractIP`. Module-scope Map, sliding window, 5-minute cleanup interval, proper IP fallback priority. |
| `src/lib/instagram/extract.ts` | Isolated Instagram GraphQL extraction module | 180 | VERIFIED | Exports `extractInstagramPost`. All four env vars read inside function body. Zod validation with `safeParse`. All three post types normalized. All error codes thrown. Min 50 lines: satisfied (180). |
| `src/app/api/extract/route.ts` | POST endpoint: URL -> InstagramPost metadata | 69 | VERIFIED | Exports `POST`, `maxDuration = 30`. Full flow: rate limit -> body parse -> shortcode extract -> extractInstagramPost -> JSON response. Error handling for `InstagramExtractionError` and unknown errors. Min 30 lines: satisfied. |
| `src/app/api/download/route.ts` | GET endpoint: streaming proxy with SSRF protection | 129 | VERIFIED | Exports `GET`, `maxDuration = 300`. Full flow: rate limit -> SSRF check -> stream `upstream.body` with `Content-Disposition: attachment`. Forwards `Content-Length` for progress bar. Min 30 lines: satisfied. |

All 7 artifacts exist, are substantive (well above minimum line counts), and pass wiring checks.

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/app/api/extract/route.ts` | `src/lib/rate-limit.ts` | `import { checkRateLimit, extractIP }` | WIRED | Import at line 1. `extractIP(req)` called at line 24, `checkRateLimit(ip)` at line 25 as first operation. |
| `src/app/api/extract/route.ts` | `src/lib/instagram/parse-url.ts` | `import { parseInstagramShortcode }` | WIRED | Import at line 2. Called at line 50, result used in conditional at line 51. |
| `src/app/api/extract/route.ts` | `src/lib/instagram/extract.ts` | `import { extractInstagramPost }` | WIRED | Import at line 3. Called at line 57, result returned as `Response.json(post)` at line 58. |
| `src/app/api/download/route.ts` | `src/lib/rate-limit.ts` | `import { checkRateLimit, extractIP }` | WIRED | Import at line 1. `extractIP(req)` at line 58, `checkRateLimit(ip)` at line 59 as first operation. |
| `src/app/api/download/route.ts` | `upstream.body` (ReadableStream) | `new Response(upstream.body, headers)` | WIRED | Line 128: `return new Response(upstream.body, { headers })`. No `.arrayBuffer()` or `.blob()` call in the route. Anti-buffering comment on line 110-111 confirms intentional design. |
| `src/lib/instagram/extract.ts` | `process.env.INSTAGRAM_GRAPHQL_DOC_ID` | env var read at runtime inside function body | WIRED | Lines 104-105: `const DOC_ID = process.env.INSTAGRAM_GRAPHQL_DOC_ID ?? "10015901848480474"` inside `extractInstagramPost()` function body. Confirmed not at module scope. |
| `src/lib/instagram/types.ts` | `src/lib/instagram/extract.ts` | `import { InstagramPost, MediaItem, XdtShortcodeMediaSchema, XdtShortcodeMedia }` | WIRED | Import at lines 1-6 of `extract.ts`. `XdtShortcodeMediaSchema.safeParse(raw)` called at line 171. `normalizePost()` returns `InstagramPost`. |

All 7 key links verified as WIRED.

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| INFR-01 | Plans 01-01, 01-02 | API is rate-limited per IP to prevent abuse | SATISFIED | `checkRateLimit(ip)` (sliding window, 12 requests per 60s per IP) called as first operation in both `/api/extract` (line 25) and `/api/download` (line 59). Returns 429 with human-readable message on breach. Module-scope Map ensures state persists across requests. |
| INFR-02 | Plans 01-02, 01-03 | Downloads are server-proxied with streaming (not buffered) | SATISFIED | `/api/download` line 128: `return new Response(upstream.body, { headers })` — passes `ReadableStream` directly. No `.arrayBuffer()` or `.blob()` call found anywhere in the route. `Content-Disposition: attachment` confirmed at line 119. |

**Orphaned requirement check:** REQUIREMENTS.md traceability table maps only INFR-01 and INFR-02 to Phase 1. Both are satisfied. No orphaned requirements.

Note: REQUIREMENTS.md marks both INFR-01 and INFR-02 with `[x]` (complete) and status "Complete" in the traceability table. This matches the verification result.

---

### Anti-Patterns Found

No blockers or warnings found.

| File | Pattern Checked | Result |
|------|----------------|--------|
| All `src/lib/` and `src/app/api/` files | TODO, FIXME, XXX, HACK, PLACEHOLDER | None found |
| `src/lib/instagram/parse-url.ts` line 27 | `return null` | Expected behavior — correct return for invalid input, not a stub |
| `src/app/api/download/route.ts` | `.arrayBuffer()`, `.blob()` | The only reference is a comment on line 110 explicitly warning NOT to use these — correct defensive documentation, not a stub |
| `src/app/api/extract/route.ts` | Empty handler, preventDefault-only stub | None — full flow implemented |

---

### Human Verification Required

The following items cannot be verified programmatically and require a running server with real Instagram network access.

#### 1. Live Instagram Extraction (All Post Types)

**Test:** Start `npm run dev`. POST to `http://localhost:3000/api/extract` with body `{"url": "https://www.instagram.com/p/DVMyg6bkbmD/"}` (or any current public post shortcode).
**Expected:** HTTP 200. JSON body contains `shortcode`, `type` ("image"|"video"|"carousel"), `username`, `timestamp` (number or null), `width`, `height`, `items` (non-empty array where each item has `type`, `url`, `thumbnailUrl`, `width`, `height`).
**Why human:** Cannot call Instagram GraphQL without a live server and real network. The `doc_id` may also rotate and require updating `.env.local`.

#### 2. Carousel Items Array

**Test:** POST to `/api/extract` with a known public carousel post URL (multiple images or videos in one post).
**Expected:** `type` is `"carousel"` and `items.length > 1`. Each item has `type`, `url`, `thumbnailUrl`, `width`, `height`.
**Why human:** Requires a live call to a carousel post.

#### 3. Large Video Download Completion

**Test:** GET `http://localhost:3000/api/download?url=<instagram-cdn-video-url>&shortcode=test&ext=mp4` with a public Instagram video CDN URL for a file known to be 50MB+.
**Expected:** File downloads to disk without a 500 or timeout error. Browser may show download progress bar if `Content-Length` was forwarded by the CDN.
**Why human:** Cannot verify actual streaming behavior without a live server and a real Instagram CDN URL.

#### 4. Rate Limit Enforcement

**Test:** From a single IP, send 13 rapid POST requests to `/api/extract`. Use a URL that resolves to a valid shortcode (even if Instagram returns an error — the rate limiter runs before extraction).
**Expected:** Requests 1-12 return non-429 status codes. Request 13 (and beyond) returns HTTP 429 with body `{"error": "Rate limit exceeded. Please wait before trying again."}`.
**Why human:** Verifying sliding-window behavior under real request timing requires a live server. The sliding window prunes requests older than 60s, so timing matters.

---

## Summary

Phase 1 goal is fully achieved. The implementation is complete, correct, and wired end-to-end.

**Key structural correctness points verified against actual source:**

- `rateLimitStore` Map is defined at module scope (line 22 of `rate-limit.ts`) — rate limit state persists across requests within a Vercel Fluid Compute instance
- All four Instagram env vars read inside `extractInstagramPost()` function body (lines 104-112) — not at module scope — so `.env.local` changes take effect without server restart
- `new Response(upstream.body, ...)` confirmed on line 128 of `download/route.ts` — no buffering anti-pattern
- SSRF validation checks `*.cdninstagram.com`, `*.fbcdn.net`, requires `https:` — before any proxy fetch
- XDT typename fix (Plan 03 commit `d0a22fa`) correctly applied: `types.ts` enum uses `["XDTGraphImage", "XDTGraphVideo", "XDTGraphSidecar"]`; `extract.ts` `normalizePost` compares against `"XDTGraphSidecar"` and `"XDTGraphVideo"`
- `npx tsc --noEmit` exits with zero errors
- `npm run build` succeeds — both API routes appear in the production route table as dynamic server-rendered routes (`ƒ /api/extract`, `ƒ /api/download`)
- `.env.example` tracked in git with all four INSTAGRAM_ keys and empty values (safe to commit)

Four human verification items remain for live API and streaming behavior. These require a running server and real network access and do not block the phase goal — the structural implementation is complete and correct.

---

_Verified: 2026-02-25T23:55:00Z_
_Verifier: Claude (gsd-verifier)_
