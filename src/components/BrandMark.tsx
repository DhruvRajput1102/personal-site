"use client";

import * as React from "react";

interface BrandMarkProps {
  className?: string;
  overEmerald?: boolean;
}

export function BrandMark({ className = "h-6 w-6", overEmerald = false }: BrandMarkProps) {
  const uid = React.useId().replace(/:/g, "");
  const maskId = `dr-cut-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          <rect width="64" height="64" fill="#ffffff" />
          <path
            d="M21.4 19.4 L42.6 44.6"
            stroke="#000000"
            strokeWidth="8.6"
            strokeLinecap="butt"
          />
        </mask>
      </defs>
      <path
        d="M32 52.5 V11.5 H40 A10.25 10.25 0 0 1 40 32 H24 A10.25 10.25 0 0 0 24 52.5 H32 Z"
        stroke={overEmerald ? "var(--banner-ink)" : "var(--emerald)"}
        strokeWidth="6.0"
        strokeLinejoin="miter"
        mask={`url(#${maskId})`}
      />
      <polygon
        points="11.7,7.8 21.9,23.1 39.0,43.5 52.3,56.2 42.1,40.9 25.0,20.5"
        fill={overEmerald ? "var(--banner-ink)" : "var(--ink)"}
      />
    </svg>
  );
}
