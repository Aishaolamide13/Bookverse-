"use client";

import { useEffect, useRef, useState } from "react";
import type { DesignData, DesignElement } from "@/lib/studio";

export function textureCss(texture: DesignData["texture"]): React.CSSProperties {
  if (texture === "paper") {
    return {
      backgroundImage:
        "radial-gradient(rgba(90,60,35,0.07) 0.7px, transparent 0.7px), radial-gradient(rgba(90,60,35,0.04) 0.7px, transparent 0.7px)",
      backgroundSize: "11px 11px, 17px 17px",
      backgroundPosition: "0 0, 5px 7px",
    };
  }
  if (texture === "linen") {
    return {
      backgroundImage:
        "repeating-linear-gradient(0deg, rgba(90,60,35,0.045) 0, rgba(90,60,35,0.045) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(90,60,35,0.045) 0, rgba(90,60,35,0.045) 1px, transparent 1px, transparent 4px)",
    };
  }
  if (texture === "grain") {
    return {
      backgroundImage:
        "radial-gradient(rgba(255,255,255,0.09) 0.6px, transparent 0.6px), radial-gradient(rgba(0,0,0,0.12) 0.5px, transparent 0.5px)",
      backgroundSize: "3px 3px, 5px 5px",
      backgroundPosition: "0 0, 1px 2px",
    };
  }
  return {};
}

export function elementStyle(el: DesignElement): React.CSSProperties {
  return {
    position: "absolute",
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    transform: `rotate(${el.rotation || 0}deg)`,
    transformOrigin: "center center",
    opacity: el.opacity ?? 1,
    boxShadow: el.shadow ? "0 18px 46px rgba(30,20,12,0.32)" : undefined,
  };
}

export function ElementBody({ el }: { el: DesignElement }) {
  if (el.type === "text") {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          fontFamily: el.font === "body" ? "var(--font-body)" : "var(--font-display)",
          fontSize: el.size,
          fontWeight: el.weight ?? 500,
          color: el.color,
          textAlign: el.align,
          lineHeight: el.lineHeight,
          letterSpacing: el.letterSpacing,
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
        }}
      >
        {el.text}
      </div>
    );
  }
  if (el.type === "image") {
    return el.src ? (
      <div style={{ width: "100%", height: "100%", overflow: "hidden", borderRadius: el.radius ?? 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={el.src}
          alt=""
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: el.fit ?? "cover", borderRadius: el.radius ?? 0, transform: `scale(${el.zoom ?? 1})`, transformOrigin: "center center" }}
        />
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: el.radius ?? 8,
          border: "2px dashed rgba(123,91,63,0.4)",
          background: "rgba(233,220,201,0.55)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#8a7866",
          fontFamily: "var(--font-body)",
          fontSize: 22,
          gap: 8,
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#8a7866" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-4-4L5 21" />
        </svg>
        Add an image
      </div>
    );
  }
  if (el.type === "shape") {
    if (el.shape === "line") {
      return <div style={{ width: "100%", height: Math.max(1, el.strokeWidth ?? 3), background: el.fill ?? "#3B2A1D", marginTop: "max(0px, 50% - 2px)" }} />;
    }
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: el.fill,
          borderRadius: el.shape === "ellipse" ? "50%" : el.radius ?? 0,
          border: el.strokeWidth ? `${el.strokeWidth}px solid ${el.stroke ?? "#3B2A1D"}` : undefined,
        }}
      />
    );
  }
  if (el.type === "sticker") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.min(el.w, el.h) * 0.9, lineHeight: 1 }}>
        {el.emoji ?? "✨"}
      </div>
    );
  }
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        border: `${el.strokeWidth ?? 3}px solid ${el.stroke ?? "#3B2A1D"}`,
        borderRadius: el.radius ?? 4,
      }}
    />
  );
}

/** Renders the design at its true size, scaled to a measured container. */
export function DesignSurface({ data, width, rounded = 0 }: { data: DesignData; width: number; rounded?: number }) {
  const scale = width / data.width;
  const background =
    data.background.type === "gradient"
      ? `linear-gradient(${data.background.angle}deg, ${data.background.from}, ${data.background.to})`
      : data.background.color;
  return (
    <div style={{ width, height: data.height * scale, position: "relative", overflow: "hidden", borderRadius: rounded }}>
      <div
        style={{
          width: data.width,
          height: data.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          background,
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", inset: 0, ...textureCss(data.texture), pointerEvents: "none" }} />
        {data.elements.map((el) => (
          <div key={el.id} style={elementStyle(el)}>
            <ElementBody el={el} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DesignThumb({ data, rounded = 10 }: { data: DesignData; rounded?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(240);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(w);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ width: "100%", overflow: "hidden", borderRadius: rounded, background: "#efe3d2" }}>
      <DesignSurface data={data} width={width} rounded={rounded} />
    </div>
  );
}
