# Project Research Summary

**Project:** Instagram Media Downloader
**Domain:** Instagram media downloader web application
**Researched:** 2026-02-25
**Confidence:** MEDIUM (framework stack HIGH; Instagram extraction approach LOW due to deliberate API instability)

## Executive Summary

Building an Instagram media downloader in 2026 means building against a deliberately moving target. Instagram's internal GraphQL APIs — the only viable extraction mechanism since oEmbed was deprecated in April 2025 — rotate their `doc_id` parameters every 2-4 weeks as an anti-scraping measure, and CDN media URLs expire within 1-3 hours. The recommended approach is a Next.js 16 application with a cleanly isolated extraction layer that can be updated independently from the rest of the codebase, a streaming proxy download architecture that avoids Vercel's 4.5 MB response body limit, and Redis-backed per-IP rate limiting to protect the shared server IP from Instagram's quota enforcement.

The competitive landscape is crowded but uniformly poor in UX quality: every major competitor serves heavy ads, offers no media preview before download, lacks dark mode, and provides vague error messages. The genuine differentiators available to a new entrant are preview-first UX (no competitor does this), zero ads, Instagram-native dark mode with gradient branding, and specific typed error messages. These differentiators require no additional technical complexity — they are design and product decisions that cost nothing extra to build.

The primary risks are: (1) Instagram extraction silently breaking every few weeks, which demands a maintenance budget and abstracted extraction layer from day one; (2) shared server IP getting rate-limited or banned by Instagram, which can be mitigated with per-IP app-side rate limiting and aggressive caching of metadata; and (3) Vercel's 10-second function timeout on the free plan killing video downloads, which requires either upgrading to Vercel Pro or separating the download proxy to a platform without tight timeout constraints.

---

## Key Findings

### Recommended Stack

Next.js 16 with App Router is the clear choice for this project — it eliminates the need for a separate Express backend, deploys natively to Vercel, and the developer already knows it. Instagram extraction is implemented via custom `fetch`-based calls to Instagram's private GraphQL endpoint (`/api/graphql`); no npm scraping packages are viable (all are 4-9 years abandoned). Zod v4 is essential for runtime validation of Instagram responses since they have no schema guarantee. For deployment on Vercel, `@upstash/ratelimit` with Upstash Redis is required for per-IP rate limiting since serverless functions cannot share in-memory state.

**Core technologies:**
- **Next.js 16.1.6**: Full-stack framework — replaces separate Express backend; App Router + Route Handlers handle both UI and API
- **TypeScript 5.x**: Type safety — catches Instagram response shape errors at compile time, not in production
- **Tailwind CSS 4.2.x + shadcn/ui**: Styling and components — v4 is 5x faster builds; shadcn/ui provides dark mode via `next-themes`
- **Zod 4.x**: Runtime validation — validates every Instagram API response before trusting field values
- **@upstash/ratelimit 2.x + Upstash Redis**: Serverless rate limiting — required for Vercel; in-memory alternatives do not work across serverless instances
- **Native `fetch`** (no npm scraper): Instagram extraction — all published npm scrapers are abandoned; roll custom GraphQL calls

**Critical version constraint:** Node.js 20.9+ required (Next.js 16 dropped Node 18 support).

### Expected Features

The core product is a single-page paste-URL-get-media flow. Every competitor offers this, so the table stakes are fully established. The differentiators are achievable without extra complexity — they are mostly about what NOT to include (ads, popups, instant-download-without-preview).

**Must have (table stakes):**
- URL input with Enter key submission and client-side validation
- Single photo download (highest-quality JPEG)
- Single video download (highest-quality MP4)
- Reels URL support
- Carousel: show all items with per-item download buttons and "Download all"
- Media preview before download (also a differentiator — no competitor does this)
- Specific typed error messages: invalid URL, private post, not found, rate limited
- Per-IP rate limiting (abuse prevention)
- Mobile-responsive layout
- No login required, no watermarks, original quality only

**Should have (competitive):**
- Dark mode with Instagram gradient branding — genuine differentiator; no major competitor offers dark mode
- Caption display alongside preview — same API call; essentially free once fetcher is built
- ZIP download for carousels — reduces friction; no competitor offers this
- Preview-first UX — no competitor does this; it is the core UX differentiator

