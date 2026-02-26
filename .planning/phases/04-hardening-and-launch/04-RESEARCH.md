# Phase 4: Hardening and Launch - Research

**Researched:** 2026-02-26
**Domain:** Render.com deployment, Next.js App Router health endpoints, environment variable management, production hardening
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Deployment target:**
- Deploy to Render.com using a `render.yaml` blueprint file
- Free tier web service (cold starts acceptable)
- Use default `.onrender.com` subdomain (no custom domain)
- Blueprint defines web service only — no cron jobs or additional services

**Config management:**
- Externalize `doc_id` to an environment variable — this is the primary volatile extraction config
- Rate limit config (requests per window, window duration) also externalized to env vars
- Other extraction params (headers, user-agent, API URL) stay hardcoded in code — stable enough
- If `doc_id` env var is missing: app starts successfully but UI enters a disabled/degraded state with a message telling the user the app didn't load properly and to refresh
- No crash-on-missing-config — graceful degradation over hard failure

**Health monitoring:**
- Use Render's built-in health check (shallow — server responds 200)
- No deep extraction health check in the automated monitoring
- `/api/status` endpoint serves as manual extraction verifier — reports config state and can test extraction against a canary post
- Canary post URL is configurable via env var (so it can be swapped without code deploy)
- `/api/status` is publicly accessible — it reports health state, not sensitive data

### Claude's Discretion

- Exact render.yaml structure and build/start commands
- How the UI degraded state looks and behaves
- /api/status response shape and what fields it reports
- Health check path configuration in render.yaml

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| INFR-03 | App is deployed and publicly accessible | Render.com free tier web service via render.yaml blueprint; `next start` serves App Router with API routes; health check confirms live readiness |
</phase_requirements>

---

## Summary

Phase 4 involves three parallel workstreams: (1) deploying the Next.js app to Render.com's free tier via a `render.yaml` blueprint file, (2) externalizing volatile config values (`INSTAGRAM_GRAPHQL_DOC_ID` and rate limit parameters) to environment variables with graceful degradation when missing, and (3) adding a `/api/status` endpoint for manual extraction verification plus a shallow Render health check at `/api/health`.

The app is already using `process.env` read inside function bodies (not module scope), which is the correct pattern for runtime env var access in Next.js App Router route handlers. Non-`NEXT_PUBLIC_` environment variables are reliably accessible at runtime in route handlers — the known Next.js 16 env var issues only affect `NEXT_PUBLIC_` vars (inlined at build time) and `publicRuntimeConfig` (removed in v16). The extraction module already reads `INSTAGRAM_GRAPHQL_DOC_ID` with a hardcoded fallback, so env var externalization is already half-done; the remaining work is removing the hardcoded fallbacks and adding the UI degraded state.

Render's free tier spins down after 15 minutes of inactivity and takes approximately 60 seconds to cold-start. This is acceptable per user decision. Render injects `NODE_ENV=production` and `PORT=10000` automatically; `next start` binds to Render's `PORT` without extra configuration.

**Primary recommendation:** Use `runtime: node`, `buildCommand: npm install && npm run build`, `startCommand: npm start` in `render.yaml`. Declare all secret env vars with `sync: false` so they are prompted in the Render dashboard during blueprint creation rather than committed to the repo.

---

## Standard Stack

### Core

| Library / Tool | Version | Purpose | Why Standard |
|----------------|---------|---------|--------------|
| Render.com web service | — | Production hosting | User decision; free tier; zero-ops |
| `render.yaml` blueprint | Render IaC spec | Declarative service definition | Reproducible deploys, IaC best practice |
| `next start` | Next.js 16.1.6 (existing) | Production server | Required for App Router + API routes (not static export) |
| `process.env` (runtime read) | Built-in | Env var access in route handlers | Already in use in extract.ts; confirmed reliable for server-only vars |

### Supporting

| Tool | Version | Purpose | When to Use |
|------|---------|---------|-------------|
| Render Dashboard env var editor | — | Set `sync: false` secrets post-deploy | For all values declared `sync: false` in render.yaml |
| `.env.local` | — | Local development overrides | Never committed; already in .gitignore |
| `NODE_VERSION` env var or `.node-version` file | — | Pin Node.js version on Render | Prevents accidental upgrades breaking the build |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Render.com | Vercel | Vercel Hobby has Fluid Compute 300s for API routes; Render free is simpler for always-on SSR; user chose Render |
| Render free tier | Render Starter ($7/mo) | Starter eliminates cold starts; free is acceptable per user decision |
| `sync: false` env vars | Committed render.yaml values | Never commit secrets to repo; always use `sync: false` |

