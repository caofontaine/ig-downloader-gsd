import { checkRateLimit, extractIP } from "@/lib/rate-limit";
import { parseInstagramShortcode } from "@/lib/instagram/parse-url";
import { extractInstagramPost } from "@/lib/instagram/extract";
import { InstagramExtractionError } from "@/lib/instagram/errors";

// Route segment config: 30s is sufficient for a single GraphQL call.
// (Vercel Fluid Compute Hobby max is 300s; we use 30s here for a fast endpoint.)
export const maxDuration = 30;

/**
 * POST /api/extract
 *
 * Request body: { url: string }
 * Response: InstagramPost JSON
 *
 * Returns:
 *   200 - Typed InstagramPost metadata
 *   400 - Invalid or missing Instagram URL
 *   429 - Rate limit exceeded
 *   5xx - Instagram API failure (type-specific status from InstagramExtractionError)
 */
export async function POST(req: Request): Promise<Response> {
  // Step 1: Rate limit check is the FIRST operation after IP extraction.
  const ip = extractIP(req);
  const limit = parseInt(process.env.RATE_LIMIT_MAX ?? "12", 10);
  const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? "60000", 10);
  const { allowed } = checkRateLimit(ip, limit, windowMs);
  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait before trying again." },
      { status: 429 }
    );
  }

  // Step 2: Parse and validate request body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const url = (body as { url?: unknown })?.url;
  if (typeof url !== "string" || !url) {
    return Response.json(
      { error: "Missing required field: url." },
      { status: 400 }
    );
  }

  // Step 3: Extract shortcode from URL
  const shortcode = parseInstagramShortcode(url);
  if (!shortcode) {
    return Response.json({ error: "Invalid Instagram URL." }, { status: 400 });
  }

  // Step 4: Call extraction and return result
  try {
    const post = await extractInstagramPost(shortcode);
    return Response.json(post);
  } catch (err) {
    if (err instanceof InstagramExtractionError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      { error: "Failed to fetch post." },
      { status: 502 }
    );
  }
}
