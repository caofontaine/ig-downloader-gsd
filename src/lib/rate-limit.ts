// ============================================================================
// In-memory sliding window rate limiter
//
// Design: Module-scope Map persists across requests within the same Vercel
// Fluid Compute instance. Multiple requests share one instance concurrently,
// so rate limits are accurately enforced per IP within that instance.
//
// Limitation: If Vercel scales to multiple instances, each has independent
// state — rate limits are per-instance. Acceptable for Phase 1 per user decision.
// Upgrade to Upstash Redis in Phase 4 if multi-instance accuracy is needed.
// ============================================================================

interface RateLimitEntry {
  timestamps: number[];
}

/**
 * Module-scope Map — MUST be defined here (outside any function).
 * Defining inside checkRateLimit would create a fresh Map per call,
 * defeating the purpose of the rate limiter.
 */
const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Cleanup stale entries every 5 minutes to prevent unbounded Map growth.
 * Removes entries where all timestamps are older than the window.
 */
setInterval(() => {
  const now = Date.now();
  const windowMs = 60_000; // Use same default window as checkRateLimit
  for (const [ip, entry] of rateLimitStore) {
    const filtered = entry.timestamps.filter((t) => now - t < windowMs);
    if (filtered.length === 0) {
      rateLimitStore.delete(ip);
    } else {
      entry.timestamps = filtered;
    }
  }
}, 5 * 60_000);

/**
 * Sliding window rate limiter check.
 *
 * @param ip - The client IP address (use extractIP to get from Request)
 * @param limit - Max requests allowed in the window (default: 12, within 10-15 range per decision)
 * @param windowMs - Window size in milliseconds (default: 60,000ms = 1 minute)
 * @returns { allowed: boolean, remaining: number }
 */
export function checkRateLimit(
  ip: string,
  limit: number = 12,
  windowMs: number = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(ip) ?? { timestamps: [] };

  // Remove timestamps outside the sliding window
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= limit) {
    rateLimitStore.set(ip, entry);
    return { allowed: false, remaining: 0 };
  }

  // Record this request
  entry.timestamps.push(now);
  rateLimitStore.set(ip, entry);
  return { allowed: true, remaining: limit - entry.timestamps.length };
}

/**
 * Extracts the client IP from a Next.js Request object.
 *
 * Priority:
 *   1. x-vercel-forwarded-for — set by Vercel's edge network (most reliable on Vercel)
 *   2. x-forwarded-for — standard proxy header (fallback for non-Vercel deployments)
 *   3. "unknown" — if neither header is present
 *
 * Both headers may contain comma-separated lists; we take the first (client) IP.
 */
export function extractIP(req: Request): string {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}
