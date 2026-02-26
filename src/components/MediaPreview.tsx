"use client";

import { InstagramPost } from "@/lib/instagram/types";
import { PhotoPreview } from "./PhotoPreview";
import { VideoPreview } from "./VideoPreview";

interface MediaPreviewProps {
  post: InstagramPost;
}

export function MediaPreview({ post }: MediaPreviewProps) {
  return (
    <div className="w-full">
      {/* Username */}
      <p className="mb-3 text-sm text-zinc-500">@{post.username}</p>

      {/* Media content routed by type */}
      {post.type === "image" && (
        <PhotoPreview item={post.items[0]} shortcode={post.shortcode} />
      )}

      {post.type === "video" && (
        <VideoPreview item={post.items[0]} shortcode={post.shortcode} />
      )}

      {post.type === "carousel" && (
        /* Carousel placeholder — implemented in Task 2 */
        <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-500">
          Carousel with {post.items.length} items — coming next
        </div>
      )}
    </div>
  );
}
