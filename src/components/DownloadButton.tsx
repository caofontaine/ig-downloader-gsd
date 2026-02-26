"use client";

import { buildFilename } from "@/lib/download-utils";

interface DownloadButtonProps {
  url: string;
  shortcode: string;
  username: string;
  timestamp: number | null;
  mediaType: "image" | "video";
  itemIndex?: number; // For carousel items (1-based)
}

export function DownloadButton({
  url,
  shortcode,
  username,
  timestamp,
  mediaType,
  itemIndex,
}: DownloadButtonProps) {
  const ext = mediaType === "video" ? "mp4" : "jpg";
  const label = mediaType === "video" ? "Download Video" : "Download Photo";

  function handleDownload() {
    const filename = buildFilename(username, timestamp, shortcode, ext, itemIndex);
    // Remove the .ext suffix — /api/download adds it back via the ext param
    const filenameWithoutExt = filename.slice(0, -(ext.length + 1));
    const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&shortcode=${encodeURIComponent(filenameWithoutExt)}&ext=${ext}`;
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium shadow-sm transition-colors active:scale-95"
      style={{
        backgroundColor: "var(--foreground)",
        color: "var(--background)",
      }}
      aria-label={label}
    >
      {/* Arrow-down SVG icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12l7 7 7-7" />
      </svg>
      {label}
    </button>
  );
}
