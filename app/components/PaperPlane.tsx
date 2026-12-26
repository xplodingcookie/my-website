import { useId } from "react";

/**
 * The hero's folded dart, drawn flat: the paper's coloured face on the wings,
 * its plain white side where the body folds under. Its nose points up and to
 * the right (−45°). Line weight comes from chrome.css.
 */
export default function PaperPlane({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 40 40" className={`paper-plane ${className}`} aria-hidden="true" focusable="false">
      <defs>
        {/* The hero plane's sheen (hero/paperDart.ts), from nose to tail. */}
        <linearGradient id={`${id}near`} gradientUnits="userSpaceOnUse" x1="35" y1="4" x2="5" y2="19">
          <stop offset="0" stopColor="#6366f1" /><stop offset=".5" stopColor="#a855f7" /><stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={`${id}far`} gradientUnits="userSpaceOnUse" x1="36" y1="5" x2="23" y2="35">
          <stop offset="0" stopColor="#6366f1" /><stop offset=".5" stopColor="#a855f7" /><stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path className="paper-plane-under" d="M37 3 13.5 22.5 14.5 34.5 19 26.5Z" />
      <path className="paper-plane-shade" d="M37 3 13.9 22.5 14.4 28.2Z" />
      <path fill={`url(#${id}near)`} d="M37 3 3 15.5 13.5 22.5Z" />
      <path fill={`url(#${id}far)`} d="M37 3 19 26.5 26 36.5Z" />
    </svg>
  );
}
