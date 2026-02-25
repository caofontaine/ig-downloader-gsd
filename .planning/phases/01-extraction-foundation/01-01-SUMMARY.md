---
phase: 01-extraction-foundation
plan: 01
subsystem: foundation
tags: [scaffold, types, rate-limiting, url-parsing, zod, nextjs]
dependency_graph:
  requires: []
  provides:
    - "Next.js 16 project with TypeScript and Tailwind"
    - "InstagramPost and MediaItem type interfaces"
    - "Zod schemas for GraphQL response validation"
    - "InstagramExtractionError with typed error codes"
    - "parseInstagramShortcode for all Instagram URL formats"
    - "checkRateLimit and extractIP for in-memory rate limiting"
  affects:
    - "Plan 02 imports types.ts, errors.ts, parse-url.ts, rate-limit.ts"
tech_stack:
  added:
    - "Next.js 16.1.6 (App Router, TypeScript, Tailwind v4, ESLint, turbopack)"
    - "React 19.2.3"
    - "Zod 4.3.6 (import * as z from 'zod' syntax)"
    - "TypeScript 5.x (bundled)"
    - "Tailwind CSS 4.x"
  patterns:
    - "Sliding window rate limiter with module-scope Map (Fluid Compute compatible)"
    - "Zod schema-first validation for external API responses"
    - "Custom error class with error code → HTTP status mapping"
key_files:
  created:
    - path: "src/lib/instagram/types.ts"
      exports: ["InstagramPost", "MediaItem", "MediaItemSchema", "XdtShortcodeMediaSchema", "XdtShortcodeMedia"]
    - path: "src/lib/instagram/errors.ts"
      exports: ["InstagramErrorCode", "InstagramExtractionError"]
    - path: "src/lib/instagram/parse-url.ts"
      exports: ["parseInstagramShortcode"]
    - path: "src/lib/rate-limit.ts"
      exports: ["checkRateLimit", "extractIP"]
    - path: ".env.example"
      note: "Safe to commit — empty values for all four Instagram env vars"
    - path: "package.json"
      note: "Next.js 16.1.6, React 19, Zod 4.3.6, TypeScript 5.x"
  modified:
    - path: ".gitignore"
      note: "Added !.env.example exception to allow committing .env.example while keeping .env.local ignored"
decisions:
  - "Used temp directory scaffolding + rsync to work around create-next-app rejecting non-empty dirs"
  - "doc_id 10015901848480474 verified still current at ahmedrangel/instagram-media-scraper (Feb 2026)"
  - "timestamp field typed as number | null — GraphQL method does not return taken_at; null documented for Plan 02"
  - "Rate limit default: 12 req/min (within user-approved 10-15 range)"
  - "Used setPrototypeOf in InstagramExtractionError to ensure instanceof checks work in transpiled environments"
metrics:
  duration: "3 minutes"
  completed_date: "2026-02-25"
  tasks_completed: 2
  files_created: 7
  files_modified: 1
---

# Phase 1 Plan 1: Next.js Scaffold and Foundation Modules Summary

**One-liner:** Next.js 16 with App Router scaffolded; Zod-validated type contracts, sliding-window rate limiter, and Instagram URL parser ready for Plan 02 extraction module.

## What Was Built

### Task 1: Next.js 16 Scaffold

Scaffolded a Next.js 16.1.6 project with App Router, TypeScript, Tailwind CSS v4, ESLint, and turbopack via `create-next-app`. Because the project root already contained `.planning/` and `.claude/`, create-next-app refused to run in the directory — scaffolding was done in `/tmp` and rsynced over (see Deviations).

Installed Zod v4.3.6 as an explicit `dependencies` entry (it was present as a transitive dependency but not in `package.json`). Created `.env.local` with four Instagram env vars (using defaults verified against the reference scraper at implementation time). Created `.env.example` with empty values and updated `.gitignore` to explicitly allow `.env.example` while keeping `.env.local` ignored.

