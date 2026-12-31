import type { ReactNode } from "react";

/**
 * Reusable image frame.
 * When `src` is missing it shows a labelled placeholder with the recommended
 * upload size, so every empty image slot stays visible and self-explaining.
 */
export function ImageFrame({
  src,
  alt,
  label = "Image",
  recommended = "1200 × 1600 px",
  ratio = "4 / 5",
  priority = false,
  className = "",
  children,
}: {
  src?: string | null;
  alt: string;
  label?: string;
  recommended?: string;
  ratio?: string;
  priority?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`frame ${className}`} style={{ aspectRatio: ratio }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="frame-img"
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      ) : (
        <div className="frame-ph" role="img" aria-label={`${label} placeholder`}>
          <b>{label}</b>
          <span>Recommended {recommended}</span>
          <small>JPG or PNG, well lit, 2 MB or less</small>
        </div>
      )}
      {children}
    </div>
  );
}
