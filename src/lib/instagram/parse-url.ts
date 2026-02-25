// ============================================================================
// Instagram URL → shortcode extraction
// ============================================================================

/**
 * Extracts an Instagram shortcode from any supported URL format.
 *
 * Supported formats:
 *   https://www.instagram.com/p/CxYz123/
 *   https://www.instagram.com/reel/CxYz123/
 *   https://www.instagram.com/reels/CxYz123/
 *   https://www.instagram.com/tv/CxYz123/
 *   https://www.instagram.com/stories/CxYz123/
 *   https://www.instagram.com/username/p/CxYz123/   (user-prefixed)
 *   https://instagram.com/p/CxYz123                 (no trailing slash)
 *   https://www.instagram.com/p/CxYz123/?utm_source=ig_web  (with query params)
 *
 * Returns null for:
 *   - Non-Instagram URLs
 *   - Bare shortcodes (no domain context)
 *   - Malformed or empty input
 *
 * Source: ahmedrangel/instagram-media-scraper + community regex sources (Research Pattern 6)
 */
export function parseInstagramShortcode(input: string): string | null {
  if (!input || typeof input !== "string") {
    return null;
  }

  // Match supported path segments, including optional username prefix before the type segment.
  // Groups: [1] = type segment (p|reels|reel|tv|stories), [2] = shortcode
  const regex =
    /instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reels|reel|tv|stories)\/([A-Za-z0-9_-]+)/;

  const match = input.match(regex);
  return match?.[2] ?? null;
}
