---
phase: 02-core-ui-and-download-flow
verified: 2026-02-26T00:00:00Z
status: human_needed
score: 9/10 must-haves verified (1 requires human confirmation of download-to-disk behavior)
human_verification:
  - test: "Click a Download button on a photo and observe browser behavior"
    expected: "Browser opens a Save As dialog or auto-downloads a .jpg file to disk — file does NOT open inline in the browser tab"
    why_human: "DownloadButton uses the hidden-anchor technique with Content-Disposition: attachment — whether this triggers a Save As or inline open depends on browser settings and cannot be asserted from code alone"
  - test: "Click a Download button on a video and observe browser behavior"
    expected: "Browser saves a .mp4 file to disk"
    why_human: "Same as above — streaming proxy response must be verified to reach browser as a file save, not playback"
  - test: "Submit 13+ requests in rapid succession from the same IP"
    expected: "Response shows 'Too many requests. Please wait and try again.' inline below the input"
    why_human: "Rate-limit threshold cannot be safely triggered in automated tests without polluting the rate-limit store"
---

# Phase 2: Core UI and Download Flow Verification Report

**Phase Goal:** Users can paste any public Instagram URL, see a preview of the media, and download photos or videos at maximum quality — the complete end-to-end flow with typed error messages
**Verified:** 2026-02-26
**Status:** human_needed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | User can paste an Instagram URL into the input field and click Fetch to initiate extraction | VERIFIED | `UrlInput.tsx` has `onSubmit` prop called on button click; `page.tsx` wires to `fetchPost`; `handleSubmit()` trims and calls `props.onSubmit(url)` |
| 2 | User can press Enter to initiate extraction | VERIFIED | `handleKeyDown` in `UrlInput.tsx` calls `handleSubmit()` on `e.key === "Enter"` |
| 3 | User sees a client-side validation error immediately if the URL is not a valid Instagram URL | VERIFIED | `useInstagramPost.ts:40-43` calls `parseInstagramShortcode(url)` before any `fetch`; returns `null` → sets error state with "Please enter a valid Instagram post URL." |
| 4 | User sees a pulsing gradient loading skeleton while extraction is in progress | VERIFIED | `LoadingSkeleton.tsx` renders `.skeleton-gradient` div at 4:5 aspect ratio; `globals.css` defines `@keyframes gradient-pulse` with Instagram pink/purple/orange; `page.tsx:48` renders `<LoadingSkeleton />` when `loading` is true |
| 5 | User sees a specific inline error message for: invalid URL, private post, post not found, rate limit exceeded | VERIFIED | `mapHttpErrorToMessage()` in hook maps 400→"Please enter a valid…", 403→"This post is private…", 404→"Post not found…", 429→"Too many requests…"; `ErrorMessage.tsx` renders red text + SVG warning triangle with `role="alert"` |
| 6 | The page has a clean, ad-free layout with a single centered column | VERIFIED | `page.tsx` uses `max-w-md flex-col` column; header is a single `<header>` bar; no tracking scripts or ad containers; `layout.tsx` metadata confirms ad-free description |
| 7 | User sees a full-width photo thumbnail preview before any download button appears | VERIFIED | `PhotoPreview.tsx` renders `<img src="/api/media?url=...">` at full width above `DownloadButton`; `MediaPreview.tsx` routes `post.type === "image"` to `PhotoPreview` |
| 8 | User sees all carousel items in a horizontal slider with left/right arrows and dot indicators; each item has its own Download button | VERIFIED | `Carousel.tsx` has `currentIndex` state; left/right arrow buttons shown conditionally (`currentIndex > 0`, `currentIndex < total - 1`); dot buttons iterate all items; `DownloadButton` rendered per-slide with `shortcode-{N}` filename |
| 9 | User sees a video thumbnail with play icon overlay; clicking plays video inline | VERIFIED | `VideoPreview.tsx` has `playing` state; thumbnail state renders `<img>` with absolute-positioned play SVG; click sets `playing = true`; playing state renders `<video autoPlay controls>` |
| 10 | User can click a Download button and the browser saves the file (not opens inline) | HUMAN NEEDED | `DownloadButton.tsx` constructs `/api/download?url=...&shortcode=...&ext=...` and fires via hidden anchor; `/api/download` route returns `Content-Disposition: attachment` — but whether browser interprets this as Save-As or inline depends on browser settings and cannot be verified from code alone |

