import {
  InstagramPost,
  MediaItem,
  XdtShortcodeMediaSchema,
  XdtShortcodeMedia,
} from "@/lib/instagram/types";
import { InstagramExtractionError } from "@/lib/instagram/errors";

// ============================================================================
// Instagram extraction module
//
// This is the ONLY file that knows how to talk to Instagram's API.
// All volatility is contained here: endpoint URL, doc_id, headers, response
// parsing. Update INSTAGRAM_GRAPHQL_DOC_ID in .env.local when Instagram rotates it.
// ============================================================================

/**
 * Derives the post creation timestamp from an Instagram shortcode.
 * Shortcodes are base64-encoded media IDs using a custom alphabet.
 * The media ID encodes the creation timestamp in its upper bits:
 *   timestamp = (mediaId >> 23) + 1314220021
 * where 1314220021 is Instagram's epoch offset (2011-08-24T21:27:01Z).
 */
const SHORTCODE_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function shortcodeToTimestamp(shortcode: string): number {
  let mediaId = BigInt(0);
  const base = BigInt(64);
  const shift = BigInt(23);
  for (const char of shortcode) {
    mediaId = mediaId * base + BigInt(SHORTCODE_CHARS.indexOf(char));
  }
  const raw = Number(mediaId >> shift);
  // Newer Instagram IDs encode millisecond-precision timestamps.
  // Detect by checking if the raw offset exceeds a plausible seconds range.
  if (raw > 2_000_000_000) {
    return Math.floor(raw / 1000) + 1314220021;
  }
  return raw + 1314220021;
}

/**
 * Normalizes a single carousel child node or standalone image/video item
 * into a MediaItem.
 */
function normalizeMediaItem(
  node: XdtShortcodeMedia | NonNullable<XdtShortcodeMedia["edge_sidecar_to_children"]>["edges"][number]["node"]
): MediaItem {
  if (node.is_video) {
    return {
      type: "video",
      // video_url is present on video nodes per the Zod schema
      url: node.video_url ?? node.display_url ?? "",
      thumbnailUrl: node.thumbnail_src ?? node.display_url ?? "",
      width: node.dimensions.width,
      height: node.dimensions.height,
    };
  }

  // For images: pick highest resolution from display_resources, fallback to display_url
  let imageUrl = node.display_url ?? "";
  if (node.display_resources && node.display_resources.length > 0) {
    // Sort descending by config_width, take first src
    const sorted = [...node.display_resources].sort(
      (a, b) => b.config_width - a.config_width
    );
    imageUrl = sorted[0].src;
  }

  return {
    type: "image",
    url: imageUrl,
    thumbnailUrl: imageUrl,
    width: node.dimensions.width,
    height: node.dimensions.height,
  };
}

/**
 * Normalizes the raw xdt_shortcode_media object from Instagram's GraphQL response
 * into a typed InstagramPost.
 */
function normalizePost(raw: XdtShortcodeMedia): InstagramPost {
  let type: "image" | "video" | "carousel";
  if (raw.__typename === "XDTGraphSidecar") {
    type = "carousel";
  } else if (raw.__typename === "XDTGraphVideo") {
    type = "video";
  } else {
    type = "image";
  }

  let items: MediaItem[];
  if (type === "carousel" && raw.edge_sidecar_to_children) {
    items = raw.edge_sidecar_to_children.edges.map((edge) =>
      normalizeMediaItem(edge.node)
    );
  } else {
    items = [normalizeMediaItem(raw)];
  }

  return {
    shortcode: raw.shortcode,
    type,
    username: raw.owner.username,
    // taken_at is absent from GraphQL method — derive from shortcode
    timestamp: raw.taken_at ?? shortcodeToTimestamp(raw.shortcode),
    width: raw.dimensions.width,
    height: raw.dimensions.height,
    items,
  };
}

/**
 * Fetches and returns structured metadata for any public Instagram post.
 *
 * All env vars are read INSIDE the function body so that changes to .env.local
 * take effect on the next call without restarting the server.
 *
 * @param shortcode - The Instagram post shortcode (e.g. "CxYz123")
 * @returns Typed InstagramPost with all media items
 * @throws InstagramExtractionError with typed code for all failure modes
 */
export async function extractInstagramPost(
  shortcode: string
): Promise<InstagramPost> {
  // Read env vars at call time — not module scope — so updates take effect
  // without a server restart (critical for rotating doc_id).
  const DOC_ID = process.env.INSTAGRAM_GRAPHQL_DOC_ID;
  if (!DOC_ID) {
    throw new InstagramExtractionError("missing_config", "Extraction service is not configured.");
  }
  const APP_ID =
    process.env.INSTAGRAM_APP_ID ?? "936619743392459";
  const LSD_TOKEN =
    process.env.INSTAGRAM_LSD_TOKEN ?? "AVqbxe3J_YA";
  const USER_AGENT =
    process.env.INSTAGRAM_USER_AGENT ??
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36";

  const variables = JSON.stringify({ shortcode });

  const body = new URLSearchParams({
    variables,
    doc_id: DOC_ID,
    lsd: LSD_TOKEN,
  });

  let res: Response;
  try {
    res = await fetch("https://www.instagram.com/api/graphql", {
      method: "POST",
      headers: {
        "User-Agent": USER_AGENT,
        "Content-Type": "application/x-www-form-urlencoded",
        "X-IG-App-ID": APP_ID,
        "X-FB-LSD": LSD_TOKEN,
        "X-ASBD-ID": "129477",
        "Sec-Fetch-Site": "same-origin",
      },
      body: body.toString(),
    });
  } catch {
    throw new InstagramExtractionError("fetch_failed");
  }

  if (res.status === 404) {
    throw new InstagramExtractionError("not_found");
  }
  if (res.status === 401 || res.status === 403) {
    throw new InstagramExtractionError("private_post");
  }
  if (res.status === 429) {
    throw new InstagramExtractionError("rate_limited");
  }
  if (!res.ok) {
    throw new InstagramExtractionError("fetch_failed");
  }

  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new InstagramExtractionError("fetch_failed");
  }

  // Navigate to xdt_shortcode_media
  const raw = (json as { data?: { xdt_shortcode_media?: unknown } })?.data
    ?.xdt_shortcode_media;

  if (raw === null || raw === undefined) {
    // null/undefined means doc_id may have rotated, post is private/deleted,
    // or Instagram blocked the request
    throw new InstagramExtractionError("no_data");
  }

  // Validate shape with Zod before field access
  const result = XdtShortcodeMediaSchema.safeParse(raw);
  if (!result.success) {
    throw new InstagramExtractionError(
      "instagram_api_changed",
      `Instagram API response format changed: ${result.error.message}`
    );
  }

  return normalizePost(result.data);
}
