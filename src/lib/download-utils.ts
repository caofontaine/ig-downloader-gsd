/**
 * Shared filename formatting utilities for downloads.
 * Used by DownloadButton and DownloadAllButton.
 */

export function formatDateFromTimestamp(timestamp: number | null): string | null {
  if (timestamp === null) return null;
  const date = new Date(timestamp * 1000); // Unix seconds -> ms
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

/**
 * Build a filename for a single media item.
 * - Single items: username_YYYYMMDD.ext (e.g., johndoe_20260225.jpg)
 * - Carousel items: username_YYYYMMDD_N.ext (e.g., johndoe_20260225_1.jpg)
 * - Fallback (no timestamp): username_shortcode.ext
 */
export function buildFilename(
  username: string,
  timestamp: number | null,
  shortcode: string,
  ext: string,
  itemIndex?: number
): string {
  const datePart = formatDateFromTimestamp(timestamp);
  const base = datePart ? `${username}_${datePart}` : `${username}_${shortcode}`;
  if (itemIndex !== undefined) {
    return `${base}_${itemIndex}.${ext}`;
  }
  return `${base}.${ext}`;
}

/**
 * Build the ZIP filename for a carousel Download All.
 * - With timestamp: username_YYYYMMDD_shortcode.zip
 * - Without timestamp: username_shortcode.zip
 */
export function buildZipFilename(
  username: string,
  timestamp: number | null,
  shortcode: string
): string {
  const datePart = formatDateFromTimestamp(timestamp);
  if (datePart) {
    return `${username}_${datePart}_${shortcode}.zip`;
  }
  return `${username}_${shortcode}.zip`;
}
