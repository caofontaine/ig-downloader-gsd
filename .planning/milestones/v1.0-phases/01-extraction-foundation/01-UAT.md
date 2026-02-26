---
status: complete
phase: 01-extraction-foundation
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md]
started: 2026-02-25T23:50:00Z
updated: 2026-02-26T00:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Dev server starts
expected: Run `npm run dev` in the project root. The Next.js dev server starts on localhost:3000 without errors. Visiting http://localhost:3000 shows the default Next.js page.
result: pass

### 2. Extract API returns metadata for a public Instagram post
expected: Run: `curl -X POST http://localhost:3000/api/extract -H "Content-Type: application/json" -d '{"url": "https://www.instagram.com/p/DVMyg6bkbmD/"}'` — returns JSON with `shortcode`, `type`, `username`, and `items` array containing at least one entry with `url`, `width`, `height`.
result: pass (retest after fix 01-03)

### 3. Extract API rejects invalid URL
expected: Run: `curl -X POST http://localhost:3000/api/extract -H "Content-Type: application/json" -d '{"url": "https://example.com/not-instagram"}'` — returns HTTP 400 with `{"error": "Invalid Instagram URL."}`.
result: pass

### 4. Download proxy rejects non-CDN URL (SSRF protection)
expected: Run: `curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000/api/download?url=https://evil.com/payload"` — returns HTTP 400 with error about invalid media URL.
result: pass

### 5. Rate limiting returns 429 after threshold
expected: Send 13+ rapid requests to /api/extract from the same IP. The first 12 return normal responses (200 or 400). Request 13+ returns HTTP 429 with a human-readable rate limit message.
result: pass

## Summary

total: 5
passed: 5
issues: 0
pending: 0
skipped: 0

## Gaps

[none — all gaps resolved by fix 01-03]
