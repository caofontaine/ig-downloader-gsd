# Phase 3: Polish and Differentiators - Context

**Gathered:** 2026-02-26
**Status:** Ready for planning

<domain>
## Phase Boundary

The app looks and feels like a premium Instagram-native tool. This phase adds gradient branding, dark mode, ZIP download for carousels, and descriptive file naming. No new pages, no new extraction logic, no new URL types — purely visual polish and enhanced download UX on the existing flow.

</domain>

<decisions>
## Implementation Decisions

### Gradient branding
- Thin accent stripe at the top of the page or below the header — not a full-width gradient bar
- Soft and modern tone: lighter, pastel version of Instagram's pink/purple/orange gradient — premium and understated, not bold/saturated
- Gradient stays in the header/logo area only — no gradient on buttons, links, or other UI elements
- Do NOT apply gradient to text — the app title stays solid-colored

### Dark mode behavior
- Default to light mode on first visit — do NOT detect system preference
- Toggle placed near the footer — accessible but unobtrusive
- Gradient accent stripe remains identical in dark mode (same colors, same saturation — pops against dark background)
- Persist user's dark mode preference in localStorage across sessions
- Theme switch happens without page reload

### ZIP download UX
- "Download All" button appears below the carousel items — user sees all content first
- Individual download buttons on each carousel item remain alongside "Download All" — user can choose either
- ZIP creation happens client-side in the browser (JSZip or similar) — no extra server load
- Button shows spinner + "Creating ZIP..." text during ZIP creation — no progress bar needed

### Claude's Discretion
- File naming format implementation details (the spec says `username_timestamp.ext` and `username_date_shortcode.zip` — Claude handles the exact timestamp format and edge cases)
- Dark mode color palette for non-gradient elements (backgrounds, text, cards, borders)
- Exact gradient colors and stripe thickness
- Loading/error state styling in dark mode

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-polish-and-differentiators*
*Context gathered: 2026-02-26*
