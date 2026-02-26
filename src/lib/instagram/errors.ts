// ============================================================================
// Custom error types for Instagram extraction
// ============================================================================

export type InstagramErrorCode =
  | "invalid_url"
  | "no_data"
  | "private_post"
  | "not_found"
  | "rate_limited"
  | "instagram_api_changed"
  | "fetch_failed"
  | "missing_config";

/** Human-readable default messages for each error code. */
const defaultMessages: Record<InstagramErrorCode, string> = {
  invalid_url: "The provided URL is not a valid Instagram post URL.",
  no_data:
    "Instagram returned no data for this post. The post may be private, deleted, or the API may have changed.",
  private_post: "This Instagram post is private and cannot be accessed.",
  not_found: "The Instagram post was not found.",
  rate_limited: "Rate limit exceeded. Please wait before trying again.",
  instagram_api_changed:
    "Instagram's API response format has changed. Please update the INSTAGRAM_GRAPHQL_DOC_ID environment variable.",
  fetch_failed: "Failed to fetch the Instagram post. Please try again later.",
  missing_config: "Extraction service is not configured.",
};

/** HTTP status code mapping for each error code. */
const statusCodes: Record<InstagramErrorCode, number> = {
  invalid_url: 400,
  no_data: 502,
  private_post: 403,
  not_found: 404,
  rate_limited: 429,
  instagram_api_changed: 502,
  fetch_failed: 502,
  missing_config: 503,
};

/**
 * Structured error for Instagram extraction failures.
 *
 * Usage:
 *   throw new InstagramExtractionError("no_data");
 *   throw new InstagramExtractionError("private_post", "Custom message");
 *
 * In route handlers:
 *   if (err instanceof InstagramExtractionError) {
 *     return Response.json({ error: err.message }, { status: err.status });
 *   }
 */
export class InstagramExtractionError extends Error {
  public readonly code: InstagramErrorCode;

  constructor(code: InstagramErrorCode, message?: string) {
    super(message ?? defaultMessages[code]);
    this.name = "InstagramExtractionError";
    this.code = code;

    // Maintain proper prototype chain in TypeScript/transpiled environments
    Object.setPrototypeOf(this, InstagramExtractionError.prototype);
  }

  /** HTTP status code appropriate for this error. */
  get status(): number {
    return statusCodes[this.code];
  }
}
