"use client";

interface KaloLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkTone?: "dark" | "light";
}

const SPOKES = Array.from({ length: 20 }).map((_, i) => {
  const angle = (-90 + i * 18) * (Math.PI / 180);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const x1 = 32 + 17.5 * cos;
  const y1 = 32 + 17.5 * sin;
  const x2 = 32 + 25.5 * cos;
  const y2 = 32 + 25.5 * sin;
  const accent =
    i === 0 || i === 1
      ? "#5B5FEF"
      : i === 2 || i === 3
        ? "#00A6FB"
        : i === 4
          ? "#10C65A"
          : null;
  return { i, x1, y1, x2, y2, accent };
});

export function KaloLogo({
  size = 28,
  showWordmark = false,
  wordmarkTone = "dark",
}: KaloLogoProps) {
  const ink = wordmarkTone === "light" ? "#FFFFFF" : "#111318";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.max(7, Math.round(size * 0.28)),
        userSelect: "none",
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
        {SPOKES.map((s) => (
          <line
            key={s.i}
            x1={s.x1.toFixed(2)}
            y1={s.y1.toFixed(2)}
            x2={s.x2.toFixed(2)}
            y2={s.y2.toFixed(2)}
            stroke={s.accent || ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ))}
        <path
          d="M27.5 23.5V40.5M28 33L37.5 26M30.5 31L38 40.5"
          stroke={ink}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span
          style={{
            fontFamily: "var(--font-sans), -apple-system, sans-serif",
            fontSize: `${Math.round(size * 0.68)}px`,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            lineHeight: 1,
            color: ink,
          }}
        >
          kalo
        </span>
      )}
    </span>
  );
}
