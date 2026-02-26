"use client";

import { useState } from "react";
import { MediaItem } from "@/lib/instagram/types";
import { DownloadButton } from "./DownloadButton";
import { DownloadAllButton } from "./DownloadAllButton";

interface CarouselProps {
  items: MediaItem[];
  shortcode: string;
  username: string;
  timestamp: number | null;
}

export function Carousel({ items, shortcode, username, timestamp }: CarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);

  const total = items.length;
  const currentItem = items[currentIndex];

  function goTo(index: number) {
    setCurrentIndex(index);
    // Stop playback when navigating away
    if (playingIndex !== index) {
      setPlayingIndex(null);
    }
  }

  function goPrev() {
    if (currentIndex > 0) {
      goTo(currentIndex - 1);
    }
  }

  function goNext() {
    if (currentIndex < total - 1) {
      goTo(currentIndex + 1);
    }
  }

  return (
    <div
      className="overflow-hidden rounded-lg border shadow-sm"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      {/* Slide area */}
      <div className="relative w-full bg-black">
        {/* Media content */}
        <div
          className="w-full transition-opacity duration-200"
          style={{ opacity: 1 }}
        >
          {currentItem.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/media?url=${encodeURIComponent(currentItem.url)}`}
              alt={`Carousel item ${currentIndex + 1} of ${total}`}
              className="w-full object-contain"
              style={{ display: "block" }}
            />
          ) : playingIndex === currentIndex ? (
            /* Playing state */
            <video
              src={`/api/media?url=${encodeURIComponent(currentItem.url)}`}
              controls
              autoPlay
              className="w-full"
              style={{ display: "block", maxHeight: "70vh" }}
            />
          ) : (
            /* Video thumbnail state */
            <button
              type="button"
              onClick={() => setPlayingIndex(currentIndex)}
              className="relative block w-full cursor-pointer"
              aria-label="Play video"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media?url=${encodeURIComponent(currentItem.thumbnailUrl)}`}
                alt={`Video thumbnail ${currentIndex + 1} of ${total}`}
                className="w-full object-contain"
                style={{ display: "block" }}
              />
              {/* Play icon overlay */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/60 transition-transform hover:scale-110">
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

        {/* Left arrow */}
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
            aria-label="Previous item"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}

        {/* Right arrow */}
        {currentIndex < total - 1 && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
            aria-label="Next item"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        )}
      </div>

      {/* Dot indicators */}
      <div className="flex items-center justify-center gap-1.5 py-3">
        {items.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => goTo(index)}
            className="flex h-8 w-8 items-center justify-center transition-colors"
            aria-label={`Go to item ${index + 1}`}
            aria-current={currentIndex === index ? "true" : undefined}
          >
            <span
              className="block h-2 w-2 rounded-full transition-colors"
              style={{
                backgroundColor:
                  currentIndex === index
                    ? "var(--foreground)"
                    : "var(--border)",
              }}
            />
          </button>
        ))}
      </div>

      {/* Metadata */}
      <div className="px-4 pb-1">
        <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
          <span
            className="rounded px-2 py-0.5 font-medium"
            style={{
              backgroundColor: "var(--badge-bg)",
              color: "var(--badge-text)",
            }}
          >
            {currentItem.type === "image" ? "Photo" : "Video"}
          </span>
          <span>
            {currentItem.width} x {currentItem.height}
          </span>
          <span className="ml-auto" style={{ color: "var(--text-tertiary)" }}>
            {currentIndex + 1} / {total}
          </span>
        </div>
      </div>

      {/* Per-item download button */}
      <div className="px-4 pb-2 pt-2">
        <DownloadButton
          url={currentItem.url}
          shortcode={shortcode}
          username={username}
          timestamp={timestamp}
          mediaType={currentItem.type}
          itemIndex={currentIndex + 1}
        />
      </div>

      {/* Download All button — creates a ZIP of all carousel items */}
      <div className="px-4 pb-4 mt-2">
        <DownloadAllButton
          items={items}
          username={username}
          timestamp={timestamp}
          shortcode={shortcode}
        />
      </div>
    </div>
  );
}
