# Stack Research

**Domain:** Instagram media downloader web application
**Researched:** 2026-02-25
**Confidence:** MEDIUM (core framework stack HIGH; Instagram extraction method LOW due to Instagram's deliberate instability)

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 16.1.6 | Full-stack React framework (frontend + API routes) | Developer has React/Next.js experience; App Router + Route Handlers replace the need for a separate Express backend; Vercel-native deployment; stable as of Oct 2025 |
| React | 19.2.x | UI rendering | Bundled with Next.js 16; no separate choice needed |
| TypeScript | 5.x | Type safety across frontend and backend | Mandatory in modern Next.js; catches Instagram response shape errors at compile time rather than runtime |
| Tailwind CSS | 4.2.x | Utility-first styling | v4 released Jan 2025 with zero-config content detection and CSS-first config; 5x faster builds; pairs with shadcn/ui |
| shadcn/ui | latest | Accessible UI components (inputs, cards, buttons, dark mode) | Fully compatible with Tailwind v4 and React 19 as of 2025; not a dependency, copies components into project; provides dark mode via next-themes |

### Instagram Media Extraction

| Approach | Status | Notes |
|----------|--------|-------|
| **Instagram private GraphQL API** (`/api/graphql`) | RECOMMENDED — working as of early 2026, fragile | POST to `https://www.instagram.com/api/graphql` with `x-ig-app-id: 936619743392459` header and a `doc_id` + shortcode variable. Returns full media data including all image sizes and video URLs for posts, carousels, and Reels. No auth cookies required for public posts. |
| Instagram oEmbed / Meta Graph API | **DO NOT USE** for media URLs | oEmbed was deprecated April 2025; new `/instagram_oembed` requires registered Facebook app + access token, and explicitly removed `thumbnail_url` field. Returns embed HTML only, not downloadable media URLs. |
| `?__a=1&__d=dis` magic params | **DO NOT USE** — requires auth cookies | Requires `ds_user_id` and `sessionid` cookies from a logged-in Instagram session. Not viable for a public service. |
| Headless browser (Puppeteer/Selenium) | Avoid for this use case | Expensive, slow, detectable; overkill when GraphQL endpoint works. Reserve as last-resort fallback. |
| `instaloader`, `scraper-instagram`, et al. npm packages | **DO NOT USE** | All actively maintained npm packages for Instagram scraping are either Python-only or abandoned (last published 4-9 years ago). Roll your own fetch-based extraction. |

**Critical caveat on GraphQL extraction:** Instagram updates `doc_id` values every 2-4 weeks as an anti-scraping measure. The extraction layer **must be isolated** so it can be updated without touching the rest of the codebase. See Architecture section.

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `zod` | 4.x | Runtime validation of Instagram API responses | Always — Instagram responses have no schema guarantee; validate every response before using fields |
| `@upstash/ratelimit` | 2.x | Serverless-compatible per-IP rate limiting | Use when deploying to Vercel (stateless/serverless); requires Upstash Redis free tier |
| `@upstash/redis` | latest | HTTP-based Redis client (peer dep of ratelimit) | Required by @upstash/ratelimit |
| `lru-cache` | 10.x | In-memory rate limiting fallback | Use during local development or if deploying to Railway (persistent process); not suitable for Vercel serverless |
| `next-themes` | latest | Dark mode provider | Included with shadcn/ui setup; wrap app root |

**Rate limiting decision point:** Vercel serverless functions are stateless — in-memory rate limiters reset on every cold start. For Vercel deployment, `@upstash/ratelimit` + Upstash Redis (free tier: 10K commands/day) is required. For Railway or other persistent-process deployments, `lru-cache`-based in-memory limiting works fine.

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Biome | Linting + formatting | Next.js 16 deprecated `next lint`; `create-next-app` now offers Biome as default. Faster than ESLint + Prettier combo |
| TypeScript | Type checking | Run `next typegen` for route type generation in CI |
| Turbopack | Bundler (dev + build) | Default in Next.js 16; no configuration needed; 2-5x faster builds vs webpack |

---

## Installation

```bash
# Bootstrap project
npx create-next-app@latest ig-downloader --typescript --tailwind --app

# Core — Instagram extraction (no npm packages needed; use native fetch)
# Just TypeScript + Zod for response validation
npm install zod

# Rate limiting (Vercel serverless path)
npm install @upstash/ratelimit @upstash/redis

# UI components (shadcn/ui setup)
npx shadcn@latest init
# Add components as needed:
npx shadcn@latest add button input card badge

# Dark mode
npm install next-themes

# Rate limiting (development / persistent-process fallback)
npm install lru-cache
npm install -D @types/lru-cache
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Next.js 16 (App Router) | Express + Vite React SPA | If you need long-lived server processes with WebSockets or need to avoid Next.js complexity; overkill here since developer already knows Next.js |
| Next.js 16 | Next.js 15.x | Use 15 only if your team reports stability issues with 16 during initial weeks; 16 is stable as of Oct 2025 with 16.1.6 LTS in Feb 2026 |
| Tailwind CSS v4 | Tailwind CSS v3 | Use v3 only if your shadcn/ui component library is pinned to v3 and migration is not feasible; v4 is production-ready with shadcn/ui support |
| Custom GraphQL fetch | Third-party scraping service (ScrapFly, Apify) | Use if Instagram's API changes faster than you can maintain; managed services auto-update their scrapers but add cost and vendor dependency |
| @upstash/ratelimit | express-rate-limit | Use express-rate-limit only if running on Railway with a persistent Express process; does not work correctly in Vercel serverless (no shared state) |
| Vercel | Railway | Use Railway if you need persistent Node.js process (better for in-memory state, longer-running operations, no 4.5 MB response body limit) |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Instagram oEmbed / `/instagram_oembed` | Deprecated April 2025; requires Meta app registration; returns embed HTML not downloadable URLs; removed thumbnail_url field | Custom GraphQL extraction via `/api/graphql` endpoint |
| Any npm Instagram scraper package | All packages (insta-scraper, instagram-scraping, scraper-instagram) are 4-9 years abandoned; none handle 2025 GraphQL approach | Roll your own with native `fetch` + zod validation |
| Server-side video proxying through Vercel | Vercel response body limit is 4.5 MB; most Instagram videos exceed this; 300s timeout on Hobby but body size is the real blocker | Return the CDN URL to the client; trigger download client-side with a `<a>` + `download` attribute and CORS-friendly URL, or redirect to CDN URL directly |
| Headless browsers (Puppeteer, Playwright) for extraction | 500 MB+ dependency size exceeds Vercel's 250 MB function bundle limit; slow cold starts; expensive | Native fetch to GraphQL endpoint |
| `express-rate-limit` in Vercel serverless | In-memory state doesn't persist across serverless invocations; each function instance has its own counter; rate limits are ineffective | @upstash/ratelimit with Upstash Redis |
| Instagram's official Graph API for media download | Limited to 200 calls/hour; requires business account approval; doesn't provide public post media URLs for non-owned content | Private GraphQL endpoint (no auth required for public posts) |

---

## Stack Patterns by Variant

**If deploying to Vercel (primary target):**
- Use @upstash/ratelimit + Upstash Redis (free tier) for per-IP rate limiting
- Do NOT proxy video files through API routes — return CDN URLs to client
- Set `maxDuration = 30` on the extraction route handler (configure in route segment config)
- Client downloads directly from Instagram's CDN using `<a href="..." download>`

**If deploying to Railway (alternative target):**
- Use in-memory rate limiting with `lru-cache` (persistent process, shared state)
- Can proxy small media (photos) server-side; still prefer CDN redirect for videos
- Lower per-request latency for long-lived connections
- Less CDN-first optimization compared to Vercel

**If Instagram's GraphQL doc_id breaks (maintenance scenario):**
- Isolate all extraction logic in `lib/instagram/extractor.ts`
- The `doc_id` value and endpoint URL are the only two things that change
- Fallback: check if public profile page HTML still embeds media data in `window.__additionalData` or similar inline JSON (historically present, but increasingly removed)

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| Next.js 16.x | React 19.2.x | Next.js 16 ships with React 19 canary; do not manually pin React to an older version |
| Tailwind CSS 4.2.x | Next.js 16.x | CSS-first config; no `tailwind.config.js` needed; uses `@tailwindcss/postcss` |
| shadcn/ui (latest) | Tailwind CSS 4.x | Full v4 support added in 2025; install with `npx shadcn@latest init` |
| zod 4.x | TypeScript 5.x | Zod v4 released July 2025; 14x faster parsing; breaking changes from v3 (new import paths) |
| @upstash/ratelimit 2.x | Next.js 16 App Router | Works in Route Handlers; use `headers()` from `next/headers` to get client IP |
| Node.js | 20.9+ | Required by Next.js 16 (dropped Node 18 support) |

---

## Sources

- [ahmedrangel/instagram-media-scraper (GitHub)](https://github.com/ahmedrangel/instagram-media-scraper) — Confirmed working GraphQL approach, Node.js v20.12+, no auth cookies required; HIGH confidence for extraction method existence, LOW confidence for long-term stability
- [scrapfly.io/blog/posts/how-to-scrape-instagram](https://scrapfly.io/blog/posts/how-to-scrape-instagram) — doc_id rotation schedule (2-4 weeks), required headers, TLS fingerprinting issues; MEDIUM confidence
- [nextjs.org/blog/next-16](https://nextjs.org/blog/next-16) — Next.js 16 stable release Oct 2025, React 19.2, Turbopack default; HIGH confidence
- [nextjs.org/blog/next-15-5](https://nextjs.org/blog/next-15-5) — Node.js middleware stable, typed routes; HIGH confidence
- [vercel.com/docs/functions/limitations](https://vercel.com/docs/functions/limitations) — 4.5 MB response body limit, 300s default duration with Fluid Compute; HIGH confidence
- [tailwindcss.com/blog/tailwindcss-v4](https://tailwindcss.com/blog/tailwindcss-v4) — v4 released Jan 22, 2025; HIGH confidence
- [ui.shadcn.com/docs/tailwind-v4](https://ui.shadcn.com/docs/tailwind-v4) — shadcn/ui Tailwind v4 full compatibility; HIGH confidence
- [upstash.com/blog/nextjs-ratelimiting](https://upstash.com/blog/nextjs-ratelimiting) — @upstash/ratelimit 2.x per-IP pattern; MEDIUM confidence (blog post, not official spec)
- [oEmbed deprecation evidence](https://web.swipeinsight.app/posts/oembed-updates-enhance-facebook-developer-experience-15949) — Old oEmbed removed April 2025; thumbnail_url removed; HIGH confidence
- [Zod v4 release](https://zod.dev/v4) — v4.0.0 on npm July 2025, 4.3.6 current; HIGH confidence

---

*Stack research for: Instagram media downloader web application*
*Researched: 2026-02-25*
