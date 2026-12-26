"use client";

import Image from "next/image";
import { useInView } from "framer-motion";
import { PointerEvent, useEffect, useRef, useState } from "react";
import useReducedMotion from "./useReducedMotion";

// The ninja as a feasible region. Each edge is a line that just touches the
// silhouette of pfp.png (its 1024px pixel space, y down), so he sits inside
// every constraint. Vertices run clockwise from the origin.
const REGION = [[-19, 1023], [-19, 589], [410, 39], [651, -48], [1009, 82], [1139, 441], [983, 1023]];
// 19 × 16 whole squares of graph paper, with the origin on a crossing. The
// frame is its outer edge, so only the inner lines are drawn.
const CELL = 80;
const VIEW = { x: -179, y: -177, width: 19 * CELL, height: 16 * CELL };
const GRID = [
  ...Array.from({ length: 18 }, (_, i) => `M${VIEW.x + (i + 1) * CELL} ${VIEW.y}v${VIEW.height}`),
  ...Array.from({ length: 15 }, (_, i) => `M${VIEW.x} ${VIEW.y + (i + 1) * CELL}h${VIEW.width}`),
].join("");

// A tetrahedron and an octahedron, strayed in from the hero.
const SOLIDS = "M96 34L172 160H20ZM96 34V160M1240 640L1312 712L1240 784L1168 712ZM1168 712H1312";

const corners = REGION.map(point => point.join()).join(" ");

// Every sloping constraint runs on a little past the corners it makes; the
// other two edges are the axes themselves.
const constraints = REGION.slice(1, -1).map(([x1, y1], i) => {
  const [x2, y2] = REGION[i + 2];
  const reach = 72 / Math.hypot(x2 - x1, y2 - y1);
  const dx = (x2 - x1) * reach, dy = (y2 - y1) * reach;
  return { x1: x1 - dx, y1: y1 - dy, x2: x2 + dx, y2: y2 + dy };
});

const TOP = 3;
// How near the pointer may come, in pfp.png pixels, before the marker bolts.
const SHY = 190;

export default function AboutPortrait() {
  const figure = useRef<HTMLDivElement>(null);
  const seen = useInView(figure, { once: true, amount: 0.6 });
  const reduced = useReducedMotion();
  const [corner, setCorner] = useState(0);
  const [fled, setFled] = useState<number | null>(null);
  const goal = seen ? fled ?? TOP : 0;

  // Walk edge by edge, the short way round, as the simplex method would.
  useEffect(() => {
    if (corner === goal) return;
    const n = REGION.length;
    const step = (goal - corner + n) % n <= n / 2 ? 1 : n - 1;
    const timer = setTimeout(() => setCorner(reduced ? goal : (corner + step) % n), reduced ? 0 : 190);
    return () => clearTimeout(timer);
  }, [corner, goal, reduced]);

  // Corner the marker and it runs to one of the three corners furthest from
  // the pointer.
  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = VIEW.x + ((event.clientX - box.left) / box.width) * VIEW.width;
    const py = VIEW.y + ((event.clientY - box.top) / box.height) * VIEW.height;
    const away = REGION.map(([x, y]) => Math.hypot(x - px, y - py));
    if (!seen || away[goal] > SHY) return;
    const refuges = REGION.map((_, i) => i).filter(i => i !== goal).sort((a, b) => away[b] - away[a]);
    setFled(refuges[Math.floor(Math.random() * 3)]);
  }

  const [x, y] = REGION[corner];
  return (
    <figure className="portrait">
      <div ref={figure} className="ninja" onPointerMove={point} onPointerDown={point}>
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
          <path d={GRID} className="ninja-grid" />
          <path d={SOLIDS} className="ninja-solids" />
          {constraints.map((line, i) => <line key={i} {...line} className="ninja-constraint" />)}
          <polygon points={corners} className="ninja-region" />
          <text x="1262" y="1080" className="ninja-label">x</text>
          <text x="-74" y="-108" className="ninja-label">y</text>
        </svg>
        <Image src="/pfp.png" alt="Dong Li’s illustrated ninja avatar" width={1024} height={1024}
          sizes="(max-width: 700px) 64vw, 400px" className="ninja-avatar" />
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`} aria-hidden="true">
          <path d="M-79 1023H1262M1246 1013L1264 1023L1246 1033M-19 1083V-132M-29 -116L-19 -134L-9 -116" className="ninja-axis" />
          <circle r="15" className="ninja-marker" style={{ transform: `translate(${x}px, ${y}px)` }} />
        </svg>
      </div>
      <figcaption className="portrait-caption">The human behind the code.</figcaption>
    </figure>
  );
}
