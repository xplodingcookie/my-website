"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import PaperPlane from "./PaperPlane";
import useReducedMotion from "./useReducedMotion";

type Point = readonly [number, number];
type Curve = readonly [Point, Point, Point, Point];
interface Flight {
  id: number;
  path: string;
  x: number[];
  y: number[];
  rotate: number[];
  length: number[];
}

/** Up off the end of the address, then banking back over the page. */
const COURSE: Curve = [[0, 0], [34, -48], [22, -170], [-190, -215]];
const SAMPLES = 24;

/**
 * Samples a Bézier into keyframes. Easing is baked into the samples (the
 * keyframes themselves play linearly), so the plane, its heading and the
 * dotted line behind it stay in step.
 */
function plot(id: number): Flight {
  const [a, b, c, d] = COURSE;
  const flight: Flight = {
    id, path: `M${a} C${b} ${c} ${d}`, x: [], y: [], rotate: [], length: [0],
  };
  for (let i = 0; i <= SAMPLES; i++) {
    const s = i / SAMPLES;
    const t = s * s * (3 - 2 * s) * 0.5 + s * 0.5;
    const u = 1 - t;
    const at = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
    const slope = (k: 0 | 1) => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
    const x = at(0), y = at(1);
    // The icon already points at −45°. The course never crosses ±180°, so no unwrapping.
    const heading = (Math.atan2(slope(1), slope(0)) * 180) / Math.PI + 45;
    if (i > 0) flight.length.push(flight.length[i - 1] + Math.hypot(x - flight.x[i - 1], y - flight.y[i - 1]));
    flight.x.push(x);
    flight.y.push(y);
    // Turn onto the course over the first few frames instead of snapping to it.
    flight.rotate.push(heading * Math.min(1, i / 4));
  }
  const total = flight.length[SAMPLES];
  flight.length = flight.length.map(l => l / total);
  return flight;
}

function FlyingPlane({ flight, onDone }: { flight: Flight; onDone: () => void }) {
  const mask = useId();
  return (
    <>
      <motion.svg className="email-trail" aria-hidden="true"
        initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.75, duration: 0.6 }}>
        <mask id={mask} maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">
          <motion.path d={flight.path} fill="none" stroke="#fff" strokeWidth="8"
            initial={{ pathLength: 0 }} animate={{ pathLength: flight.length }}
            transition={{ duration: 1, ease: "linear" }} />
        </mask>
        <path d={flight.path} mask={`url(#${mask})`} fill="none" stroke="var(--accent)" strokeWidth="2"
          strokeLinecap="round" strokeDasharray="0.1 8" />
      </motion.svg>
      <motion.span className="email-flight"
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
        animate={{ x: flight.x, y: flight.y, rotate: flight.rotate, opacity: [1, 1, 0], scale: [1, 1.1, 0.6] }}
        transition={{ duration: 1, ease: "linear", opacity: { duration: 1, times: [0, 0.75, 1] }, scale: { duration: 1, times: [0, 0.35, 1] } }}
        onAnimationComplete={onDone}>
        <PaperPlane />
      </motion.span>
    </>
  );
}

const MESSAGES = {
  idle: "Press to copy",
  copied: "Address copied. Talk soon :)",
  failed: "Couldn’t copy it, sorry! Try the Email button.",
};

export default function EmailButton({ email }: { email: string }) {
  const reduced = useReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [status, setStatus] = useState<keyof typeof MESSAGES>("idle");
  const [launched, setLaunched] = useState(0);
  const [flights, setFlights] = useState<Flight[]>([]);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    let copied = true;
    try { await navigator.clipboard.writeText(email); }
    catch { copied = false; }
    setStatus(copied ? "copied" : "failed");
    // A second press during the await may have started its own timer.
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), copied ? 5000 : 9000);
    if (!copied || reduced) return;
    const id = launched + 1;
    setLaunched(n => n + 1);
    setFlights(list => [...list, plot(id)]);
  }

  const spoken = status === "idle" ? "" : MESSAGES[status];
  return (
    <div className="email">
      <button type="button" onClick={copy} className="email-button needs-js" aria-label={`Copy email address ${email}`}>
        <span className="email-address">{email}</span>
        <span className="email-plane">
          {/* Each launch leaves an empty slot; the next plane glides in to fill it. */}
          <motion.span key={launched} className="email-parked"
            initial={launched ? { x: -14, y: 16, opacity: 0, scale: 0.6 } : false}
            animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            transition={{ delay: 0.8, type: "spring", stiffness: 210, damping: 17, opacity: { delay: 0.8, duration: 0.2 } }}>
            <PaperPlane />
          </motion.span>
          {flights.map(flight => (
            <FlyingPlane key={flight.id} flight={flight}
              onDone={() => setFlights(list => list.filter(({ id }) => id !== flight.id))} />
          ))}
        </span>
      </button>
      <noscript>
        <a href={`mailto:${email}`} className="email-button"><span className="email-address">{email}</span><span className="email-plane"><PaperPlane /></span></a>
      </noscript>
      <p className="email-status needs-js" data-status={status} aria-hidden="true">{MESSAGES[status]}</p>
      <span className="sr-only" role="status">{spoken}</span>
    </div>
  );
}
