"use client";

import { useInstagramPost } from "@/hooks/useInstagramPost";
import { UrlInput } from "@/components/UrlInput";

export default function Home() {
  const { post, error, loading, fetchPost } = useInstagramPost();

  const hasResults = post !== null || error !== null || loading;

  return (
    <div className="flex min-h-screen flex-col items-center bg-zinc-50">
      {/* Header */}
      <header className="w-full border-b border-zinc-200 bg-white px-4 py-4">
        <div className="mx-auto max-w-md">
          <h1 className="text-lg font-semibold text-zinc-900">IG Downloader</h1>
        </div>
      </header>

      {/* Main content */}
      <main
        className={`flex w-full max-w-md flex-col px-4 transition-all duration-300 ${
          hasResults
            ? "mt-8 items-start"
            : "flex-1 items-center justify-center pb-24"
        }`}
      >
        {/* App title/tagline — shown when no results */}
        {!hasResults && (
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-semibold text-zinc-900">
              Download Instagram Photos &amp; Videos
            </h2>
            <p className="mt-2 text-sm text-zinc-500">
              Paste any public Instagram post URL to preview and download at full quality.
            </p>
          </div>
        )}

        {/* URL input */}
        <UrlInput onSubmit={fetchPost} loading={loading} />

        {/* Results area */}
        {hasResults && (
          <div className="mt-6 w-full">
            {/* Loading skeleton — Task 2 wires in LoadingSkeleton */}
            {loading && (
              <div className="text-sm text-zinc-500">Loading...</div>
            )}

            {/* Error — Task 2 wires in ErrorMessage */}
            {error && (
              <div className="text-sm text-red-600">{error}</div>
            )}

            {/* Post data placeholder — replaced in Plan 02 */}
            {post && (
              <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
                <p>Media preview coming in Plan 02</p>
                <p className="mt-1 text-xs text-zinc-400">
                  shortcode: {post.shortcode} · type: {post.type} · items:{" "}
                  {post.items.length}
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
