"use client";

interface KaloLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkTone?: "dark" | "light";
}

export function KaloLogo({
  size = 30,
  showWordmark = false,
  wordmarkTone = "dark",
}: KaloLogoProps) {
  return (
    <span
      className="kalo-brand-mark"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.max(8, Math.round(size * 0.28)),
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect width="64" height="64" rx="18" fill="#0D0F14" />
        <circle cx="32" cy="32" r="21.2" stroke="#1F2430" strokeWidth="3.8" />
        <path
          d="M33.8 10.9 A21.2 21.2 0 0 1 52.1 38.6"
          stroke="#FF542E"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M24.8 51.9 A21.2 21.2 0 0 1 14.6 19.9"
          stroke="#10B981"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M24.2 21.4 V42.6 M24.7 32 L38.1 21.5 M29.6 28.2 L39 42.6"
          stroke="#FAFBFC"
          strokeWidth="4.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="39.8" cy="30.5" r="2.4" fill="#FF542E" />
      </svg>

      {showWordmark && (
        <span
          className="display"
          style={{
            fontSize: `${Math.max(1.08, size * 0.044)}rem`,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            color: wordmarkTone === "light" ? "#FAFBFC" : "#0D0F14",
          }}
        >
          kalo<span style={{ color: "#FF542E" }}>.</span>
        </span>
      )}
    </span>
  );
}
