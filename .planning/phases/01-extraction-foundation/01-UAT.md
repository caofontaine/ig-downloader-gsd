---
status: diagnosed
phase: 01-extraction-foundation
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md]
started: 2026-02-25T23:50:00Z
updated: 2026-02-25T23:50:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Dev server starts
expected: Run `npm run dev` in the project root. The Next.js dev server starts on localhost:3000 without errors. Visiting http://localhost:3000 shows the default Next.js page.
result: pass

### 2. Extract API returns metadata for a public Instagram post
expected: Run: `curl -X POST http://localhost:3000/api/extract -H "Content-Type: application/json" -d '{"url": "https://www.instagram.com/p/PASTE_A_REAL_PUBLIC_POST_SHORTCODE/"}'` — returns JSON with `shortcode`, `type`, `username`, and `items` array containing at least one entry with `url`, `width`, `height`.
result: issue
reported: "I used DVMyg6bkbmD as the shortcode and received {\"error\":\"Instagram API response format changed: [\\n  {\\n    \\\"code\\\": \\\"invalid_value\\\",\\n    \\\"values\\\": [\\n      \\\"GraphImage\\\",\\n      \\\"GraphVideo\\\",\\n      \\\"GraphSidecar\\\"\\n    ],\\n    \\\"path\\\": [\\n      \\\"__typename\\\"\\n    ],\\n    \\\"message\\\": \\\"Invalid input\\\"\\n  }\\n]\"}"
severity: blocker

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
passed: 4
issues: 1
pending: 0
skipped: 0

## Gaps

- truth: "POST /api/extract with a valid public Instagram post URL returns JSON with shortcode, type, username, and items array"
  status: failed
  reason: "User reported: Zod validation fails on __typename field — Instagram's API returns a typename not in the enum [GraphImage, GraphVideo, GraphSidecar]. The XdtShortcodeMediaSchema rejects the response."
  severity: blocker
  test: 2
  root_cause: "Instagram's xdt_shortcode_media endpoint now returns XDT-prefixed typenames (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar) instead of legacy Graph-prefixed values. Zod enum and normalizePost comparisons use the old values."
  artifacts:
    - path: "src/lib/instagram/types.ts"
      issue: "Line 74: z.enum uses [GraphImage, GraphVideo, GraphSidecar] instead of [XDTGraphImage, XDTGraphVideo, XDTGraphSidecar]"
    - path: "src/lib/instagram/extract.ts"
      issue: "Lines 60, 62: normalizePost comparisons use GraphSidecar/GraphVideo instead of XDTGraphSidecar/XDTGraphVideo"
  missing:
    - "Update __typename enum to XDT-prefixed values in Zod schema"
    - "Update normalizePost typename comparisons in extract.ts"
  debug_session: ".planning/debug/zod-typename-validation-failure.md"
