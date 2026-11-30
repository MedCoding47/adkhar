import React from "react";
import { AbsoluteFill } from "remotion";

// Profile picture for @light.in.dunya — 1080x1080, safe inside the circle crop.
export type AvatarProps = { variant: "path" | "arch" | "lamp" };

const INK = "#0B1512";
const GREEN = ["#123A2E", "#1C4D3C", "#25624B", "#2F7559"];
const SUN = "#FFE2A8";
const GLOW = "#FFB37A";
const SAND = "#F2E3BF";

const Sky: React.FC = () => (
  <>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0C221B" />
        <stop offset="0.55" stopColor="#1A4436" />
        <stop offset="0.8" stopColor="#8A6A3C" />
        <stop offset="1" stopColor="#E0A866" />
      </linearGradient>
      <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={GLOW} stopOpacity="0.85" />
        <stop offset="0.45" stopColor={GLOW} stopOpacity="0.25" />
        <stop offset="1" stopColor={GLOW} stopOpacity="0" />
      </radialGradient>
      <radialGradient id="sun" cx="0.5" cy="0.6" r="0.6">
        <stop offset="0" stopColor="#FFF8E6" />
        <stop offset="0.7" stopColor={SUN} />
        <stop offset="1" stopColor="#F5B867" />
      </radialGradient>
    </defs>
  </>
);

const PathScene: React.FC = () => (
  <svg viewBox="0 0 1080 1080" width="1080" height="1080">
    <Sky />
    <rect width="1080" height="1080" fill="url(#sky)" />
    <circle cx="540" cy="600" r="420" fill="url(#halo)" />
    <circle cx="540" cy="600" r="170" fill="url(#sun)" />
    <path d="M0 610 C 260 570, 420 640, 620 600 S 960 560, 1080 590 V1080 H0Z" fill={GREEN[3]} />
    <path d="M0 700 C 300 660, 560 730, 1080 680 V1080 H0Z" fill={GREEN[2]} />
    <path d="M0 810 C 340 770, 700 840, 1080 790 V1080 H0Z" fill={GREEN[1]} />
    <path d="M0 920 C 380 890, 720 950, 1080 900 V1080 H0Z" fill={GREEN[0]} />
    {/* path: wide at the bottom, thinning toward the sun */}
    <path d="M528 612 C 510 690, 600 740, 590 820 C 580 900, 430 960, 410 1080 L 640 1080 C 650 970, 700 900, 690 820 C 680 730, 560 690, 552 612 Z" fill={SAND} />
  </svg>
);

const ArchScene: React.FC = () => (
  <svg viewBox="0 0 1080 1080" width="1080" height="1080">
    <Sky />
    <defs>
      <clipPath id="archClip">
        <path d="M300 1080 V520 C 300 330, 420 230, 540 170 C 660 230, 780 330, 780 520 V1080 Z" />
      </clipPath>
    </defs>
    <rect width="1080" height="1080" fill={INK} />
    <circle cx="540" cy="560" r="470" fill="url(#halo)" opacity="0.35" />
    <g clipPath="url(#archClip)">
      <rect width="1080" height="1080" fill="url(#sky)" />
      <circle cx="540" cy="640" r="300" fill="url(#halo)" />
      <circle cx="540" cy="650" r="125" fill="url(#sun)" />
      <path d="M0 660 C 300 630, 700 690, 1080 650 V1080 H0Z" fill={GREEN[2]} />
      <path d="M0 790 C 300 760, 700 820, 1080 780 V1080 H0Z" fill={GREEN[1]} />
      <path d="M0 930 C 300 900, 700 960, 1080 920 V1080 H0Z" fill={GREEN[0]} />
      <path d="M530 662 C 515 740, 590 790, 580 860 C 570 940, 470 990, 455 1080 L 625 1080 C 635 990, 680 930, 670 860 C 660 780, 560 735, 550 662 Z" fill={SAND} />
    </g>
    <path d="M300 1080 V520 C 300 330, 420 230, 540 170 C 660 230, 780 330, 780 520 V1080" fill="none" stroke={SAND} strokeWidth="14" opacity="0.9" />
  </svg>
);

const LampScene: React.FC = () => (
  <svg viewBox="0 0 1080 1080" width="1080" height="1080">
    <Sky />
    <rect width="1080" height="1080" fill={INK} />
    <circle cx="540" cy="600" r="480" fill="url(#halo)" opacity="0.55" />
    {/* chain */}
    <line x1="540" y1="0" x2="540" y2="250" stroke={SAND} strokeWidth="10" opacity="0.7" />
    {/* lantern body */}
    <path d="M470 250 H610 L640 300 H440 Z" fill={SAND} />
    <path d="M440 300 H640 C 680 420, 690 560, 640 700 H440 C 390 560, 400 420, 440 300 Z" fill="#E9B871" />
    <path d="M465 320 H615 C 645 430, 650 560, 615 680 H465 C 430 560, 435 430, 465 320 Z" fill="url(#sun)" />
    {/* window ribs */}
    <path d="M540 320 V680 M465 500 H615" stroke="#C98E45" strokeWidth="9" opacity="0.55" />
    <path d="M440 700 H640 L605 760 H475 Z" fill={SAND} />
    <circle cx="540" cy="790" r="22" fill={SAND} />
    {/* crescent finial */}
    <path d="M540 150 a40 40 0 1 0 0.1 0 Z" fill="none" />
  </svg>
);

export const Avatar: React.FC<AvatarProps> = ({ variant }) => (
  <AbsoluteFill style={{ background: INK }}>
    {variant === "path" ? <PathScene /> : variant === "arch" ? <ArchScene /> : <LampScene />}
  </AbsoluteFill>
);
