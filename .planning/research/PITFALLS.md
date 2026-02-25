# Pitfalls Research

**Domain:** Instagram media downloader web app
**Researched:** 2026-02-25
**Confidence:** MEDIUM — scraping ecosystem is well-documented through community experience, but Instagram's internal mechanics change frequently and findings are confirmed by multiple independent sources

---

## Critical Pitfalls

### Pitfall 1: Shared Server IP Gets Rate-Limited or Banned, Killing All Users

**What goes wrong:**
Your backend server makes all Instagram requests from a single IP address — the cloud host's datacenter IP. Instagram rate-limits per IP (~200 requests/hour for unauthenticated access). When that IP is blocked, every user of your app simultaneously gets errors. Worse: Instagram's detection systems flag datacenter IP ranges (AWS, Vercel, DigitalOcean, Railway, etc.) as high-risk and may block them before rate limits are even reached.

**Why it happens:**
Developers think of rate limiting as a per-user problem. Server-side proxies collapse all users onto one IP, so your "per-IP rate limiting" protection for your own app doesn't fix Instagram's IP-level limits on you. This is especially acute on Vercel's free tier where you share IP pools with other deployments.

**How to avoid:**
- Use server-side fetching only (no client-side Instagram requests) — this part is unavoidable
- Implement aggressive caching of resolved media URLs to reduce repeat Instagram requests
- Add your own per-IP rate limiting to protect the Instagram quota (project requirement already includes this)
- Design the extraction layer as a swappable module — when one IP gets blocked, you need to be able to quickly reroute or change strategy without rewriting the app
- Accept that occasional 429 errors from Instagram are unavoidable; surface them cleanly to users rather than hanging

**Warning signs:**
- All users simultaneously report "can't fetch" errors
- Response codes switch from 200 to 429 or 403 without any change in your code
- Errors resolve after a few hours (temporary IP block) then return

**Phase to address:** Core extraction layer (Phase 1/2 — foundation) — the architecture must account for this from day one, not as an afterthought

---

### Pitfall 2: Instagram's Internal APIs Break Without Warning

**What goes wrong:**
Instagram changes its GraphQL `doc_id` parameters, internal endpoint paths, and HTML page structure on a cycle of every 2–4 weeks. Any scraper that hardcodes these values will silently break — often returning empty results or 400 errors rather than a clean failure. This is not a one-time migration; it is ongoing, indefinite maintenance.

**Why it happens:**
Instagram does not publicize internal API changes. The changes are deliberate anti-scraping measures. Developers build a working scraper, ship it, and assume it will stay working. It won't.

**How to avoid:**
- Abstract the extraction logic behind a clean interface so the "how to fetch from Instagram" can be swapped without changing the rest of the app
- Monitor extraction health with automated checks (e.g., test with a known-good public post URL on a schedule)
- Plan for a maintenance budget: assume you'll need to patch the extractor every 1–2 months
- Consider using a maintained extraction library (e.g., `igdl`, `instagram-media-scraper`) as the backend rather than writing a raw scraper — the library maintainers absorb some of this churn. Verify the library is actively maintained before adopting.
- Never use hardcoded `doc_id` values or undocumented GraphQL query hashes directly

**Warning signs:**
- Extraction works on some posts but not others (partial breakage pattern)
- HTTP 400 errors on requests that previously returned 200
- Posts return metadata but no media URLs

**Phase to address:** Extraction layer design (Phase 1) — must be abstracted. Also flag for ongoing maintenance in deployment docs.

---

### Pitfall 3: Instagram CDN Media URLs Expire (1–3 Hours)

**What goes wrong:**
Instagram's CDN serves media on signed URLs that expire after approximately 1–3 hours. If your app caches the raw media URL and a user returns to the page or shares it after expiration, they get a `403 URL signature expired` error from Instagram's CDN. Video and image URLs cannot be stored long-term as stable references.

**Why it happens:**
Developers test locally where the round-trip is fast, the URL is immediately valid, and everything works. In production, cached responses or slow users hit the expiry window.