**Installation:** No new packages needed. All tooling is existing (Next.js, npm).

---

## Architecture Patterns

### Recommended Project Structure

```
/
├── render.yaml               # Render blueprint (new — project root)
├── .env.local                # Local dev secrets (already exists, gitignored)
├── .env.example              # Document required env vars (already exists)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── extract/      # Existing — POST handler
│   │   │   ├── download/     # Existing — streaming proxy
│   │   │   ├── media/        # Existing
│   │   │   ├── health/       # NEW — shallow 200 OK for Render health check
│   │   │   │   └── route.ts
│   │   │   └── status/       # NEW — manual extraction verifier
│   │   │       └── route.ts
│   │   └── page.tsx          # May need degraded state UI when doc_id missing
│   └── lib/
│       └── instagram/
│           └── extract.ts    # Remove hardcoded fallbacks for doc_id; keep for stable values
```

### Pattern 1: render.yaml Blueprint for Next.js Free Tier

**What:** A `render.yaml` file in the project root that declares the web service with all required env vars.

**When to use:** Always — it's the IaC-first approach for Render deployments.

**Example:**
```yaml
# Source: render.com/docs/blueprint-spec + nextjs/deploy-render official example
services:
  - type: web
    name: ig-downloader
    runtime: node
    plan: free
    buildCommand: npm install && npm run build
    startCommand: npm start
    healthCheckPath: /api/health
    envVars:
      - key: NODE_VERSION
        value: 20.19.0
      - key: INSTAGRAM_GRAPHQL_DOC_ID
        sync: false
      - key: INSTAGRAM_CANARY_POST_URL
        sync: false
      - key: RATE_LIMIT_MAX
        value: "12"
      - key: RATE_LIMIT_WINDOW_MS
        value: "60000"
```

**Key points:**
- `runtime: node` — not `docker`; Render auto-detects Node.js
- `plan: free` — correct value for Render free tier
- `healthCheckPath: /api/health` — Render's built-in health check path
- `sync: false` — prompts for secret values in Render dashboard; never commits them to repo
- `NODE_ENV=production` is injected by Render automatically — do not set it in render.yaml
- `PORT` is set to `10000` by Render automatically — `next start` respects it without config

### Pattern 2: Shallow Health Check Endpoint

**What:** A `GET /api/health` route that returns 200 OK immediately. Used by Render's built-in health check to determine service readiness after deploys.

**When to use:** Always — prevents Render from routing traffic to a restarting instance.

**Example:**
```typescript
// src/app/api/health/route.ts
// Source: Next.js App Router route handler pattern (nextjs.org/docs/app/api-reference/file-conventions/route)
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return Response.json({ status: "ok" });
}
```

**Key points:**
- Must return 2xx or 3xx — Render fails health check on any other status
- 5-second response timeout — keep it fast (no downstream calls)
- Render polls every few seconds; 15 consecutive minutes of failures = deploy cancelled
- `force-dynamic` prevents Next.js from statically rendering/caching the route

### Pattern 3: Status Endpoint for Manual Extraction Verification

**What:** A `GET /api/status` route that reports config state and optionally tests extraction against the canary post URL.

**When to use:** Manual verification after deploy, or whenever extraction is suspected to be broken.

**Example:**
```typescript
// src/app/api/status/route.ts
// Source: Next.js App Router route handler pattern
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const docId = process.env.INSTAGRAM_GRAPHQL_DOC_ID;
  const canaryUrl = process.env.INSTAGRAM_CANARY_POST_URL;

  const config = {
    doc_id_configured: Boolean(docId),
    canary_url_configured: Boolean(canaryUrl),
  };

  // Optionally test extraction if canary URL is configured
  if (canaryUrl) {
    try {
      const { parseInstagramShortcode } = await import("@/lib/instagram/parse-url");
      const { extractInstagramPost } = await import("@/lib/instagram/extract");
      const shortcode = parseInstagramShortcode(canaryUrl);
      if (shortcode) {
        const post = await extractInstagramPost(shortcode);
        return Response.json({
          status: "healthy",
          config,
          canary: { success: true, type: post.type, username: post.username },
        });
      }
    } catch (err) {
      return Response.json(
        {
          status: "degraded",
          config,
          canary: { success: false, error: err instanceof Error ? err.message : "unknown" },
        },
        { status: 200 } // Still 200 — status endpoint itself is healthy; extraction is degraded
      );
    }
  }

  return Response.json({ status: "ok", config });
}
```

