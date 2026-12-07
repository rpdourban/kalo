"use client";

export function KaloLogo({ size = 26 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="18" fill="#121417" />
      <circle cx="32" cy="32" r="21" stroke="#252930" strokeWidth="4.5" />
      {/* Macro & plate aperture arcs */}
      <path
        d="M32 11 A21 21 0 0 1 52.3 26.8"
        stroke="#E87D1E"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M51.6 39.5 A21 21 0 0 1 25.2 51.9"
        stroke="#6CC255"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M16.2 45.8 A21 21 0 0 1 21.8 13.7"
        stroke="#38A8F5"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Sculptural geometric K */}
      <path
        d="M25.5 22.5 V41.5 M25.5 32 L38.5 22.5 M30.2 29.2 L39.2 41.5"
        stroke="#F6F6F4"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
