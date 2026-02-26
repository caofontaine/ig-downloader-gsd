# Requirements: IG Downloader

**Defined:** 2026-02-25
**Core Value:** Users can paste any public Instagram post URL and download the media at maximum quality — quickly, reliably, and without ads or jank.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Input

- [x] **INPT-01**: User can paste an Instagram post URL and initiate fetch
- [x] **INPT-02**: User can press Enter key to initiate fetching
- [x] **INPT-03**: App validates Instagram URL format client-side before server request
- [x] **INPT-04**: App supports post, video, Reels, and carousel URL formats

### Preview

- [x] **PREV-01**: User sees photo thumbnail preview before downloading
- [x] **PREV-02**: User sees video preview before downloading
- [x] **PREV-03**: User sees all items in a carousel with individual previews

### Download

- [x] **DWNL-01**: User can download a single photo at highest available quality
- [x] **DWNL-02**: User can download a single video at highest available quality
- [x] **DWNL-03**: User can download individual items from a carousel post
- [x] **DWNL-04**: User can download all carousel items at once
- [x] **DWNL-05**: Carousel "Download All" delivers a ZIP file containing all items
- [x] **DWNL-06**: Downloaded files follow naming convention: `username_timestamp.ext` for single items, `username_timestamp_x.ext` for carousel items, `username_date_shortcode.zip` for ZIP

### Error Handling

- [x] **ERRH-01**: App shows clear message for invalid/malformed URLs
- [x] **ERRH-02**: App shows clear message when post is private
- [x] **ERRH-03**: App shows clear message when post is not found
- [x] **ERRH-04**: App shows clear message when rate limit is exceeded

### Design

- [x] **DSGN-01**: App uses Instagram-inspired gradient branding (pinks/purples/oranges)
- [x] **DSGN-02**: App supports dark mode with theme toggle
- [x] **DSGN-03**: UI is clean and ad-free with minimal layout (input + button + results)
- [x] **DSGN-04**: App is mobile-responsive

### Infrastructure

- [x] **INFR-01**: API is rate-limited per IP to prevent abuse
- [x] **INFR-02**: Downloads are server-proxied with streaming (not buffered)
- [x] **INFR-03**: App is deployed and publicly accessible

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Stories

- **STOR-01**: User can download Instagram Stories from public profiles (requires authenticated session)

### Advanced

- **ADVN-01**: User can process multiple URLs in batch
- **ADVN-02**: User can view download history in the browser
- **ADVN-03**: Caption displayed alongside media preview

## Out of Scope

| Feature | Reason |
|---------|--------|
| Instagram Stories download | Requires authenticated session — deferred to v1.5/v2 |
| Private post access | No Instagram login/auth flow in v1 |
| Download history | Requires persistent storage or user accounts |
| Mobile-native app | Web-first approach |
| Batch URL processing | Rethinks rate limiting; increases abuse surface |
| Shortcode-only input | Full URL is clear enough; shortcode detection adds edge cases |
| User accounts / login | Not needed for core functionality |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INPT-01 | Phase 2 | Complete |
| INPT-02 | Phase 2 | Complete |
| INPT-03 | Phase 2 | Complete |
| INPT-04 | Phase 2 | Complete |
| PREV-01 | Phase 2 | Complete |
| PREV-02 | Phase 2 | Complete |
| PREV-03 | Phase 2 | Complete |
| DWNL-01 | Phase 2 | Complete |
| DWNL-02 | Phase 2 | Complete |
| DWNL-03 | Phase 2 | Complete |
| DWNL-04 | Phase 3 | Complete |
| DWNL-05 | Phase 3 | Complete |
| DWNL-06 | Phase 3 | Complete |
| ERRH-01 | Phase 2 | Complete |
| ERRH-02 | Phase 2 | Complete |
| ERRH-03 | Phase 2 | Complete |
| ERRH-04 | Phase 2 | Complete |
| DSGN-01 | Phase 3 | Complete |
| DSGN-02 | Phase 3 | Complete |
| DSGN-03 | Phase 2 | Complete |
| DSGN-04 | Phase 2 | Complete |
| INFR-01 | Phase 1 | Complete |
| INFR-02 | Phase 1 | Complete |
| INFR-03 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 24 total
- Mapped to phases: 24
- Unmapped: 0

---
*Requirements defined: 2026-02-25*
*Last updated: 2026-02-25 after roadmap creation*
