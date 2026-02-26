"use client";

import { InstagramPost } from "@/lib/instagram/types";
import { PhotoPreview } from "./PhotoPreview";
import { VideoPreview } from "./VideoPreview";
import { Carousel } from "./Carousel";

interface MediaPreviewProps {
  post: InstagramPost;
}

export function MediaPreview({ post }: MediaPreviewProps) {
  return (
    <div className="w-full">
      {/* Username */}
      <p className="mb-3 text-sm" style={{ color: "var(--text-secondary)" }}>
        @{post.username}
      </p>

      {/* Media content routed by type */}
      {post.type === "image" && (
        <PhotoPreview
          item={post.items[0]}
          shortcode={post.shortcode}
          username={post.username}
          timestamp={post.timestamp}
        />
      )}

      {post.type === "video" && (
        <VideoPreview
          item={post.items[0]}
          shortcode={post.shortcode}
          username={post.username}
          timestamp={post.timestamp}
        />
      )}

      {post.type === "carousel" && (
        <Carousel
          items={post.items}
          shortcode={post.shortcode}
          username={post.username}
          timestamp={post.timestamp}
        />
      )}
    </div>
  );
}
