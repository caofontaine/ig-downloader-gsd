"use client";

import { useState } from "react";
import { MediaItem } from "@/lib/instagram/types";
import { DownloadButton } from "./DownloadButton";

interface VideoPreviewProps {
  item: MediaItem;
  shortcode: string;
  username: string;
  timestamp: number | null;
}

export function VideoPreview({ item, shortcode, username, timestamp }: VideoPreviewProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className="overflow-hidden rounded-lg border shadow-sm"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      {/* Video area — bg-black always, video areas are dark regardless of theme */}
      <div className="relative w-full bg-black">
        {playing ? (
          /* Playing state: show video element */
          <video
            src={`/api/media?url=${encodeURIComponent(item.url)}`}
            controls
            autoPlay
            className="w-full"
            style={{ display: "block", maxHeight: "70vh" }}
          />
        ) : (
          /* Thumbnail state: show thumbnail with play overlay */
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="relative block w-full cursor-pointer"
            aria-label="Play video"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media?url=${encodeURIComponent(item.thumbnailUrl)}`}
              alt="Video thumbnail"
              className="w-full object-contain"
              style={{ display: "block" }}
            />
            {/* Play icon overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/60 transition-transform hover:scale-110">
                {/* Triangle play icon */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="white"
                  aria-hidden="true"
                >
                  <polygon points="5,3 19,12 5,21" />
                </svg>
              </div>
            </div>
          </button>
        )}
      </div>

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
            Video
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
          mediaType="video"
        />
      </div>
    </div>
  );
}
