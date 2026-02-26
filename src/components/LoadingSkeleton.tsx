"use client";

export function LoadingSkeleton() {
  return (
    <div className="w-full animate-pulse-once" aria-label="Loading media preview">
      {/* Main skeleton card — 4:5 aspect ratio (common Instagram portrait ratio) */}
      <div
        className="skeleton-gradient w-full rounded-xl shadow-md"
        style={{ aspectRatio: "4 / 5" }}
      />
      {/* Metadata skeleton bar */}
      <div className="mt-3 flex items-center gap-2">
        <div className="skeleton-gradient h-3 w-24 rounded-full opacity-70" />
        <div className="skeleton-gradient h-3 w-16 rounded-full opacity-50" />
      </div>
    </div>
  );
}