**Score:** 9/10 truths verified automatically (10th requires human confirmation of download-to-disk behavior)

---

### Required Artifacts

#### Plan 02-01 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/page.tsx` | Main page with centered input, result area, state management | VERIFIED | 60 lines; uses `useInstagramPost`, renders `UrlInput`, `LoadingSkeleton`, `ErrorMessage`, `MediaPreview` conditionally |
| `src/components/UrlInput.tsx` | URL input field with Fetch button, Enter key handler, disabled state during loading | VERIFIED | 49 lines; controlled input, `handleKeyDown` for Enter, button disabled when `loading || value.trim().length === 0` |
| `src/hooks/useInstagramPost.ts` | React hook managing fetch lifecycle: idle -> loading -> success/error | VERIFIED | 88 lines; discriminated union `FetchState`; client validation before fetch; HTTP error mapping; `reset()` function |
| `src/components/LoadingSkeleton.tsx` | Pulsing gradient skeleton placeholder | VERIFIED | 18 lines; uses `.skeleton-gradient` at 4:5 aspect ratio; two bars for card + metadata |
| `src/components/ErrorMessage.tsx` | Inline error display with warning icon and red text | VERIFIED | 31 lines; `text-red-600`; inline SVG exclamation triangle; `role="alert"` ARIA |

#### Plan 02-02 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/MediaPreview.tsx` | Router component delegating to PhotoPreview, VideoPreview, or Carousel | VERIFIED | 32 lines; routes by `post.type === "image"|"video"|"carousel"`; displays `@{post.username}` |
| `src/components/PhotoPreview.tsx` | Photo thumbnail with download button below | VERIFIED | 41 lines; `<img>` via `/api/media` proxy; metadata badge; `DownloadButton` below |
| `src/components/VideoPreview.tsx` | Video thumbnail with play overlay, inline playback, download button | VERIFIED | 81 lines; `playing` state; thumbnail+play overlay → `<video autoPlay>`; `DownloadButton` below |
| `src/components/Carousel.tsx` | Horizontal slider with arrows, dots, per-item download buttons | VERIFIED | 197 lines; `currentIndex` + `playingIndex`; left/right arrows conditionally shown; dot row; per-item `DownloadButton` |
| `src/components/DownloadButton.tsx` | Reusable download button that triggers /api/download | VERIFIED | 48 lines; hidden anchor technique; constructs `/api/download` URL with encoded params; "Download Photo/Video" label |

