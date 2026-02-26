"use client";

import { useState, KeyboardEvent } from "react";

interface UrlInputProps {
  onSubmit: (url: string) => void;
  loading: boolean;
}

export function UrlInput({ onSubmit, loading }: UrlInputProps) {
  const [value, setValue] = useState("");

  function handleSubmit() {
    const trimmed = value.trim();
    if (!trimmed || loading) return;
    onSubmit(trimmed);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      handleSubmit();
    }
  }

  const isDisabled = loading || value.trim().length === 0;

  return (
    <div className="flex w-full gap-2">
      <input
        type="url"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={loading}
        placeholder="Paste Instagram URL..."
        className="flex-1 rounded-lg border px-4 py-3 text-sm shadow-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 min-h-[44px]"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
          color: "var(--foreground)",
        }}
        aria-label="Instagram post URL"
      />
      <button
        type="button"
        onClick={handleSubmit}
        disabled={isDisabled}
        className="rounded-lg px-5 py-3 text-sm font-medium shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px]"
        style={{
          backgroundColor: "var(--foreground)",
          color: "var(--background)",
        }}
      >
        {loading ? "Fetching..." : "Fetch"}
      </button>
    </div>
  );
}
