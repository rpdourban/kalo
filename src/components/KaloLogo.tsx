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
        gap: Math.max(7, Math.round(size * 0.28)),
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
        <rect width="64" height="64" rx="18" fill="#142720" />
        <circle cx="32" cy="32" r="21" stroke="#244237" strokeWidth="4" />
        <path
          d="M34.2 11.1 A21 21 0 0 1 52.4 37.1"
          stroke="#E06D3B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M26.2 52.2 A21 21 0 0 1 14.2 20.9"
          stroke="#68B97F"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M24.2 21.5 V42.5 M24.7 32.1 L38 21.6 M29.6 28.2 L38.9 42.5"
          stroke="#FAF7F2"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="39.8" cy="30.5" r="2.4" fill="#E89B48" />
      </svg>

      {showWordmark && (
        <span
          className="display"
          style={{
            fontSize: `${Math.max(1.05, size * 0.044)}rem`,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            lineHeight: 1,
            color: wordmarkTone === "light" ? "#FAF7F2" : "#16221D",
          }}
        >
          Kalo
        </span>
      )}
    </span>
  );
}
