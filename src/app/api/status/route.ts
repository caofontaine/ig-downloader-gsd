export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const docId = process.env.INSTAGRAM_GRAPHQL_DOC_ID;
  const canaryUrl = process.env.INSTAGRAM_CANARY_POST_URL;

  const config = {
    doc_id_configured: Boolean(docId),
    canary_url_configured: Boolean(canaryUrl),
    rate_limit_max: process.env.RATE_LIMIT_MAX ?? "12 (default)",
    rate_limit_window_ms: process.env.RATE_LIMIT_WINDOW_MS ?? "60000 (default)",
  };

  if (canaryUrl) {
    try {
      const { parseInstagramShortcode } = await import("@/lib/instagram/parse-url");
      const { extractInstagramPost } = await import("@/lib/instagram/extract");
      const shortcode = parseInstagramShortcode(canaryUrl);
      if (shortcode) {
        const post = await extractInstagramPost(shortcode);
        return Response.json({
          status: "healthy",
          config,
          canary: { success: true, type: post.type, username: post.username },
        });
      }
    } catch (err) {
      return Response.json({
        status: "degraded",
        config,
        canary: { success: false, error: err instanceof Error ? err.message : "unknown" },
      });
    }
  }

  return Response.json({ status: "ok", config });
}
