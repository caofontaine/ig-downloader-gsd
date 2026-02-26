"use client";

import { useState, useCallback } from "react";
import { InstagramPost } from "@/lib/instagram/types";
import { parseInstagramShortcode } from "@/lib/instagram/parse-url";

type FetchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; post: InstagramPost }
  | { status: "error"; message: string };

export interface UseInstagramPostReturn {
  post: InstagramPost | null;
  error: string | null;
  loading: boolean;
  fetchPost: (url: string) => Promise<void>;
  reset: () => void;
}

function mapHttpErrorToMessage(status: number, body: string): string {
  if (status === 429) return "Too many requests. Please wait and try again.";
  if (status === 403) return "This post is private and can't be downloaded.";
  if (status === 404) return "Post not found. Check the URL and try again.";
  if (status === 400) {
    // Invalid URL or missing field — both map to client-friendly message
    if (body.toLowerCase().includes("invalid") || body.toLowerCase().includes("url")) {
      return "Please enter a valid Instagram post URL.";
    }
    return "Please enter a valid Instagram post URL.";
  }
  if (status === 503) return "Service configuration issue — please refresh or try again later.";
  return "Something went wrong. Please try again.";
}

export function useInstagramPost(): UseInstagramPostReturn {
  const [state, setState] = useState<FetchState>({ status: "idle" });

  const fetchPost = useCallback(async (url: string) => {
    // 1. Client-side validation — no API call if not a valid Instagram URL
    const shortcode = parseInstagramShortcode(url);
    if (!shortcode) {
      setState({ status: "error", message: "Please enter a valid Instagram post URL." });
      return;
    }

    // 2. Start loading, clear any previous results
    setState({ status: "loading" });

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (response.ok) {
        // 4. Success: parse and store the post
        const post = (await response.json()) as InstagramPost;
        setState({ status: "success", post });
      } else {
        // 5. Error: parse response body for message and map to user-friendly text
        let bodyText = "";
        try {
          const errorBody = (await response.json()) as { error?: string };
          bodyText = errorBody.error ?? "";
        } catch {
          bodyText = "";
        }
        const message = mapHttpErrorToMessage(response.status, bodyText);
        setState({ status: "error", message });
      }
    } catch {
      // 6. Network error (fetch throws)
      setState({ status: "error", message: "Something went wrong. Please try again." });
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: "idle" });
  }, []);

  const post = state.status === "success" ? state.post : null;
  const error = state.status === "error" ? state.message : null;
  const loading = state.status === "loading";

  return { post, error, loading, fetchPost, reset };
}
