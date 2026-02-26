import { checkRateLimit, extractIP } from "@/lib/rate-limit";

export const maxDuration = 300;

function isInstagramCdnUrl(urlString: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    return false;
  }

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
 * GET /api/media
 *
 * Proxies Instagram CDN media for inline preview (no Content-Disposition).
 * Same SSRF protection and rate limiting as /api/download.
 *
 * Query params:
 *   url (required) - Instagram CDN media URL
 */
export async function GET(req: Request): Promise<Response> {
  const ip = extractIP(req);
  const { allowed } = checkRateLimit(ip);
  if (!allowed) {
    return Response.json(
      { error: "Rate limit exceeded. Please wait before trying again." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const mediaUrl = searchParams.get("url") ?? "";

  if (!mediaUrl) {
    return Response.json(
      { error: "Missing required query param: url." },
      { status: 400 }
    );
  }

  if (!isInstagramCdnUrl(mediaUrl)) {
    return Response.json({ error: "Invalid media URL." }, { status: 400 });
  }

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

  const contentType =
    upstream.headers.get("Content-Type") ?? "application/octet-stream";
  const contentLength = upstream.headers.get("Content-Length");

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=3600",
  };

  if (contentLength) {
    headers["Content-Length"] = contentLength;
  }

  return new Response(upstream.body, { headers });
}