**Key points:**
- Always returns 200 (the endpoint is healthy; extraction state is in the body)
- `dynamic = "force-dynamic"` — must not cache; reads live env vars and makes live requests
- Canary test is optional — if `INSTAGRAM_CANARY_POST_URL` not set, returns config state only
- The canary URL should be a well-known, stable public Instagram post

### Pattern 4: Graceful Degradation for Missing doc_id

**What:** When `INSTAGRAM_GRAPHQL_DOC_ID` is not set, the extract route returns a meaningful error rather than crashing, and the UI shows a disabled state.

**Server-side (extract route already handles this):** The extract.ts already reads `INSTAGRAM_GRAPHQL_DOC_ID` at call time. The missing-doc_id case manifests as `no_data` error (extraction returns null) rather than a crash.

**UI degraded state approach:** Add a startup check in the extract route that detects missing config early and returns a specific error code. The client-side hook maps this to a UI "disabled" state.

**Example — early config check in extract route:**
```typescript
// In POST /api/extract, before processing the request:
const DOC_ID = process.env.INSTAGRAM_GRAPHQL_DOC_ID;
if (!DOC_ID) {
  return Response.json(
    { error: "Service is misconfigured. Please refresh and try again." },
    { status: 503 }
  );
}
```

**Example — UI disabled state (client component):**
The page's `error` state already renders `ErrorMessage`. A 503 response with the config message naturally flows through the existing error handling. No new UI component needed unless a more prominent "disabled" banner is desired (Claude's discretion).

### Anti-Patterns to Avoid

- **Committing secrets to render.yaml:** Never put actual values for `INSTAGRAM_GRAPHQL_DOC_ID` or similar in the file. Use `sync: false` — values are entered in the Render dashboard.
- **Using NEXT_PUBLIC_ prefix for extraction config:** These vars are inlined at build time. Server-only vars (no prefix) are what route handlers need and what the app already uses.
- **Deep health check at /api/health:** Render's health check has a 5-second timeout. Calling Instagram's API inside `/api/health` would cause flaky health checks. Use `/api/status` for deep checks (manually).
- **Hardcoded PORT:** `next start` reads Render's `PORT` env var automatically. Do not hardcode port 3000 or 10000 anywhere.
- **Using `autoDeploy: false` in render.yaml:** Keep auto-deploy enabled (default) so pushes to main auto-deploy. Only disable for projects requiring manual gating.
- **Unbounded NODE_VERSION range:** `>=20` resolves to latest major, which can break builds. Pin to a specific version like `20.19.0` or a bounded range.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Service readiness check | Custom polling logic | Render's built-in `healthCheckPath` + zero-downtime deploy | Render handles retries, failure thresholds, traffic cutover |
| Env var validation at startup | Complex validation harness | Early `if (!DOC_ID) return 503` in extract route | Sufficient for this app's needs; fail fast per request |
| Scheduled canary extraction test | Cron job / external scheduler | `/api/status` endpoint + manual check after deploy | User decided no automated deep check; manual is sufficient |
| Custom server.js | Express/Node HTTP server | `next start` built-in server | `next start` already reads `PORT`, binds to `0.0.0.0` on Render |

**Key insight:** Render's free tier with `healthCheckPath` gives zero-downtime deploys for free — no extra tooling needed.

---

## Common Pitfalls

### Pitfall 1: render.yaml Not Found at Root

**What goes wrong:** Render can't find the blueprint; deploy fails or ignores render.yaml.
**Why it happens:** `render.yaml` must be in the repository root. It will not be discovered in subdirectories.
**How to avoid:** Place `render.yaml` at project root (same level as `package.json`).
**Warning signs:** Dashboard shows "no blueprint found" or deploys without applying render.yaml settings.

### Pitfall 2: Cold Start Timeout on First Request

**What goes wrong:** First user after inactivity waits ~60 seconds while Render spins up the free tier service; the browser may time out or show a connection error.
**Why it happens:** Render free tier spins down after 15 minutes of no traffic and takes approximately 60 seconds to restart.
**How to avoid:** This is accepted per user decision. No mitigation needed. Document in the app's UI if desired (e.g., "First load may be slow on free tier").
**Warning signs:** First request after inactivity returns a Render loading page rather than the app.

### Pitfall 3: Filesystem Changes Lost on Redeploy

