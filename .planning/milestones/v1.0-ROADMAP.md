# Roadmap: IG Downloader

## Overview

Four phases from extraction layer to public launch. Phase 1 proves the riskiest part first — Instagram media extraction — before any UI exists. Phase 2 builds the complete user-facing flow on that foundation. Phase 3 layers in the differentiators (dark mode, ZIP downloads, branding) that separate this from every ad-laden competitor. Phase 4 hardens the product for production: monitoring, health checks, and validated deployment.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Extraction Foundation** - Prove Instagram media extraction works with rate limiting and streaming proxy before building any UI (completed 2026-02-25)
- [ ] **Phase 2: Core UI and Download Flow** - Build the complete user-facing flow: URL input, media preview, download proxy, and error handling
- [x] **Phase 3: Polish and Differentiators** - Add dark mode, Instagram branding, ZIP carousel download, and file naming (completed 2026-02-26)
- [x] **Phase 4: Hardening and Launch** - Health monitoring, end-to-end validation, and public deployment (completed 2026-02-26)

## Phase Details

### Phase 1: Extraction Foundation
**Goal**: A working server-side extraction layer that resolves any public Instagram post shortcode to typed media metadata, with rate limiting and streaming proxy in place before any UI exists
**Depends on**: Nothing (first phase)
**Requirements**: INFR-01, INFR-02
**Success Criteria** (what must be TRUE):
  1. A developer can call the `/api/extract` endpoint with a valid Instagram shortcode and receive normalized photo, video, and carousel metadata with correct media URLs
  2. The `/api/download` endpoint streams a file from Instagram CDN to the browser without buffering the full content in server memory
  3. Calling `/api/extract` more than the rate limit threshold from the same IP within the window returns a 429 response with a human-readable message
  4. The Instagram extraction logic lives in an isolated `lib/instagram/extract.ts` module behind a stable interface — changing `doc_id` or request headers requires editing only that file
  5. A large video file (50MB+) downloads to completion without a timeout error on the chosen deployment platform
**Plans**: 3 plans
- [x] 01-01-PLAN.md — Project scaffold, type contracts, and utilities (URL parser, rate limiter)
- [x] 01-02-PLAN.md — Instagram extraction module and API route handlers
- [x] 01-03-PLAN.md — XDT typename fix: restored /api/extract for real Instagram posts (gap closure)

### Phase 2: Core UI and Download Flow
**Goal**: Users can paste any public Instagram URL, see a preview of the media, and download photos or videos at maximum quality — the complete end-to-end flow with typed error messages
**Depends on**: Phase 1
**Requirements**: INPT-01, INPT-02, INPT-03, INPT-04, PREV-01, PREV-02, PREV-03, DWNL-01, DWNL-02, DWNL-03, ERRH-01, ERRH-02, ERRH-03, ERRH-04, DSGN-03, DSGN-04
**Success Criteria** (what must be TRUE):
  1. User can paste a post, video, Reels, or carousel URL into the input field, press Enter or click Fetch, and see a media preview within a few seconds
  2. User sees an image thumbnail before any download button appears — there is no instant-download without preview
  3. User can click a Download button for a photo or video and the browser saves the file to disk (not opens it inline)
  4. User sees all items in a carousel with individual download buttons for each item
  5. User sees a specific, helpful error message for each failure mode: invalid URL format, private post, post not found, and rate limit exceeded
  6. The app is usable on a mobile screen (no horizontal scroll, tappable buttons)
**Plans**: 3 plans
- [ ] 02-01-PLAN.md — Page layout, URL input with validation, fetch hook, loading skeleton, and error display
- [ ] 02-02-PLAN.md — Media previews (photo, video, carousel), download buttons, and mobile responsiveness
- [ ] 02-03-PLAN.md — End-to-end visual and functional verification checkpoint

### Phase 3: Polish and Differentiators
**Goal**: The app looks and feels like a premium Instagram-native tool — gradient branding, dark mode, ZIP download for carousels, and correctly named downloaded files
**Depends on**: Phase 2
**Requirements**: DWNL-04, DWNL-05, DWNL-06, DSGN-01, DSGN-02
**Success Criteria** (what must be TRUE):
  1. User sees Instagram-style pink/purple/orange gradient branding throughout the app that immediately evokes the platform
  2. User can toggle dark mode and the entire UI switches — including the gradient treatment — without a page reload
  3. User can click "Download All" on a carousel post and receive a ZIP file containing all items
  4. Downloaded files are named `username_timestamp.ext` for single items and `username_date_shortcode.zip` for carousel ZIPs — not random hashes or unnamed blobs
**Plans**: 3 plans
- [ ] 03-01-PLAN.md — Dark mode infrastructure, gradient accent stripe, and component theme updates
- [ ] 03-02-PLAN.md — Descriptive file naming convention and carousel ZIP download
- [ ] 03-03-PLAN.md — Visual and functional verification checkpoint

### Phase 4: Hardening and Launch
**Goal**: The app is publicly deployed, monitored for extraction breakage, and validated against every URL format and edge case before real users arrive
**Depends on**: Phase 3
**Requirements**: INFR-03
**Success Criteria** (what must be TRUE):
  1. The app is live at a public URL, accessible to anyone without a login
  2. Render's built-in health check monitors app liveness, and a manual `/api/status` endpoint lets operators verify extraction config and optionally test against a canary post
  3. All four URL format types (post, video, Reels, carousel) have been manually verified end-to-end on the production deployment
  4. The `doc_id` and other volatile extraction config values are stored in environment variables — updating them requires no code deploy, only an env var change
**Plans**: 2 plans
- [ ] 04-01-PLAN.md — Config externalization, health/status endpoints, render.yaml blueprint, and 503 degradation
- [ ] 04-02-PLAN.md — Production build verification and Render.com deployment with end-to-end URL format validation

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Extraction Foundation | 3/3 | Complete   | 2026-02-26 |
| 2. Core UI and Download Flow | 2/3 | In Progress|  |
| 3. Polish and Differentiators | 3/3 | Complete   | 2026-02-26 |
| 4. Hardening and Launch | 2/2 | Complete   | 2026-02-26 |