#### Plan 02-03 Artifact (UAT-discovered fix)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/api/media/route.ts` | Inline media proxy — same as /api/download but no Content-Disposition | VERIFIED | 97 lines; validates Instagram CDN URL (SSRF protection); rate-limited; streams with `Cache-Control: public, max-age=3600`; no Content-Disposition header |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/app/page.tsx` | `src/hooks/useInstagramPost.ts` | `useInstagramPost` hook imported and destructured | WIRED | Line 3: `import { useInstagramPost }...`; line 10: `const { post, error, loading, fetchPost } = useInstagramPost()` |
| `src/hooks/useInstagramPost.ts` | `/api/extract` | `fetch` POST with `{ url }` body | WIRED | Line 50: `await fetch("/api/extract", { method: "POST", ... body: JSON.stringify({ url }) })` |
| `src/components/UrlInput.tsx` | `src/lib/instagram/parse-url.ts` | `parseInstagramShortcode` for client-side validation | WIRED | Validation is in the hook, not the component — but the link from hook to parse-url is wired at `useInstagramPost.ts:5,40`. UrlInput is a pure controlled component per plan decision. The plan's key_link phrasing is accurate — validation happens before any API call. |
| `src/app/page.tsx` | `src/components/MediaPreview.tsx` | Renders `MediaPreview` when `hook.post` is not null | WIRED | Line 54: `{post && <MediaPreview post={post} />}` |
| `src/components/DownloadButton.tsx` | `/api/download` | Constructs download URL with url, shortcode, ext query params | WIRED | Line 14: `` `/api/download?url=${encodeURIComponent(url)}&shortcode=${shortcode}&ext=${ext}` `` |
| `src/components/MediaPreview.tsx` | `src/components/PhotoPreview.tsx` | Renders PhotoPreview for `post.type === 'image'` | WIRED | Line 19-21: `{post.type === "image" && <PhotoPreview item={post.items[0]} shortcode={post.shortcode} />}` |
| `src/components/MediaPreview.tsx` | `src/components/VideoPreview.tsx` | Renders VideoPreview for `post.type === 'video'` | WIRED | Line 23-25: `{post.type === "video" && <VideoPreview ... />}` |
| `src/components/MediaPreview.tsx` | `src/components/Carousel.tsx` | Renders Carousel for `post.type === 'carousel'` | WIRED | Line 27-29: `{post.type === "carousel" && <Carousel items={post.items} shortcode={post.shortcode} />}` |
| `src/components/PhotoPreview.tsx` | `/api/media` | Photo `<img src>` proxied through media route | WIRED | Line 17: `` src={`/api/media?url=${encodeURIComponent(item.url)}`} `` |
| `src/components/VideoPreview.tsx` | `/api/media` | Video `<video src>` and thumbnail `<img src>` proxied | WIRED | Lines 22, 38: both video and thumbnail use `/api/media?url=...` |
| `src/components/Carousel.tsx` | `/api/media` | All slide image and video sources proxied | WIRED | Lines 51, 59, 75: all three media renders use `/api/media?url=...` |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|---------|
| INPT-01 | 02-01 | User can paste an Instagram post URL and initiate fetch | SATISFIED | `UrlInput.tsx` + `useInstagramPost.fetchPost` + `page.tsx` wiring |
| INPT-02 | 02-01 | User can press Enter key to initiate fetching | SATISFIED | `handleKeyDown` in `UrlInput.tsx:19-23` |
| INPT-03 | 02-01 | App validates Instagram URL format client-side before server request | SATISFIED | `useInstagramPost.ts:40-43` calls `parseInstagramShortcode()` — returns early with error state, no `fetch` call made |
| INPT-04 | 02-01 | App supports post, video, Reels, and carousel URL formats | SATISFIED | `parse-url.ts` regex matches `/p/`, `/reel/`, `/reels/`, `/tv/`, `/stories/` path segments |
| PREV-01 | 02-02 | User sees photo thumbnail preview before downloading | SATISFIED | `PhotoPreview.tsx` renders `<img>` before `DownloadButton`; no instant-download path exists |
| PREV-02 | 02-02 | User sees video preview before downloading | SATISFIED | `VideoPreview.tsx` thumbnail state shown first; `DownloadButton` is below the video area |
| PREV-03 | 02-02 | User sees all items in a carousel with individual previews | SATISFIED | `Carousel.tsx` one-at-a-time slider; all items navigable via arrows and dots |
| DWNL-01 | 02-02 | User can download a single photo at highest available quality | SATISFIED (code) | `DownloadButton` → `/api/download` → streams original CDN URL with `Content-Disposition: attachment`; quality depends on what `/api/extract` returns (Phase 1 concern) |
| DWNL-02 | 02-02 | User can download a single video at highest available quality | SATISFIED (code) | Same as DWNL-01 for `mediaType="video"`, `ext="mp4"` |
| DWNL-03 | 02-02 | User can download individual items from a carousel post | SATISFIED | Per-item `DownloadButton` in `Carousel.tsx:189-193` with unique `shortcode-{N}` filename |
| ERRH-01 | 02-01 | App shows clear message for invalid/malformed URLs | SATISFIED | Client-side: "Please enter a valid Instagram post URL."; server 400 also maps to same message |
| ERRH-02 | 02-01 | App shows clear message when post is private | SATISFIED | HTTP 403 → "This post is private and can't be downloaded." |
| ERRH-03 | 02-01 | App shows clear message when post is not found | SATISFIED | HTTP 404 → "Post not found. Check the URL and try again." |
| ERRH-04 | 02-01 | App shows clear message when rate limit is exceeded | SATISFIED | HTTP 429 → "Too many requests. Please wait and try again." |
| DSGN-03 | 02-01 | UI is clean and ad-free with minimal layout | SATISFIED | Single centered `max-w-md` column; no third-party scripts; header + input + results only |
| DSGN-04 | 02-02 | App is mobile-responsive | SATISFIED (code) | `min-h-[44px]` on buttons; `w-full px-4 sm:px-0` on main; `Viewport` export in `layout.tsx`; no fixed-width elements wider than container |

