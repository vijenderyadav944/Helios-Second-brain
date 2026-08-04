"use client";

/** Hand-drawn 18px line icons — 1.5px stroke, currentColor. */

interface IconProps {
  size?: number;
}

const S = (size?: number) => ({
  width: size ?? 18,
  height: size ?? 18,
  viewBox: "0 0 18 18",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const IconCosmos = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M9 3.5v11M3.5 9h11" opacity={0.9} />
    <path d="M5.6 5.6l6.8 6.8M12.4 5.6l-6.8 6.8" opacity={0.35} />
    <circle cx="9" cy="9" r="1.6" fill="currentColor" stroke="none" />
  </svg>
);

export const IconGraph = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <circle cx="4.5" cy="13" r="1.8" />
    <circle cx="13.5" cy="13" r="1.8" />
    <circle cx="9" cy="4.5" r="1.8" />
    <path d="M5.8 11.6L8 6.3M12.2 11.6L10 6.3M6.3 13h5.4" opacity={0.6} />
  </svg>
);

export const IconTimeline = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M2.5 9h13" />
    <path d="M5 6.8v4.4M9 5.4v7.2M13 6.8v4.4" opacity={0.6} />
    <circle cx="9" cy="9" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const IconSpaces = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <circle cx="9" cy="9" r="3.4" />
    <ellipse cx="9" cy="9" rx="7" ry="2.6" opacity={0.5} transform="rotate(-18 9 9)" />
  </svg>
);

export const IconInbox = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M3 10.5V13a1.5 1.5 0 001.5 1.5h9A1.5 1.5 0 0015 13v-2.5" />
    <path d="M3 10.5h3.4l1 1.6h3.2l1-1.6H15" opacity={0.6} />
    <path d="M9 3.2v5.4M6.8 6.4L9 8.7l2.2-2.3" />
  </svg>
);

export const IconSpark = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M9 2.8c.5 3.3 2.9 5.7 6.2 6.2-3.3.5-5.7 2.9-6.2 6.2-.5-3.3-2.9-5.7-6.2-6.2 3.3-.5 5.7-2.9 6.2-6.2z" />
  </svg>
);

export const IconClose = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M5 5l8 8M13 5l-8 8" />
  </svg>
);

export const IconBack = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M11.5 4L6.5 9l5 5" />
  </svg>
);

export const IconVault = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M3.6 5.2l5.4-2.4 5.4 2.4v5.1c0 2.6-2.1 4.2-5.4 5.5-3.3-1.3-5.4-2.9-5.4-5.5V5.2z" opacity={0.55} />
    <path d="M9 6.4v5.2M6.7 8.9h4.6" />
  </svg>
);

export const IconShield = ({ size }: IconProps) => (
  <svg {...S(size)}>
    <path d="M9 2.8l5.2 2v4c0 3.3-2.1 5.6-5.2 6.9C5.9 14.4 3.8 12.1 3.8 8.8v-4l5.2-2z" />
    <circle cx="9" cy="8.6" r="1.3" fill="currentColor" stroke="none" opacity={0.8} />
  </svg>
);
