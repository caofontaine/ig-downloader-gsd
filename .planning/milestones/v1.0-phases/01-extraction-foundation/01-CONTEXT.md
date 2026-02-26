# Phase 1: Extraction Foundation - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

A working server-side extraction layer that resolves any public Instagram post shortcode to typed media metadata, with rate limiting and streaming download proxy. No UI in this phase — this is the foundation that Phase 2's frontend will call.

</domain>

<decisions>
## Implementation Decisions

### Rate limit policy
- Moderate rate limit: 10-15 requests per minute per IP
- Applied to both `/api/extract` and `/api/download` endpoints
- 429 response with a simple, human-readable message (no countdown timer)
- In-memory rate limit state — resets on server restart, no external store needed

### Extracted metadata
- Minimal extraction: media URLs, media type (photo/video/carousel), and dimensions
- Also capture username and post timestamp — needed by Phase 3 for file naming
- Carousel posts: nested structure with parent object (shortcode, username, timestamp) containing a children array of individual media items
- No caption, engagement counts, or display name in Phase 1

### Download proxy behavior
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

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. User wants Phase 1 kept lean and focused on proving extraction works.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-extraction-foundation*
*Context gathered: 2026-02-25*
