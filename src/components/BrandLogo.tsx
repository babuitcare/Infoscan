import { useId } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'header' | 'footer';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-20 w-20',
  header: 'h-9 w-9',
  footer: 'h-10 w-10',
};

export function BrandLogo({ size = 'md', className = '', alt }: BrandLogoProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const shellId = `infoscan-shell-${uid}`;
  const glowId = `infoscan-glow-${uid}`;
  const rimId = `infoscan-rim-${uid}`;
  const laserId = `infoscan-laser-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_CLASSES[size]} shrink-0 drop-shadow-[0_2px_6px_rgba(2,44,34,0.28)] ${className}`}
      aria-hidden={alt ? undefined : true}
      aria-label={alt}
    >
      <defs>
        {/* Deep Forest-Obsidian Emerald Shell */}
        <linearGradient
          id={shellId}
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#065F46" />
          <stop offset="48%" stopColor="#022C22" />
          <stop offset="100%" stopColor="#011913" />
        </linearGradient>

        {/* Subtle Inner Optical Depth Glow */}
        <radialGradient
          id={glowId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(24 18) rotate(50) scale(44)"
        >
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#022C22" stopOpacity="0" />
        </radialGradient>

        {/* Crisp Emerald-Mint Architectural Rim */}
        <linearGradient
          id={rimId}
          x1="4"
          y1="4"
          x2="60"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.75" />
          <stop offset="50%" stopColor="#059669" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.6" />
        </linearGradient>

        {/* High-Contrast Optical Scan Beam */}
        <linearGradient
          id={laserId}
          x1="8"
          y1="32"
          x2="56"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
          <stop offset="20%" stopColor="#34D399" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#ECFDF5" stopOpacity="1" />
          <stop offset="80%" stopColor="#34D399" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer Bold Squircle */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${shellId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${glowId})`} />
      <rect
        x="2.8"
        y="2.8"
        width="58.4"
        height="58.4"
        rx="15.2"
        stroke={`url(#${rimId})`}
        strokeWidth="1.8"
      />

      {/* Bold Optical Viewfinder Corners */}
      <path
        d="M13 21V16.5C13 14.567 14.567 13 16.5 13H21"
        stroke="#34D399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M43 13H47.5C49.433 13 51 14.567 51 16.5V21"
        stroke="#34D399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M13 43V47.5C13 49.433 14.567 51 16.5 51H21"
        stroke="#34D399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M43 51H47.5C49.433 51 51 49.433 51 47.5V43"
        stroke="#34D399"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Bold Sculpted "IS" Monogram */}
      {/* "I" Pillar */}
      <rect x="19" y="21" width="5.8" height="22" rx="2.9" fill="#FFFFFF" />

      {/* Stylish Architectural "S" Ribbon */}
      <path
        d="M43.25 23.6H34.5C32.2909 23.6 30.5 25.3909 30.5 27.6C30.5 29.8091 32.2909 31.6 34.5 31.6H39.75C41.9591 31.6 43.75 33.3909 43.75 35.6C43.75 37.8091 41.9591 39.6 39.75 39.6H30.5"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Accent Scanner Dot */}
      <circle cx="21.9" cy="17.2" r="1.9" fill="#34D399" />

      {/* High-Precision Optical Scan Beam */}
      <rect x="8.5" y="30.8" width="47" height="2.4" rx="1.2" fill={`url(#${laserId})`} />
    </svg>
  );
}
