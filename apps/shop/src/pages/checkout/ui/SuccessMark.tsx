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
export function SuccessMark() {
  return (
    <div className="order-success" aria-hidden="true">
      <span className="order-success__disc" />
      <span className="order-success__pulse" />
      {DOTS.map((style, index) => (
        <span key={index} className="order-success__dot" style={style} />
      ))}
      <svg
        className="order-success__icon"
        viewBox="0 0 52 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle className="order-success__circle" cx="26" cy="26" r="24" />
        <path className="order-success__check" d="M15 27l7.5 7.5L37.5 19" />
      </svg>
    </div>
  );
}
