"use client";

import { useEffect, useRef, useState } from "react";
import { defaultMimoAssets, type MimoAssets, type MimoState } from "@/lib/mimoShared";
import { useMimoOptional } from "./MimoContext";

/**
 * Mimo, the BookVerse mascot.
 * Plays the uploaded MP4/WebM loop for a state when one exists. Otherwise it
 * shows the uploaded image, then the built-in image, then the built-in PNG.
 * There is never an empty box or a broken image.
 */
export function MimoCharacter({
  state = "idle",
  size = 96,
  className = "",
  assets,
  paused,
  eager = false,
  decorative = false,
}: {
  state?: MimoState;
  size?: number | string;
  className?: string;
  assets?: MimoAssets;
  paused?: boolean;
  eager?: boolean;
  decorative?: boolean;
}) {
  const ctx = useMimoOptional();
  const pool = assets ?? ctx?.config.assets ?? defaultMimoAssets();
  const asset = pool[state] ?? pool.idle;
  const isPaused = paused ?? ctx?.paused ?? false;
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageSrc, setImageSrc] = useState(asset.image);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setImageSrc(asset.image);
    setVideoFailed(false);
  }, [asset.image, state]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPaused) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Autoplay can be blocked. The poster image stays visible.
      });
    }
  }, [isPaused, asset.video, videoFailed]);

  const label = decorative ? undefined : `Mimo, ${state}`;
  const dims = typeof size === "number" ? { width: size, height: size } : { width: size, height: size };

  return (
    <span
      className={`mimo-char mimo-char--${state} ${isPaused ? "is-paused" : ""} ${className}`}
      style={dims}
      data-state={state}
    >
      {asset.video && !videoFailed ? (
        <video
          key={asset.video}
          ref={videoRef}
          className="mimo-char-media"
          src={asset.video}
          poster={asset.image}
          muted
          loop
          playsInline
          autoPlay
          preload={eager ? "auto" : "metadata"}
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setVideoFailed(true)}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="mimo-char-media"
          src={imageSrc}
          alt={label || ""}
          width={512}
          height={512}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => {
            if (imageSrc !== asset.imagePng) setImageSrc(asset.imagePng);
          }}
        />
      )}
    </span>
  );
}
