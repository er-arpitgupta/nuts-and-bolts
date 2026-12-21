import type { CSSProperties } from "react";
import "./success-mark.css";

const DOTS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2;
  const distance = index % 2 ? 56 : 68;
  return {
    "--x": `${Math.round(Math.cos(angle) * distance)}px`,
    "--y": `${Math.round(Math.sin(angle) * distance)}px`,
  } as CSSProperties;
});

/** Animated check mark (CSS only) for the order confirmation. */
export function SuccessMark({ tone = "success" }: { tone?: "success" | "warning" }) {
  return (
    <div className="success-mark" data-tone={tone} aria-hidden="true">
      <span className="success-mark__disc" />
      <span className="success-mark__pulse" />
      {DOTS.map((style, index) => (
        <span key={index} className="success-mark__dot" style={style} />
      ))}
      <svg
        className="success-mark__icon"
        viewBox="0 0 52 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle className="success-mark__circle" cx="26" cy="26" r="24" />
        <path className="success-mark__check" d="M15 27l7.5 7.5L37.5 19" />
      </svg>
    </div>
  );
}