**What goes wrong:** Any files written to disk during runtime (logs, cached data) are lost on every redeploy, restart, or spin-down.
**Why it happens:** Render free tier has no persistent disk. Filesystem is ephemeral.
**How to avoid:** The app uses in-memory rate limiting (Map in module scope) — this is fine and already accepted. No file-based persistence exists in this codebase.
**Warning signs:** Not applicable to this app's current design.

### Pitfall 4: Rate Limiter State Lost on Cold Start

**What goes wrong:** In-memory rate limiter Map is cleared every time the service restarts/spins down. Users could bypass rate limits by triggering a cold start.
**Why it happens:** Module-scope state is process-local. Cold start = new process = empty Map.
**How to avoid:** Accepted per Phase 1 decision ("Acceptable for Phase 1"). No change needed in Phase 4.
**Warning signs:** Not a new problem introduced in Phase 4.

### Pitfall 5: NEXT_PUBLIC_ Prefix on Server-Only Vars

**What goes wrong:** Adding `NEXT_PUBLIC_` to `INSTAGRAM_GRAPHQL_DOC_ID` causes it to be inlined at build time, making runtime updates via env var ineffective without a redeploy.
**Why it happens:** Next.js inlines `NEXT_PUBLIC_` vars at `next build` time into the client bundle.
**How to avoid:** Keep all extraction config as server-only vars (no prefix). The app already does this correctly.
**Warning signs:** Changing the env var in Render dashboard doesn't change behavior until a new deploy.

### Pitfall 6: Health Check Times Out Calling Instagram

**What goes wrong:** If `/api/health` calls Instagram's API to verify extraction, it risks a 5-second timeout from Render's health checker, causing the deploy to be cancelled.
**Why it happens:** Render's health check has a hard 5-second timeout. Instagram's GraphQL endpoint can take 2-4 seconds.
**How to avoid:** `/api/health` must return 200 immediately. Extraction testing goes to `/api/status` only.
**Warning signs:** Deploy always cancelled after successful build; logs show health check timeouts.

### Pitfall 7: Missing rate-limit env vars break at startup

**What goes wrong:** If `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MS` env vars are added but `checkRateLimit` still uses hardcoded defaults, the env vars have no effect.
**Why it happens:** The current `checkRateLimit` function signature uses default parameter values (`limit = 12`, `windowMs = 60_000`). The call site in `/api/extract/route.ts` calls `checkRateLimit(ip)` without passing these values.
**How to avoid:** Read env vars at the call site in the extract route handler, passing them into `checkRateLimit`. Or read them inside `checkRateLimit` directly.
**Warning signs:** Rate limit stays at 12/min regardless of env var values.

---

## Code Examples

Verified patterns from official sources:

### render.yaml — Minimal Correct Configuration

```yaml
# Source: render.com/docs/blueprint-spec, nextjs/deploy-render official repo
services:
  - type: web
    name: ig-downloader
    runtime: node
    plan: free
    buildCommand: npm install && npm run build
    startCommand: npm start
    healthCheckPath: /api/health
    envVars:
      - key: NODE_VERSION
        value: 20.19.0
      - key: INSTAGRAM_GRAPHQL_DOC_ID
        sync: false
      - key: INSTAGRAM_CANARY_POST_URL
        sync: false
      - key: RATE_LIMIT_MAX
        value: "12"
      - key: RATE_LIMIT_WINDOW_MS
        value: "60000"
```

### /api/health — Shallow Health Check

```typescript
// src/app/api/health/route.ts
// Source: Next.js App Router route handler conventions (nextjs.org/docs/app/api-reference/file-conventions/route)
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return Response.json({ status: "ok" });
}
```

### Rate Limit Config Read from Env Vars

```typescript
// In src/app/api/extract/route.ts — updated call site
// Source: existing pattern in extract.ts (read env at call time, not module scope)
const limit = parseInt(process.env.RATE_LIMIT_MAX ?? "12", 10);
const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? "60000", 10);
const { allowed } = checkRateLimit(ip, limit, windowMs);
```

### Detecting Missing doc_id at Request Time

