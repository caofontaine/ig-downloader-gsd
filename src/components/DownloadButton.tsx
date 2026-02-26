"use client";

interface DownloadButtonProps {
  url: string;
  shortcode: string;
  mediaType: "image" | "video";
}

export function DownloadButton({ url, shortcode, mediaType }: DownloadButtonProps) {
  const ext = mediaType === "video" ? "mp4" : "jpg";
  const label = mediaType === "video" ? "Download Video" : "Download Photo";

  function handleDownload() {
    const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&shortcode=${shortcode}&ext=${ext}`;
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `${shortcode}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 active:scale-95"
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
