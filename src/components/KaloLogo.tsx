"use client";

export function KaloLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#141518" />
      <rect x="7" y="8" width="18" height="3.2" rx="1.6" fill="#F26B5B" />
      <rect x="7" y="13.2" width="13.5" height="3.2" rx="1.6" fill="#E6A13C" />
      <rect x="7" y="18.4" width="16" height="3.2" rx="1.6" fill="#59C36A" />
      <rect x="7" y="23.4" width="9.5" height="3.2" rx="1.6" fill="#3FA7F5" />
      <circle cx="22.8" cy="25" r="1.8" fill="#E87D1E" />
    </svg>
  );
}
