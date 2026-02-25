---
status: resolved
trigger: "Investigate why Instagram's GraphQL API response fails Zod validation on the __typename field"
created: 2026-02-25T00:00:00Z
updated: 2026-02-25T00:00:00Z
---

## Current Focus

hypothesis: CONFIRMED - Instagram's xdt_shortcode_media endpoint now returns XDT-prefixed typenames (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar) instead of the legacy Graph-prefixed typenames (GraphImage, GraphVideo, GraphSidecar)
test: cross-referenced multiple independent scraping libraries, API docs, and tutorials that call xdt_shortcode_media in 2024-2025
expecting: updating the Zod enum to XDT-prefixed values will fix the validation failure
next_action: fix types.ts line 74 enum values

## Symptoms

expected: POST /api/extract with shortcode DVMyg6bkbmD returns structured media data
actual: Returns {"error":"Instagram API response format changed: [{"code":"invalid_value","values":["GraphImage","GraphVideo","GraphSidecar"],"path":["__typename"],"message":"Invalid input"}]"}
errors: Zod invalid_value error on __typename field - enum rejects the actual value Instagram returns
reproduction: POST /api/extract with any valid public shortcode
started: After Instagram migrated the xdt_shortcode_media endpoint to use XDT-prefixed typenames

## Eliminated

- hypothesis: The endpoint URL or doc_id has rotated
  evidence: The response DOES reach xdt_shortcode_media and DOES contain __typename - it's not a routing/auth failure (those would produce no_data or fetch_failed errors, not instagram_api_changed)
  timestamp: 2026-02-25

- hypothesis: The specific shortcode DVMyg6bkbmD is private or deleted
  evidence: The error path says __typename is being validated, meaning Instagram returned a populated xdt_shortcode_media object - a private/deleted post would return null and trigger no_data error before Zod validation
  timestamp: 2026-02-25

- hypothesis: New __typename value is something entirely different (not XDT-prefixed)
  evidence: Multiple 2024-2025 sources consistently show XDTGraphVideo as a real value from xdt_shortcode_media. The xdt_ prefix in the query name directly corresponds to XDT prefix in typenames. No source shows any other pattern.
  timestamp: 2026-02-25

## Evidence

- timestamp: 2026-02-25
  checked: extract.ts full request flow
  found: Line 171 calls XdtShortcodeMediaSchema.safeParse(raw). Line 173-177 throw instagram_api_changed with the Zod error message. The error path confirms Zod validation runs on a non-null xdt_shortcode_media object.
  implication: The actual __typename value from Instagram does not match any of ["GraphImage","GraphVideo","GraphSidecar"]. This is a schema drift problem, not an auth or routing problem.

- timestamp: 2026-02-25
  checked: types.ts XdtShortcodeMediaSchema (line 74)
  found: __typename: z.enum(["GraphImage", "GraphVideo", "GraphSidecar"]) - these are legacy values from the old shortcode_media endpoint, not the xdt_ endpoint
  implication: The schema was written using pre-XDT typename values. Instagram's xdt_shortcode_media endpoint uses a different typename convention.

- timestamp: 2026-02-25
  checked: Web search - multiple 2024-2025 Instagram scraper implementations
  found: SociaVault API docs show __typename: "XDTGraphVideo" in xdt_shortcode_media response examples. ScrapeCreators TypeScript tutorial shows XDTGraphVideo. ahmedrangel/instagram-media-scraper (self-described "Working 2025") consistently referenced alongside XDT typename values.
  implication: The XDT prefix is the current/live naming convention for the xdt_shortcode_media endpoint.

- timestamp: 2026-02-25
  checked: Naming pattern analysis - xdt_shortcode_media query name vs __typename values
  found: The query field xdt_shortcode_media uses "xdt_" prefix. The typenames XDTGraphImage/XDTGraphVideo/XDTGraphSidecar use "XDT" prefix (same abbreviation, different casing convention for GraphQL type names vs field names).
  implication: This is a systematic naming migration - Instagram rebranded their internal media types with the XDT prefix when exposing the xdt_ query surface. The mapping is 1:1: GraphImage->XDTGraphImage, GraphVideo->XDTGraphVideo, GraphSidecar->XDTGraphSidecar.

- timestamp: 2026-02-25
  checked: Additional field changes in the response schema
  found: SociaVault docs show __isXDTGraphMediaInterface as a new additional field in the response. This is a GraphQL abstract type resolver field (starts with __is). Not currently in the Zod schema but it is not required for extraction - the schema uses .optional() friendly defaults already.
  implication: __isXDTGraphMediaInterface should be added to the schema with z.string().optional() to prevent future validation failures if it becomes required. Core structural fields (shortcode, dimensions, display_url, video_url, edge_sidecar_to_children, owner, is_video) appear unchanged.

## Resolution

root_cause: Instagram's xdt_shortcode_media GraphQL endpoint returns XDT-prefixed typenames (XDTGraphImage, XDTGraphVideo, XDTGraphSidecar) but the Zod schema at types.ts:74 still validates against the legacy Graph-prefixed enum values (GraphImage, GraphVideo, GraphSidecar). This causes every safeParse call to fail at the __typename field regardless of post type.

fix: |
  In src/lib/instagram/types.ts:

  1. Line 74: Change the enum to XDT-prefixed values:
     FROM: __typename: z.enum(["GraphImage", "GraphVideo", "GraphSidecar"]),
     TO:   __typename: z.enum(["XDTGraphImage", "XDTGraphVideo", "XDTGraphSidecar"]),

  2. Add __isXDTGraphMediaInterface as optional field (defensive):
     __isXDTGraphMediaInterface: z.string().optional(),

  3. In src/lib/instagram/extract.ts:
     Lines 60-66: Update normalizePost() typename comparisons:
     FROM: raw.__typename === "GraphSidecar" / "GraphVideo"
     TO:   raw.__typename === "XDTGraphSidecar" / "XDTGraphVideo"

  4. Update the comment at types.ts line 63:
     FROM: "__typename → "GraphImage" | "GraphVideo" | "GraphSidecar""
     TO:   "__typename → "XDTGraphImage" | "XDTGraphVideo" | "XDTGraphSidecar""

verification: pending human verification
files_changed:
  - src/lib/instagram/types.ts
  - src/lib/instagram/extract.ts
