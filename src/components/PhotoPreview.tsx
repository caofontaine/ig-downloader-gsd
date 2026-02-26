"use client";

import { MediaItem } from "@/lib/instagram/types";
import { DownloadButton } from "./DownloadButton";

interface PhotoPreviewProps {
  item: MediaItem;
  shortcode: string;
  username: string;
  timestamp: number | null;
}

export function PhotoPreview({ item, shortcode, username, timestamp }: PhotoPreviewProps) {
  return (
    <div
      className="overflow-hidden rounded-lg border shadow-sm"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      {/* Photo — proxied through /api/media to bypass CDN referrer checks */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/media?url=${encodeURIComponent(item.url)}`}
        alt="Instagram photo"
        className="w-full object-contain"
        style={{ display: "block" }}
      />

      {/* Metadata */}
      <div className="px-4 pb-1 pt-3">
        <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
          <span
            className="rounded px-2 py-0.5 font-medium"
            style={{
              backgroundColor: "var(--badge-bg)",
              color: "var(--badge-text)",
            }}
          >
            Photo
          </span>
          <span>
            {item.width} x {item.height}
          </span>
        </div>
      </div>

      {/* Download button */}
      <div className="px-4 pb-4 pt-2">
        <DownloadButton
          url={item.url}
          shortcode={shortcode}
          username={username}
          timestamp={timestamp}
          mediaType="image"
        />
      </div>
    </div>
  );
}
