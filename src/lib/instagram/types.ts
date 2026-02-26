import * as z from "zod";

// ============================================================================
// TypeScript interfaces — the stable contract for Plan 02 and beyond
// ============================================================================

export interface InstagramPost {
  shortcode: string;
  type: "image" | "video" | "carousel";
  username: string;
  /** Unix timestamp in seconds. null if not returned by the GraphQL method (taken_at is absent). */
  timestamp: number | null;
  width: number;
  height: number;
  /** Single item for image/video, multiple items for carousel. */
  items: MediaItem[];
}

export interface MediaItem {
  type: "image" | "video";
  /** Highest-quality CDN URL (expires 1-3 hours). */
  url: string;
  /** For videos: poster/thumbnail URL. For images: same as url. */
  thumbnailUrl: string;
  width: number;
  height: number;
}

// ============================================================================
// Zod schemas — runtime validation of Instagram's raw GraphQL response
// These validate xdt_shortcode_media before field access in extract.ts (Plan 02)
// ============================================================================

/**
 * Validates a single carousel child node from edge_sidecar_to_children.edges[].node
 * or a standalone image/video item.
 */
export const MediaItemSchema = z.object({
  is_video: z.boolean(),
  display_url: z.string().url().optional(),
  video_url: z.string().url().optional(),
  thumbnail_src: z.string().url().optional(),
  dimensions: z.object({
    width: z.number(),
    height: z.number(),
  }),
  display_resources: z
    .array(
      z.object({
        src: z.string().url(),
        config_width: z.number(),
        config_height: z.number(),
      })
    )
    .optional(),
});

/**
 * Validates the top-level xdt_shortcode_media object from Instagram's GraphQL response.
 * Response path: json.data.xdt_shortcode_media
 *
 * Field mapping reference (Research Pattern 2):
 *   __typename        → "XDTGraphImage" | "XDTGraphVideo" | "XDTGraphSidecar"
 *   shortcode         → InstagramPost.shortcode
 *   owner.username    → InstagramPost.username
 *   taken_at          → InstagramPost.timestamp (NOT present in GraphQL method — null fallback)
 *   dimensions        → InstagramPost.width / height
 *   display_url       → MediaItem.url for images
 *   video_url         → MediaItem.url for videos
 *   thumbnail_src     → MediaItem.thumbnailUrl for videos
 *   edge_sidecar_to_children.edges → carousel children
 */
export const XdtShortcodeMediaSchema = z.object({
  __typename: z.enum(["XDTGraphImage", "XDTGraphVideo", "XDTGraphSidecar"]),
  shortcode: z.string(),
  dimensions: z.object({
    width: z.number(),
    height: z.number(),
  }),
  display_url: z.string().url().optional(),
  display_resources: z
    .array(
      z.object({
        src: z.string().url(),
        config_width: z.number(),
        config_height: z.number(),
      })
    )
    .optional(),
  video_url: z.string().url().optional(),
  thumbnail_src: z.string().url().optional(),
  is_video: z.boolean(),
  /**
   * taken_at: present in magic-params method, typically absent in GraphQL method.
   * Parsed as optional number; extraction module sets timestamp to null if missing.
   */
  taken_at: z.number().optional(),
  owner: z.object({
    username: z.string(),
  }),
  edge_sidecar_to_children: z
    .object({
      edges: z.array(
        z.object({
          node: MediaItemSchema,
        })
      ),
    })
    .optional(),
});

export type XdtShortcodeMedia = z.infer<typeof XdtShortcodeMediaSchema>;