**How to avoid:**
- Never cache raw Instagram CDN URLs for more than ~30 minutes
- Treat the app as stateless: fetch fresh URLs on each user request rather than caching them
- For the download flow specifically, proxy the download through your own server immediately after resolution (don't give the user a direct CDN URL and expect it to work later)
- If you want to cache, cache only the post shortcode→metadata mapping, not the media URLs themselves; re-resolve URLs on each request

**Warning signs:**
- Downloads work immediately but fail when users wait before clicking
- Intermittent `403` errors on specific media that "worked earlier"
- Browser shows the preview image but download fails

**Phase to address:** Download flow implementation (Phase 2) — must design the download pipeline around ephemeral URLs from the start

---

### Pitfall 4: Browser Can't Directly Download Instagram CDN Media (CORS + Content-Type)

**What goes wrong:**
Two separate failure modes: (1) Instagram CDN URLs do not include `Access-Control-Allow-Origin` headers, so a direct `fetch()` from the browser fails with a CORS error. (2) Even if you give the user a direct link, Instagram CDN responds with `Content-Type: image/jpeg` or `video/mp4` without `Content-Disposition: attachment`, so the browser opens the media inline instead of downloading it.

**Why it happens:**
Developers link directly to Instagram CDN URLs thinking `<a href="..." download>` will trigger a file download. It does trigger the download attribute, but only for same-origin URLs — for cross-origin URLs, the browser ignores the `download` attribute and opens the URL instead. The CORS restriction also prevents using `fetch()` + `Blob` workaround from the client side.

**How to avoid:**
- All media must be proxied through your own Next.js API route that: (a) fetches the media from Instagram CDN server-side, (b) streams it to the client, (c) adds `Content-Disposition: attachment; filename="..."` header
- Never send Instagram CDN URLs directly to the frontend for download — always route through your proxy endpoint
- The proxy approach has a bonus: it hides the Instagram CDN URL from users entirely

**Warning signs:**
- "Download" button opens the image in a new tab instead of saving
- Browser console shows CORS errors on media fetch attempts
- Works in some browsers but not others (browser inconsistency around the `download` attribute)

**Phase to address:** Download flow implementation (Phase 2) — this is a fundamental architectural decision, not an edge case

---

### Pitfall 5: Vercel Hobby Plan 10-Second Function Timeout Kills Video Downloads

**What goes wrong:**
Vercel's Hobby (free) plan enforces a 10-second maximum duration for serverless functions. Fetching Instagram metadata plus proxying a large video file through the function can easily exceed this. The function is terminated mid-stream, the user gets a 504 error, and the download is incomplete or never starts.

**Why it happens:**
Developers test with small images or fast connections locally. Production video downloads — especially large videos proxied through a cold-started serverless function — routinely exceed 10 seconds.

**How to avoid:**
- Separate "resolve metadata" from "proxy download" into distinct API routes
- For the metadata resolution route: should be fast (< 3s). If not, something is wrong.
- For the proxy/download route: either upgrade to Vercel Pro (60s limit) or use `maxDuration` config with Fluid Compute, or deploy the download proxy as a separate service on a platform without function timeout constraints (Railway, Fly.io)
- Alternative: resolve the media URL server-side and return it to the client, then have the client initiate the download directly from Instagram CDN — this avoids proxying but brings back the CORS/Content-Disposition problems above
- Best approach: use streaming responses and set `maxDuration: 60` in function config (requires Pro, or use Railway for backend)

**Warning signs:**
- Downloads of small images work; downloads of videos fail with 504
- Works on localhost (no timeout limit) but fails on deployed Vercel
- Errors appear exactly around the 10-second mark

**Phase to address:** Deployment and infrastructure design (Phase 1 planning) — the deployment platform must be chosen with function timeout constraints in mind before any code is written

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode Instagram internal API endpoints | Works today, no abstraction layer | Breaks every 2-4 weeks, requires rewrite not just config change | Never — always abstract behind an interface |
| Cache Instagram CDN URLs long-term | Faster response on repeat requests | `403 URL signature expired` for users who wait | Never — CDN URLs must be treated as ephemeral |
| Direct client-side CDN URL for download | No proxy server needed | Opens inline instead of downloading; CORS errors | Never for video; risky for images |
| Skip per-IP rate limiting on your own app | Simpler backend | A single user hammering Instagram from your server gets your IP banned for everyone | Never — rate limiting is non-negotiable |
| Use a single extraction library with no fallback | Simpler code | When the library breaks (it will), you're blocked until the library updates | MVP only — add fallback extraction in Phase 2 |
| Skip extraction health monitoring | No ops overhead | Silent failures: app appears to work but returns nothing | Never for production — must have observability |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Instagram CDN (media fetch) | Client-side fetch expecting CORS headers | Server-side proxy with streaming; add `Content-Disposition: attachment` |
| Instagram CDN (media cache) | Cache the signed URL as a stable reference | Cache only the shortcode→metadata; re-resolve media URLs per request |
| Instagram web/GraphQL | Use undocumented `doc_id` directly in code | Abstract behind extraction interface; use a maintained library |
| Instagram URL parsing | Only handle `instagram.com/p/{code}` format | Handle `/p/`, `/reel/`, `/tv/`, username-prefixed variants, with and without `www`, with and without query strings |
| Vercel function routes | Single API route for both metadata + download | Separate routes: `/api/resolve` (fast, < 5s) and `/api/download` (streaming, needs longer timeout) |
| Browser `<a download>` | Assume it works cross-origin | Only works same-origin; must proxy through your domain for cross-origin media |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| No request caching for popular posts | Same Instagram post fetched hundreds of times per minute, burning your IP quota | Short-lived in-memory or Redis cache on shortcode → metadata (not media URLs) | At any meaningful traffic — even 10 rps hits Instagram's limits fast |
| Synchronous media proxying for large videos | Serverless function holds memory for full video duration; OOM or timeout | Use streaming response pipeline: read from Instagram CDN, pipe to client without buffering full file | Any video over ~50MB or connections slower than the timeout allows |
| No per-IP rate limiting on your own app | Power users or abuse burns Instagram IP quota for everyone | `express-rate-limit` or Next.js middleware with IP-based limits | ~50+ requests/hour from a single abusive user |
| Blocking extraction on every request | P99 latency spikes when Instagram is slow | Add timeout to Instagram requests (3–5s max); fail fast with clear error | Any time Instagram is degraded (~weekly) |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Exposing Instagram CDN URLs directly in API responses | Users can bypass your proxy, download without your rate limiting, and expose your extraction method | Return proxied download endpoints (`/api/download?id=xxx`) not raw CDN URLs |
| No server-side URL validation on the Instagram shortcode parameter | SSRF: an attacker passes a non-Instagram URL to your Instagram fetcher, which then makes requests to internal services | Validate that the resolved URL domain is `cdninstagram.com` or `instagram.com` before proxying; never proxy arbitrary URLs |
| Open proxy without authentication | Your proxy endpoint becomes a general-purpose URL fetcher for attackers | Validate that proxy requests are for known Instagram CDN domains only; rate limit the proxy endpoint per IP |
| No rate limiting on `/api/resolve` | Attackers flood your server with resolution requests, burning your Instagram IP quota | Rate limit: max 10 requests/minute per IP on the resolve endpoint |
| Logging full media URLs | Instagram CDN URLs contain user-identifying information embedded in the signature | Do not log raw CDN URLs; log only shortcodes or redacted URLs |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No loading state during Instagram fetch (2–5 seconds) | User thinks the button is broken, clicks repeatedly, multiplying requests | Show spinner immediately on submit; disable the fetch button during resolution |
| Generic error message for all failure modes | User pastes a private post URL and sees "Error fetching post" — no guidance | Distinguish: invalid URL format, private post (detectable), rate limited, Instagram unavailable |
| Download button that opens media in new tab | User confused; no file downloaded | Route all downloads through proxy with `Content-Disposition: attachment` |
| No filename on downloaded file | File saves as a random CDN hash string | Set `Content-Disposition: attachment; filename="instagram-{shortcode}.mp4"` in proxy |
| Showing download controls before media loads | User clicks download before preview is ready, getting incomplete file | Disable download controls until preview has successfully loaded |
| No feedback when "Download All" starts | User doesn't know if the batch started | Show per-item progress indicators; use browser's native download queue |
| Carousel navigation is unclear | User doesn't know there are multiple items | Show item count (e.g., "1 / 5") and use visible prev/next controls |

---

## "Looks Done But Isn't" Checklist

- [ ] **Download button:** Verify the file actually saves with a proper filename and extension — not opens in the browser tab
- [ ] **Carousel posts:** Verify all N items are downloaded, including mixed photo+video carousels (not just photos)
- [ ] **URL input:** Verify it handles all URL formats: `/p/`, `/reel/`, username-prefixed, with UTM params, with trailing slash, without `https://`
- [ ] **Error handling:** Verify private post URLs show a clear "this post is private" message, not a generic error
- [ ] **Rate limiting:** Verify your per-IP rate limiting actually fires — test with a loop of requests
- [ ] **Media URL expiry:** Verify that waiting 5+ minutes before clicking download still works (URL not cached client-side)
- [ ] **Video quality:** Verify the highest quality variant is selected, not just the first one in the response
- [ ] **Mobile usability:** Verify that on iOS Safari, video preview and download work (iOS handles video downloads differently than desktop browsers)
- [ ] **CORS:** Verify no browser console CORS errors on any media operation
- [ ] **Timeout handling:** Verify Instagram slow responses (>5s) result in a user-facing error, not an indefinite spinner

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Instagram API breakage (extraction stops working) | MEDIUM | Update the extraction layer to use current endpoint/headers; if using a library, update to latest version; have a test URL ready to verify quickly |
| IP ban from Instagram | HIGH if no abstraction | If extraction is abstracted: switch to a different approach (different library, different endpoint); if hardcoded: requires rewrite |
| Vercel function timeout causing download failures | MEDIUM | Migrate download proxy to Railway or Fly.io; or upgrade to Vercel Pro and set `maxDuration: 60` |
| CDN URL expiry causing broken downloads | LOW | Remove any caching of media URLs; ensure resolve is called on every download request |
| Rate limit from your own users burning Instagram quota | LOW-MEDIUM | Tighten per-IP limits; add short-lived cache for popular posts |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Shared IP rate limiting | Phase 1 (architecture) | Test with rapid-fire requests; confirm 429 from Instagram surfaces as clean error, not hang |
| Instagram API breakage | Phase 1 (extraction abstraction) | Extraction logic is in one module; swapping it doesn't require frontend changes |
| CDN URL expiry | Phase 2 (download flow) | Test: resolve URL, wait 2 hours, attempt download — should re-resolve, not use cached URL |
| CORS / Content-Disposition | Phase 2 (download flow) | Verify file saves to disk with proper name on Chrome, Firefox, Safari |
| Vercel timeout | Phase 1 (infra planning) + Phase 3 (deployment) | Deploy to target platform early; test large video download end-to-end |
| URL format edge cases | Phase 2 (URL parsing) | Test suite covering all URL variants |
| No loading/error states | Phase 2 (UX) | Manual testing with slow network throttling (DevTools) |
| Open proxy SSRF | Phase 2 (security) | Code review: confirm proxy validates target domain before fetching |
| Legal/ToS exposure | Phase 1 (planning) | Add disclaimer to UI; no user account storage; public posts only |

---

## Sources

- ScrapFly Instagram Scraping Guide (2026): https://scrapfly.io/blog/posts/how-to-scrape-instagram
- SociaVault: How to Scrape Instagram Without Getting Blocked (2025): https://sociavault.com/blog/scrape-instagram-without-getting-blocked
- riad-azz/instagram-video-downloader Issues (GitHub): https://github.com/riad-azz/instagram-video-downloader/issues
- Instagram CDN URL expiry — WordPress.org community thread: https://wordpress.org/support/topic/instagram-feed-url-signature-expired-issue-causing-black-thumbnails/
- RSS-Bridge GitHub Issue #960 — URL signature expired: https://github.com/RSS-Bridge/rss-bridge/issues/960
- Vercel Function Timeout Documentation: https://vercel.com/docs/errors/FUNCTION_INVOCATION_TIMEOUT
- Vercel Limits Overview: https://vercel.com/docs/limits/overview
- Meta oEmbed API deprecation (October 2025): https://storrito.com/resources/Instagram-API-2026/
- Instagram Basic Display API deprecated December 2024: https://docs.spotlightwp.com/article/884-preparing-for-the-end-of-instagram-basic-display-api-what-to-expect-and-how-to-adapt
- Instagram IP ban detection — datacenter IPs blocked: https://liveproxies.io/blog/what-is-instagram-ip-ban
- GitHub Issue — "Some Instagram videos are now blobs": https://github.com/ehmorris/High-Resolution-Downloader-For-Instagram/issues/64
- MDN: Content-Disposition header: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition
- Instagram URL parsing patterns: https://regex101.com/r/ZUHk60/3/codegen?language=javascript
- Instagrapi 429 rate limit discussion: https://github.com/subzeroid/instagrapi/discussions/1490

---
*Pitfalls research for: Instagram media downloader web app*
*Researched: 2026-02-25*