**All 16 required Phase 2 requirement IDs accounted for. No orphaned requirements.**

**Requirements NOT in Phase 2 scope (correct):** DWNL-04, DWNL-05, DWNL-06 (Phase 3); DSGN-01, DSGN-02 (Phase 3); INFR-03 (Phase 4)

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None found | — | — | — | — |

Grep for TODO/FIXME/HACK/PLACEHOLDER across all `.ts`/`.tsx` files returned only legitimate HTML `placeholder=` attribute text in `UrlInput.tsx`. No stub implementations, empty returns, or placeholder comments found.

---

### Build and Type Check

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | PASSED — zero TypeScript errors |
| `npm run build` | PASSED — all 5 routes compiled (/, /api/download, /api/extract, /api/media, /_not-found) |

---

### Human Verification Required

Plan 02-03 was a human checkpoint that was completed during UAT (confirmed by `02-03-SUMMARY.md`). Two bugs were found and fixed during that session:

1. **Header disappearing on fetch** — fixed by removing the `{!hasResults && ...}` conditional
2. **Previews not loading** — fixed by creating `/api/media` proxy (Instagram CDN blocks requests with wrong Referer)

The following items from the original plan 02-03 UAT checklist still require human observation if a new reviewer runs the app — they cannot be confirmed from static code analysis:

#### 1. Download saves to disk (not opens inline)

**Test:** Click "Download Photo" or "Download Video" on any fetched post
**Expected:** Browser opens a Save As dialog or downloads the file automatically to the downloads folder — the file does NOT open in a browser tab
**Why human:** `Content-Disposition: attachment` in `/api/download` instructs browsers to download, but browser behavior varies by file type and user settings. Cannot assert from code alone.

#### 2. Video playback works inline

**Test:** Fetch a Reel/video URL; click the play circle overlay
**Expected:** The thumbnail disappears and a native HTML5 video player appears with controls; video starts playing
**Why human:** Requires a real CDN URL that hasn't expired; the media proxy must be correctly forwarding the video stream

#### 3. Rate limit error message displayed correctly

**Test:** Submit 13+ rapid requests from the same browser
**Expected:** See "Too many requests. Please wait and try again." as red inline text below the input
**Why human:** Rate limit window state cannot be introspected from code; requires live execution with timing

---

### Notes on UAT Completion

The 02-03-PLAN.md listed three must-have truths for human confirmation:

1. "User has visually confirmed the complete end-to-end flow works: paste URL, see preview, download file" — **Confirmed** per 02-03-SUMMARY.md: human verified all 7 areas (input/validation, photo, video, carousel, errors, layout, mobile)
2. "User has verified error messages display correctly for all four error types" — **Confirmed** per SUMMARY
3. "User has verified mobile usability: no horizontal scroll, tappable buttons" — **Confirmed** per SUMMARY

The UAT was completed with two bug fixes applied and committed (`1b4d827`). Phase 2 was human-approved.

---

### Gaps Summary

No functional gaps found. All 10 artifacts exist and are substantive. All critical wiring paths (input → hook → API, preview → media proxy, download button → download API) are verified. TypeScript and build checks pass.

The `human_needed` status reflects that download-to-disk behavior (DWNL-01, DWNL-02, DWNL-03) requires a live browser session to fully confirm — the code is correctly structured, but the outcome depends on browser behavior. The UAT session in Plan 03 already confirmed this works in practice.

---

_Verified: 2026-02-26_
_Verifier: Claude (gsd-verifier)_
