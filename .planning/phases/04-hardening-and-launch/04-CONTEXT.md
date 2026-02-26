# Phase 4: Hardening and Launch - Context

**Gathered:** 2026-02-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Deploy the working app to production, add health monitoring for extraction breakage detection, validate all URL formats end-to-end on the live deployment, and externalize volatile config to environment variables. No new user-facing features — this phase hardens what exists.

</domain>

<decisions>
## Implementation Decisions

### Deployment target
- Deploy to Render.com using a `render.yaml` blueprint file
- Free tier web service (cold starts acceptable)
- Use default `.onrender.com` subdomain (no custom domain)
- Blueprint defines web service only — no cron jobs or additional services

### Config management
- Externalize `doc_id` to an environment variable — this is the primary volatile extraction config
- Rate limit config (requests per window, window duration) also externalized to env vars
- Other extraction params (headers, user-agent, API URL) stay hardcoded in code — stable enough
- If `doc_id` env var is missing: app starts successfully but UI enters a disabled/degraded state with a message telling the user the app didn't load properly and to refresh
- No crash-on-missing-config — graceful degradation over hard failure

### Health monitoring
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

</decisions>

<specifics>
## Specific Ideas

- User wants the app to "load successfully and gracefully" even when misconfigured — not a hard crash, but a visible disabled state with a refresh prompt
- Status endpoint should serve double duty: config health check AND manual extraction verification

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-hardening-and-launch*
*Context gathered: 2026-02-26*
