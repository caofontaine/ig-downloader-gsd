# Phase 2: Core UI and Download Flow - Context

**Gathered:** 2026-02-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the complete user-facing flow: URL input, media preview, and download for photos, videos, and carousels. Includes client-side validation, typed error messages, and mobile responsiveness. Instagram branding/gradient theming, dark mode, ZIP download, and file naming conventions are Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Page layout
- Single centered column, narrow max-width (~480px)
- Light header at top: app name/logo + one-liner tagline
- Input field vertically centered on initial load (no results yet)
- Input shifts to top when results appear, results below
- No footer, no instructions, no extra content

### Media previews
- Photos: full-width within the column, maintaining aspect ratio, download button below
- Videos: still-frame thumbnail with play icon overlay, click plays inline, download button separate from playback
- Carousels: horizontal slider with left/right arrows and dot indicators, one item visible at a time, each item has its own download button
- Metadata per item: media type (photo/video) and dimensions
- Carousels show per-item type labels (photo or video) for each slide

### Input and fetch flow
- Paste URL + explicit submit (Enter key or Fetch button)
- No auto-fetch on paste
- Loading state: pulsing skeleton placeholder using Instagram gradient colors (pink/purple/orange) instead of gray
- Client-side URL validation on submit only (no real-time validation while typing)
- New URL submission replaces previous results immediately (clear old, show loading, display new)

### Error presentation
- Errors display inline below the input field, in the results area
- Minimal and factual tone — short, no fluff
- Red text with warning/error icon
- Rate limit message: "Too many requests. Please wait and try again." (no countdown timer)
- Four error types: invalid URL, private post, post not found, rate limit exceeded

### Claude's Discretion
- Exact skeleton placeholder shape and animation timing
- Button styling and hover states
- Carousel arrow/dot indicator design
- Spacing, typography, and color choices (beyond the gradient skeleton)
- Download button placement relative to metadata
- Transition animation when input shifts from center to top

</decisions>

<specifics>
## Specific Ideas

- Loading skeleton should pulse with Instagram's signature gradient (pink/purple/orange) rather than standard gray — gives personality even before branding phase
- Carousel navigation should feel like Instagram's own slider (familiar pattern)
- The initial centered-input state should feel inviting and focused, like a search engine landing page

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-core-ui-and-download-flow*
*Context gathered: 2026-02-26*