```typescript
// In extractInstagramPost() or in the extract route handler
// Source: existing pattern in extract.ts
const DOC_ID = process.env.INSTAGRAM_GRAPHQL_DOC_ID;
if (!DOC_ID) {
  // Either throw a specific error or return 503 from the route handler
  throw new InstagramExtractionError("missing_config");
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `publicRuntimeConfig` in next.config.js | Removed | Next.js 16 | Server-only vars in API routes still work via `process.env`; only client-accessible runtime vars are affected |
| Render auto-detects Node version | Pin via `NODE_VERSION` env var or `.node-version` file | Always best practice | Prevents unexpected Node.js major version upgrades breaking builds |
| Manual dashboard service creation | `render.yaml` blueprint | Render IaC feature | Reproducible; version-controlled; single-command deploy |

**Deprecated/outdated:**
- `pages/api/` route handlers: Project uses App Router (`src/app/api/`); the `route.ts` convention is correct.
- `publicRuntimeConfig`: Removed in Next.js 16. Not relevant — we use server-only vars.
- Hardcoded `doc_id` fallbacks in `extract.ts`: Will be removed in this phase.

---

## Open Questions

1. **Should the hardcoded fallback for doc_id in extract.ts be fully removed or kept as a last-resort default?**
   - What we know: Current code has `process.env.INSTAGRAM_GRAPHQL_DOC_ID ?? "10015901848480474"`. User decision says "graceful degradation when missing" — suggesting the app should degrade, not silently use a stale fallback.
   - What's unclear: Whether a stale hardcoded fallback would still work if Instagram hasn't rotated doc_id, which might make the degradation moot in practice.
   - Recommendation: Remove the hardcoded fallback entirely. Force explicit configuration in production. Keep a working default only in `.env.local` for local dev convenience. When `INSTAGRAM_GRAPHQL_DOC_ID` is absent from the server env, return 503 with a clear message.

2. **How does the UI "disabled state" surface to the user?**
   - What we know: User wants the app to "load successfully and gracefully" — not crash, but show a disabled state with a refresh prompt. The current error handling in `page.tsx` already renders `ErrorMessage` for any fetch error.
   - What's unclear: Whether the 503 response from extract should show a specialized banner vs. the generic error message.
   - Recommendation: Leverage the existing `ErrorMessage` component. Map 503 status to a specific client-visible message like "Service configuration issue — please refresh or try again later." No new component needed unless a full-page disabled overlay is wanted.

3. **Does the canary post need to be a specific type (photo, video, carousel)?**
   - What we know: Canary URL is configurable via env var. `/api/status` tests against it.
   - What's unclear: A single post can only verify one media type. If carousel extraction breaks but photo works, the canary won't detect it.
   - Recommendation: Use a public photo post as canary (simplest, most reliable). The `/api/status` endpoint documents this limitation — it's a smoke test, not a full regression suite. Manual verification per success criterion 3 covers all four URL types.

---

## Sources

### Primary (HIGH confidence)
- `render.com/docs/blueprint-spec` — Blueprint YAML reference; web service fields, envVars syntax, `sync: false` behavior
- `render.com/docs/health-checks` — Health check polling, 5-second timeout, 15-minute failure threshold, 2xx/3xx requirement
- `render.com/docs/free` — Spin-down after 15 minutes, ~60 second cold start, 750 instance hours/month, ephemeral filesystem
- `render.com/docs/node-version` — Node version specification methods; default 22.22.0 as of Jan 14 2026; pin via `NODE_VERSION` env var
- `render.com/docs/environment-variables` — Default injected vars: `NODE_ENV=production`, `PORT=10000`, `RENDER=true`
- `github.com/nextjs/deploy-render` — Official Next.js + Render example: `plan: free`, `npm install && npm run build`, `npm start`
- `nextjs.org/docs/app/api-reference/file-conventions/route` — App Router route handler conventions, `dynamic = "force-dynamic"`

### Secondary (MEDIUM confidence)
- `render.com/articles/how-to-deploy-next-js-applications-with-ssr-and-api-routes` — Confirmed `npm install && npm run build` + `npm start`; `next start` binds to `PORT` without custom config
- WebSearch (multiple sources) — Free tier spin-down behavior; Render `PORT=10000` default; `sync: false` prompts during blueprint creation

### Tertiary (LOW confidence)
- Community discussion: cold start "takes about one minute" — corroborated by official docs saying "spin-up process takes about one minute"

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — Official Render docs + official nextjs/deploy-render example repo
- Architecture: HIGH — render.yaml spec verified; Next.js App Router route handler pattern from official docs
- Pitfalls: MEDIUM — Most from official docs; cold start timing from community + official corroboration
- Env var behavior: HIGH — Server-only (non-NEXT_PUBLIC_) vars confirmed accessible in route handlers; existing codebase already uses this pattern correctly

**Research date:** 2026-02-26
**Valid until:** 2026-04-26 (stable infra docs; Render free tier terms could change; re-verify Node version default if > 4 weeks)
