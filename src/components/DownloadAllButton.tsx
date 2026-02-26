"use client";

import { useState } from "react";
import { MediaItem } from "@/lib/instagram/types";
import { buildFilename, buildZipFilename } from "@/lib/download-utils";

interface DownloadAllButtonProps {
  items: MediaItem[];
  username: string;
  timestamp: number | null;
  shortcode: string;
}

export function DownloadAllButton({
  items,
  username,
  timestamp,
  shortcode,
}: DownloadAllButtonProps) {
  const [status, setStatus] = useState<"idle" | "creating">("idle");

  async function handleDownloadAll() {
    setStatus("creating");
    try {
      // Dynamic import — keeps JSZip (~100KB) out of the initial bundle
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      // Fetch each item and add to the ZIP
      await Promise.all(
        items.map(async (item, index) => {
          const ext = item.type === "video" ? "mp4" : "jpg";
          const filename = buildFilename(username, timestamp, shortcode, ext, index + 1);
          const response = await fetch(`/api/media?url=${encodeURIComponent(item.url)}`);
          const blob = await response.blob();
          zip.file(filename, blob);
        })
      );

      // Generate the ZIP blob
      const zipBlob = await zip.generateAsync({ type: "blob" });

      // Compute the ZIP filename
      const zipFilename = buildZipFilename(username, timestamp, shortcode);

      // Trigger the download via a hidden anchor element
      const objectUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = zipFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error("Failed to create ZIP:", error);
    } finally {
      setStatus("idle");
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownloadAll}
      disabled={status === "creating"}
      className="flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
        color: "var(--foreground)",
      }}
      aria-label={status === "creating" ? "Creating ZIP file" : `Download all ${items.length} items as ZIP`}
    >
      {status === "creating" ? (
        <>
          {/* Spinning loader icon */}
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
            style={{
              animation: "spin 1s linear infinite",
            }}
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
          Creating ZIP...
        </>
      ) : (
        <>
          {/* Archive/ZIP icon: multiple arrows down */}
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
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download All ({items.length} items)
        </>
      )}
    </button>
  );
}