**Defer (v2+):**
- Instagram Stories (requires authenticated session; significant complexity)
- Private post downloads (requires full auth flow; legal exposure)
- Download history / bookmarks (requires user accounts)
- Batch URL processing (rethinks rate limiting; increases abuse surface)
- URL shortcut method (power user feature; not essential for launch)

### Architecture Approach

The architecture is a two-route Next.js API design: `/api/extract` handles Instagram metadata resolution (fast, < 3s target) and `/api/download` handles streaming proxy to Instagram CDN. These must remain separate routes because they have fundamentally different performance characteristics and timeout requirements. All Instagram API calls happen server-side only — client-side calls fail with CORS errors. The extraction logic lives in an isolated `lib/instagram/` module behind a stable interface so the volatile implementation details (GraphQL `doc_id`, endpoint, headers) can be updated without touching any other part of the codebase.

**Major components:**
1. **URL Input component** — validates Instagram URL patterns client-side; extracts shortcode; triggers POST to `/api/extract` on Enter or submit
2. **`/api/extract` route** — rate-limits per IP, calls extraction layer, normalizes and returns `InstagramPost` typed metadata
3. **`lib/instagram/extract.ts`** — isolated extraction module; POSTs to Instagram's private GraphQL endpoint; stable interface, volatile internals; swappable without frontend changes
4. **`/api/download` route** — validates media URL param, streams from Instagram CDN with `Referer` header, adds `Content-Disposition: attachment` — never buffers full file in memory
5. **Media Preview / Carousel Preview components** — render resolved metadata; show download controls only after preview loads
6. **Rate Limiter** — `@upstash/ratelimit` in production (Vercel); in-memory `Map` in development; wraps both API routes

### Critical Pitfalls

1. **Instagram API breakage every 2-4 weeks** — Abstract all extraction behind `lib/instagram/extract.ts` with a stable `extractInstagramPost(shortcode): Promise<InstagramPost>` interface. Store the `doc_id` in an environment variable, not hardcoded. Budget for monthly maintenance. Monitor with automated health checks against a known-good public post URL.

2. **Shared server IP gets rate-limited by Instagram** — Per-IP app-side rate limiting protects the quota but does not prevent Instagram from blocking the datacenter IP. Implement short-lived metadata caching (shortcode → metadata, 5-minute TTL max) to reduce repeat hits. Design the extraction layer to be swappable so rerouting is quick when an IP block occurs.

3. **Instagram CDN URLs expire in 1-3 hours** — Never cache raw CDN URLs. Treat the app as stateless: resolve fresh URLs on every user request. If caching metadata, cache only shortcode → metadata and re-resolve media URLs per download request.

4. **Browser cannot directly download cross-origin media** — The `<a download>` attribute is ignored for cross-origin URLs; CORS blocks client-side `fetch` of CDN URLs. All media must be routed through the `/api/download` proxy route with `Content-Disposition: attachment` header. Never return raw CDN URLs to the browser for download purposes.

5. **Vercel Hobby plan 10-second timeout kills video downloads** — Separate metadata resolution from download proxying (two distinct routes). Target Vercel Pro with `maxDuration: 60` in the download route config, or use Railway for the download proxy. Streaming (not buffering) is mandatory regardless of platform.

---

## Implications for Roadmap

Based on research, the feature set and dependencies suggest a 4-phase structure. The extraction layer must be established and isolated before any other work can proceed — everything else depends on it.

### Phase 1: Foundation and Extraction Core

**Rationale:** The extraction layer is the riskiest and most volatile component. Building it first, in isolation, with a stable interface establishes the foundation everything else builds on. Infrastructure decisions (Vercel vs Railway, rate limiter choice) must be made before code is written, not retrofitted.

**Delivers:** Working Next.js project scaffolded, extraction module producing normalized `InstagramPost` data from a shortcode, per-IP rate limiting on the API route, deployment target confirmed and tested with a large video.

**Addresses features:** Server-side media fetch (photos, videos, Reels, carousels) — the actual product capability.

**Avoids pitfalls:** Instagram API breakage (extraction abstraction from day one), shared IP rate limiting (rate limiter in place before any other routes exist), Vercel timeout (deployment platform validated before building UI around it).

**Research flag:** Needs deeper research on current `doc_id` values and exact GraphQL request format — these rotate and will need verification at implementation time. The pattern is known; the current values are not stable.

---

### Phase 2: Core UI and Download Flow

**Rationale:** With a working extraction layer, the complete user-facing flow can be built. The download proxy is architecturally critical and shares pitfalls with the extraction layer — it must be built before attempting end-to-end validation.

