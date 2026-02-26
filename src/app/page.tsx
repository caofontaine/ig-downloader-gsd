"use client";

import { useInstagramPost } from "@/hooks/useInstagramPost";
import { UrlInput } from "@/components/UrlInput";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { MediaPreview } from "@/components/MediaPreview";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Home() {
  const { post, error, loading, fetchPost } = useInstagramPost();

  const hasResults = post !== null || error !== null || loading;

  return (
    <div
      className="flex min-h-screen flex-col items-center"
      style={{ backgroundColor: "var(--background)" }}
    >
      {/* Header */}
      <header
        className="w-full border-b px-4 py-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <div className="mx-auto max-w-md">
          <h1
            className="text-lg font-semibold"
            style={{ color: "var(--foreground)" }}
          >
            IG Downloader
          </h1>
        </div>
      </header>

      {/* Gradient accent stripe — soft pastel Instagram colors */}
      <div className="gradient-stripe w-full" />

      {/* Main content */}
      <main
        className={`flex w-full max-w-md flex-col px-4 sm:px-0 transition-all duration-300 ${
          hasResults
            ? "mt-8 items-start"
            : "flex-1 items-center justify-center pb-24"
        }`}
      >
        {/* App title/tagline */}
        <div className={`text-center ${hasResults ? "mb-4" : "mb-8"}`}>
          <h2
            className="text-2xl font-semibold"
            style={{ color: "var(--foreground)" }}
          >
            Download Instagram Photos &amp; Videos
          </h2>
          <p
            className="mt-2 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Paste any public Instagram post URL to preview and download at full quality.
          </p>
        </div>

        {/* URL input */}
        <UrlInput onSubmit={fetchPost} loading={loading} />

        {/* Results area */}
        {hasResults && (
          <div className="mt-6 w-full">
            {/* Loading skeleton */}
            {loading && <LoadingSkeleton />}

            {/* Error message */}
            {error && <ErrorMessage message={error} />}

            {/* Media preview */}
            {post && <MediaPreview post={post} />}
          </div>
        )}
      </main>

      {/* Footer with theme toggle */}
      <footer className="mt-auto py-6 text-center">
        <ThemeToggle />
      </footer>
    </div>
  );
}
