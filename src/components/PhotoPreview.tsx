"use client";

import { MediaItem } from "@/lib/instagram/types";
import { DownloadButton } from "./DownloadButton";

interface PhotoPreviewProps {
  item: MediaItem;
  shortcode: string;
}

export function PhotoPreview({ item, shortcode }: PhotoPreviewProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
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
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="rounded bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700">
            Photo
          </span>
          <span>
            {item.width} x {item.height}
          </span>
        </div>
      </div>

      {/* Download button */}
      <div className="px-4 pb-4 pt-2">
        <DownloadButton url={item.url} shortcode={shortcode} mediaType="image" />
      </div>
    </div>
  );
}