**Delivers:** URL input with client-side validation, media preview display for photo/video/carousel, working download proxy with `Content-Disposition` header, carousel "download all" functionality, typed error messages for all failure modes, mobile-responsive layout.

**Addresses features:** All P1 table stakes — URL input, photo/video download, carousel display + per-item downloads, preview before download, error messages.

**Uses:** shadcn/ui components (button, input, card), Tailwind CSS v4 for responsive layout, `next-themes` for dark mode, `useInstagramFetch` hook for client-side loading/error state.

**Implements:** URL Input component, MediaPreview, CarouselPreview, ErrorMessage components; `/api/download` streaming proxy route.

**Avoids pitfalls:** CORS/Content-Disposition (proxy route design), CDN URL expiry (stateless download flow), open proxy SSRF (CDN domain validation in proxy route).

**Research flag:** Standard patterns; no deep research needed. The streaming proxy and React component patterns are well-documented.

---

### Phase 3: Polish and Differentiators

**Rationale:** Once the core flow is validated end-to-end, layer in the features that distinguish this product from competitors. These are low-complexity additions on a working foundation. Dark mode and Instagram branding require the design system to be in place.

**Delivers:** Dark mode with Instagram gradient branding, caption display alongside preview, ZIP download for carousel posts, loading states and skeleton UI, complete "looks done but isn't" checklist verification (all URL formats, iOS Safari video, rate limit firing, timeout handling).

**Addresses features:** P1 polish (dark mode, Enter key, gradient branding) and P2 additions (caption display, ZIP download).

**Avoids pitfalls:** UX pitfalls — no loading state, generic errors, missing filename on download, unclear carousel navigation, no feedback on "Download All" start.

**Research flag:** ZIP download for carousels may need brief research on server-side ZIP streaming in a Next.js route handler — not complex but worth checking for streaming approach vs. buffering trade-off.

---

### Phase 4: Hardening and Deployment

**Rationale:** Before public launch, the app needs observability and validated behavior under realistic conditions. Many "looks done" issues only surface with real network conditions, real device testing, and real abuse patterns.

**Delivers:** Automated extraction health monitoring (cron test against known-good post), extraction error alerting, end-to-end test suite covering all URL format variants, iOS Safari video download validation, rate limit verification under load, privacy disclaimer in UI ("we don't store your media"), environment variable extraction config (doc_id in env var not code), production deployment with `maxDuration` configured.

**Addresses features:** Privacy-first messaging (trust differentiator), rate limiting user-facing behavior (no captcha, clean 429 responses).

**Avoids pitfalls:** Silent failures (monitoring), Instagram API breakage without alerting, SSRF via open proxy (security review), legal/ToS exposure (disclaimer in UI, public-posts-only messaging).

**Research flag:** No deep research needed — standard observability and deployment patterns. The monitoring approach for a scraping-based health check is worth documenting.

---

### Phase Ordering Rationale

- **Extraction first:** Every feature of this product depends on the extraction layer. Building it first, with the right abstraction, prevents the most expensive refactor: discovering you hardcoded `doc_id` after building the entire UI around it.
- **Download proxy in Phase 2, not Phase 3:** The CORS/Content-Disposition architecture is foundational to the UX — you cannot validate that the "download" button actually downloads a file until this is built. Deferring it would require UI rework when it lands.
- **Polish before hardening:** Phase 3 features (dark mode, caption, ZIP) are additive and low-risk. They sit before hardening because hardening validates the complete product — you want all features present before running the full checklist.
- **Deployment validated in Phase 1:** The Vercel timeout pitfall must be discovered before any other work — building the UI on the assumption of Vercel free tier and discovering late that video downloads require Pro (or Railway) is expensive.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** Current Instagram GraphQL `doc_id` and exact request payload format — these rotate every 2-4 weeks and the exact current values need verification at implementation time. Check `ahmedrangel/instagram-media-scraper` on GitHub immediately before starting extraction work.
- **Phase 3:** Server-side ZIP streaming in Next.js Route Handlers — brief research needed to confirm approach (streaming vs. buffering trade-offs for mixed photo+video carousels up to 10 items).

