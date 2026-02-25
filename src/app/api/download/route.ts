import { checkRateLimit, extractIP } from "@/lib/rate-limit";

// Route segment config: 300s max for Vercel Fluid Compute Hobby tier.
// Required for large video downloads that may take minutes to stream.
export const maxDuration = 300;

/**
 * Validates that a URL points to an Instagram CDN domain.
 * Prevents SSRF by rejecting arbitrary URLs before proxying.
 *
 * Allowed patterns:
 *   *.cdninstagram.com
 *   *.fbcdn.net
 *   instagram.com
 *   www.instagram.com
 */
function isInstagramCdnUrl(urlString: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    return false;
  }

  // Only allow HTTPS
  if (parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();

  return (
    hostname === "instagram.com" ||
    hostname === "www.instagram.com" ||
    hostname.endsWith(".cdninstagram.com") ||
    hostname.endsWith(".fbcdn.net")
  );
}

/**
 * GET /api/download
 *
 * Query params:
 *   url       (required) - Instagram CDN media URL
 *   shortcode (optional) - Used for filename, defaults to "media"
 *   ext       (optional) - File extension for filename, defaults to "jpg"
 *
 * Response: Streams the upstream media with Content-Disposition: attachment
 *
 * Returns:
 *   200 - Streaming media response with attachment headers
 *   400 - Missing or invalid (non-Instagram CDN) URL
 *   429 - Rate limit exceeded
 *   502 - Upstream fetch failed
 */
export async function GET(req: Request): Promise<Response> {
  // Step 1: Rate limit check is the FIRST operation after IP extraction.
  const ip = extractIP(req);
  const { allowed } = checkRateLimit(ip);
  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait before trying again." },
      { status: 429 }
    );
  }

  // Step 2: Parse query params
  const { searchParams } = new URL(req.url);
  const mediaUrl = searchParams.get("url") ?? "";
  const shortcode = searchParams.get("shortcode") ?? "media";
  const ext = searchParams.get("ext") ?? "jpg";

  if (!mediaUrl) {
    return Response.json(
      { error: "Missing required query param: url." },
      { status: 400 }
    );
  }

  // Step 3: SSRF protection — validate before proxying
  if (!isInstagramCdnUrl(mediaUrl)) {
    return Response.json({ error: "Invalid media URL." }, { status: 400 });
  }

  // Step 4: Fetch from Instagram CDN with proper headers
  let upstream: Response;
  try {
    upstream = await fetch(mediaUrl, {
      headers: {
        Referer: "https://www.instagram.com/",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
      },
    });
  } catch {
    return Response.json(
      { error: "Failed to fetch media." },
      { status: 502 }
    );
  }

  if (!upstream.ok) {
    return Response.json(
      { error: "Failed to fetch media." },
      { status: 502 }
    );
  }

  // Step 5: Stream without buffering — pass ReadableStream directly.
  // Do NOT call .arrayBuffer() or .blob() — would buffer the entire file and
  // hit Vercel's 4.5MB body size limit for large videos.
  const contentType =
    upstream.headers.get("Content-Type") ?? "application/octet-stream";
  const contentLength = upstream.headers.get("Content-Length");

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    // Forces "Save As" dialog in the browser — per user decision
    "Content-Disposition": `attachment; filename="${shortcode}.${ext}"`,
    "Cache-Control": "no-store",
  };

  // Forward Content-Length if present — enables browser download progress bar
  if (contentLength) {
    headers["Content-Length"] = contentLength;
  }

  return new Response(upstream.body, { headers });
}