**Build verification:** `npm run build` succeeds with zero errors. Route table: `○ /` and `○ /_not-found`.

### Task 2: Foundation Modules

Four files created that form the stable contract for Plan 02:

**`src/lib/instagram/types.ts`**
- `InstagramPost` interface: shortcode, type, username, timestamp (null-capable), width, height, items
- `MediaItem` interface: type, url, thumbnailUrl, width, height
- `MediaItemSchema` (Zod): validates carousel child node or standalone item from raw GraphQL response
- `XdtShortcodeMediaSchema` (Zod): validates full `xdt_shortcode_media` object including `__typename` enum, owner, dimensions, all URL fields, and optional `taken_at` and `edge_sidecar_to_children`

**`src/lib/instagram/errors.ts`**
- `InstagramErrorCode` union type: 7 error codes covering all failure modes
- `InstagramExtractionError` extends Error: typed `code` field, `status` getter mapping codes to HTTP status codes (400/403/404/429/502), default human-readable messages, proper prototype chain setup

**`src/lib/instagram/parse-url.ts`**
- `parseInstagramShortcode(input)`: handles `p`, `reel`, `reels`, `tv`, `stories` path segments; user-prefixed URLs; trailing slash optional; query params ignored; returns null for non-Instagram URLs and malformed input

**`src/lib/rate-limit.ts`**
- Module-scope `rateLimitStore: Map<string, RateLimitEntry>` (persists across requests per Fluid Compute design)
- `checkRateLimit(ip, limit=12, windowMs=60_000)`: sliding window — prunes old timestamps, checks count, records new timestamp
- `extractIP(req)`: reads `x-vercel-forwarded-for` first, then `x-forwarded-for`, falls back to "unknown"
- `setInterval` cleanup every 5 minutes to prune stale entries

**TypeScript verification:** `npx tsc --noEmit` passes with zero errors.

## Verification Results

| Check | Result |
|-------|--------|
| `npm run build` | PASS — zero errors |
| `npx tsc --noEmit` | PASS — zero type errors |
| All 4 utility files exist | PASS |
| `.env.local` has all 4 vars | PASS |
| `.env.example` exists | PASS |
| `package.json` lists zod | PASS — v4.3.6 |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocker] Worked around create-next-app non-empty directory rejection**
- **Found during:** Task 1
- **Issue:** `create-next-app` exits with error when the target directory contains existing files (`.planning/`, `.claude/`). The plan assumed it would scaffold "around" existing files, but the tool does not support this.
- **Fix:** Scaffolded in `/tmp/ig-downloader-temp`, then rsynced all files (excluding `.git`) to the project root.
- **Files modified:** All scaffolded files were transferred correctly; no functionality lost.
- **Commit:** 70bb34e

**2. [Rule 2 - Missing critical functionality] Added !.env.example exception to .gitignore**
- **Found during:** Task 1
- **Issue:** create-next-app generates `.gitignore` with `.env*` which ignores all env files including `.env.example`. The plan requires `.env.example` to be committable.
- **Fix:** Added `!.env.example` after `.env*` in `.gitignore`.
- **Files modified:** `.gitignore`
- **Commit:** 70bb34e

## Key Decisions Made

| Decision | Rationale |
|----------|-----------|
| `timestamp: number \| null` | GraphQL method's `xdt_shortcode_media` does not return `taken_at`. Plan documented this as an open question; null typing defers resolution to Plan 02 extraction logic. |
| Rate limit: 12/min | Within user-approved 10-15 range. Middle value provides comfortable headroom without being too permissive. |
| `setPrototypeOf` in error class | Required for `instanceof InstagramExtractionError` to work correctly when TypeScript is transpiled to ES5/CommonJS in older build targets. |
| doc_id not updated | Cross-checked `ahmedrangel/instagram-media-scraper` at implementation time (Feb 2026) — `10015901848480474` is still the current value in the reference scraper. |

## Self-Check: PASSED

All created files exist. Both task commits (70bb34e, 53595bf) verified in git log.