Phases with standard patterns (can skip deep research):
- **Phase 2:** React component architecture, Next.js streaming proxy, Tailwind v4 + shadcn/ui setup are all well-documented with HIGH confidence sources.
- **Phase 4:** Cron-based health checks, environment variable management, and production deployment configuration are standard operational patterns.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Next.js 16, Tailwind v4, shadcn/ui, Zod v4 all verified against official release docs and changelogs. Upstash ratelimit pattern verified against blog post (MEDIUM for that specific component). |
| Features | MEDIUM | Confirmed through direct inspection of 5+ competitor tools and multiple review articles. No official Instagram product documentation exists for this category — all feature expectations inferred from competitive analysis. |
| Architecture | MEDIUM | Core patterns (server-side proxy, streaming, route separation) are well-documented. Specific Instagram GraphQL endpoint behavior is confirmed by multiple community sources but is inherently volatile. |
| Pitfalls | MEDIUM | Each pitfall is confirmed by multiple independent community sources (GitHub issues, scraping guides, Vercel docs). Instagram's internal behavior is empirically documented but not officially published. |

**Overall confidence:** MEDIUM

### Gaps to Address

- **Current `doc_id` value:** The GraphQL `doc_id` used for extraction is known to exist and function but is not stable. The exact value at implementation time must be sourced immediately before starting Phase 1 work. Do not rely on any value found in research — it may already be rotated.
- **Vercel Hobby vs. Pro requirement:** Whether video downloads can complete within 10 seconds on Vercel Hobby depends on video size and cold-start behavior. This must be tested empirically in Phase 1 before committing to Vercel as the deployment target. If videos fail, the architecture branches to Railway or Vercel Pro.
- **iOS Safari video download behavior:** iOS Safari has unique behavior for video downloads (tendency to open inline rather than save). Research flagged this as a known issue but did not document a confirmed workaround. Needs validation in Phase 3.
- **Instagram CDN `Referer` header enforcement:** Multiple sources confirm this requirement, but the exact enforcement behavior (always required vs. sometimes enforced) was not definitively confirmed. Build the proxy with the header unconditionally.

---

## Sources

### Primary (HIGH confidence)
- [nextjs.org/blog/next-16](https://nextjs.org/blog/next-16) — Next.js 16 stable, React 19.2, Turbopack default
- [tailwindcss.com/blog/tailwindcss-v4](https://tailwindcss.com/blog/tailwindcss-v4) — Tailwind v4 released Jan 2025
- [ui.shadcn.com/docs/tailwind-v4](https://ui.shadcn.com/docs/tailwind-v4) — shadcn/ui full v4 compatibility
- [vercel.com/docs/functions/limitations](https://vercel.com/docs/functions/limitations) — 4.5 MB response body limit, timeout details
- [zod.dev/v4](https://zod.dev/v4) — Zod v4, 14x faster parsing, July 2025
- [fastdl.app](https://fastdl.app/carousel) — Competitor direct inspection (feature baseline)
- [sssinstagram.com](https://sssinstagram.com/en1) — Competitor direct inspection
- [snapsave.app](https://snapsave.app/download-video-instagram) — Competitor direct inspection

### Secondary (MEDIUM confidence)
- [ahmedrangel/instagram-media-scraper (GitHub)](https://github.com/ahmedrangel/instagram-media-scraper) — Working GraphQL extraction approach, confirmed 2025
- [scrapfly.io/blog/posts/how-to-scrape-instagram](https://scrapfly.io/blog/posts/how-to-scrape-instagram) — `doc_id` rotation schedule, required headers
- [upstash.com/blog/nextjs-ratelimiting](https://upstash.com/blog/nextjs-ratelimiting) — Per-IP ratelimit pattern in Next.js
- [riad-azz/instagram-video-downloader (GitHub)](https://github.com/riad-azz/instagram-video-downloader) — Next.js App Router pattern reference
- [reelgrabber.app/blog/best-instagram-downloaders-2025](https://reelgrabber.app/blog/best-instagram-downloaders-2025) — Competitor comparison
- RSS-Bridge and WordPress.org community threads — Instagram CDN URL expiry confirmation
- [liveproxies.io/blog/what-is-instagram-ip-ban](https://liveproxies.io/blog/what-is-instagram-ip-ban) — Datacenter IP ban behavior

### Tertiary (LOW confidence — needs validation at implementation)
- Current Instagram GraphQL `doc_id` value — rotates every 2-4 weeks; any value from research may already be stale
- iOS Safari video download workaround — flagged as an issue, no confirmed fix found in research

---

*Research completed: 2026-02-25*
*Ready for roadmap: yes*
