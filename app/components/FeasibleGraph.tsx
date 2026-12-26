"use client";
import { memo, useEffect, useId, useRef } from "react";
import { motion } from "framer-motion";
import useReducedMotion from "./useReducedMotion";
import type { Geometry } from "../linear-programming/geometry";
import { format, type Point } from "../linear-programming/problem";
import { travelPlan, PLOT_SPAN } from "../linear-programming/travel";

type Props = {
  geometry: Geometry;
  point: number[];
  candidate?: number[];
  path: number[][];
  description: string;
  feasible: boolean;
  pace?: number;
  // Given an objective, the line of equal value travels with the point.
  objective?: number[];
  variant?: keyof typeof LAYOUTS;
};
// Two drawings of one plot, both PLOT_SPAN across: the home-page card's tight
// notebook figure, and the playground's roomier square with finer graph paper.
// The playground's colours and stroke widths are in its own stylesheet.
const LAYOUTS = {
  card: {
    width: 266, height: 260, left: 24, top: 23,
    guideStart: 10, guideStop: 7, minRing: 6, minConnector: 9,
    ring: 3.6, halo: 5.8, dot: 4,
  },
  playground: {
    width: 320, height: 320, left: 50, top: 50,
    guideStart: 15, guideStop: 11, minRing: 8, minConnector: 12,
    ring: 5, halo: 11, dot: 5,
  },
};
// The region's own edges. Where an unbounded region is merely cut off by the
// viewing window it gets no outline, so the frame never reads as a constraint.
export function regionEdges({ polygon, extent }: Geometry): [Point, Point][] {
  const cut = (p: Point, q: Point) =>
    [0, 1].some((i) => p[i] > extent * 0.999 && q[i] > extent * 0.999);
  return polygon
    .map((p, i): [Point, Point] => [p, polygon[(i + 1) % polygon.length]])
    .filter(([p, q]) => !cut(p, q));
}
function FeasibleGraph({
  geometry,
  point,
  candidate,
  path,
  description,
  feasible,
  pace = 1,
  objective,
  variant = "card",
}: Props) {
  const reduced = useReducedMotion();
  // Keep geometry in one fixed coordinate system. Only the browser scales it;
  // labels use the outer SVG's native pixels and never shrink with the plot.
  // The margins hold only the tick and axis labels, so the plot fills the rest.
  const layout = LAYOUTS[variant];
  const roomy = variant === "playground";
  const { width, height, left, top } = layout;
  const id = useId().replace(/:/g, "");
  const right = left + PLOT_SPAN,
    bottom = top + PLOT_SPAN,
    unit = PLOT_SPAN / geometry.extent;
  const project = (p: number[]): Point => [
    left + p[0] * unit,
    bottom - p[1] * unit,
  ];
  const coords = (pts: number[][]) =>
    pts.map((p) => project(p).join(",")).join(" ");
  const [px, py] = project(point);
  const [cx, cy] = candidate ? project(candidate) : [0, 0];
  // The next-vertex guide keeps clear of both endpoints: the connector starts
  // outside the current dot's halo and its arrowhead stops short of the ring.
  // A short move gets no connector at all — just the ring — and a move too
  // small to distinguish from the current point shows nothing.
  const guideLength = Math.hypot(cx - px, cy - py);
  const guideFrom = layout.guideStart;
  const guideTo = guideLength - layout.guideStop;
  const showCandidate = !!candidate && guideLength >= layout.minRing;
  const showConnector = guideTo - guideFrom >= layout.minConnector;
  const [ux, uy] =
    guideLength > 0 ? [(cx - px) / guideLength, (cy - py) / guideLength] : [0, 0];
  // The marker walks the pivot's real route: every traversed edge in sequence
  // at a brisk pace, with the trail drawing on beneath it — single steps ease
  // into their vertex, longer runs cruise at constant speed. Backward moves,
  // problem changes, and reduced motion reposition instantly. The route is
  // computed once per step (keyed), so re-renders never restart a run.
  const pts = path.map(project);
  const pathKey = `${reduced}:${pts.length}:${px}:${py}`;
  const animRef = useRef<{
    key: string;
    geometry: Geometry;
    pts: Point[];
    travel: {
      x: number[];
      y: number[];
      drawn: number[];
      times: number[];
      duration: number;
      ease: "linear" | "easeInOut";
    } | null;
  } | null>(null);
  if (
    animRef.current?.key !== pathKey ||
    animRef.current?.geometry !== geometry
  ) {
    const prev = animRef.current;
    let travel = null;
    if (
      !reduced &&
      prev &&
      prev.geometry === geometry &&
      pts.length > prev.pts.length
    ) {
      const waypoints = [
        prev.pts[prev.pts.length - 1],
        ...pts.slice(prev.pts.length),
      ];
      // Already projected, so no rescaling; `pace` carries the Speed setting.
      const plan = travelPlan(waypoints, 1, pace);
      let full = 0;
      for (let i = 1; i < pts.length; i++)
        full += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (plan && full > 1e-6)
        travel = {
          x: waypoints.map((p) => p[0]),
          y: waypoints.map((p) => p[1]),
          drawn: plan.times.map(
            (t) => (full - plan.total + t * plan.total) / full,
          ),
          times: plan.times,
          duration: plan.duration,
          ease: plan.ease,
        };
    }
    animRef.current = { key: pathKey, geometry, pts, travel };
  }
  const travel = animRef.current.travel;
  const stride = travel
    ? { duration: travel.duration, times: travel.times, ease: travel.ease }
    : { duration: 0 };
  const hydrated = useRef(false);
  useEffect(() => {
    hydrated.current = true;
  }, []);
  const magnitude = 10 ** Math.floor(Math.log10(geometry.extent / 4));
  const tickStep =
    [1, 2, 5, 10]
      .map((n) => n * magnitude)
      .find((n) => n >= geometry.extent / 6) ?? magnitude;
  const ticks = Array.from(
    { length: Math.floor(geometry.extent / tickStep) + 1 },
    (_, i) => i * tickStep,
  );
  // The playground's graph-paper cells stay readable at any zoom: at least 14
  // units on the plot's own scale, never finer than whole numbers.
  const minGrid = 14 / unit;
  const gridMagnitude = 10 ** Math.floor(Math.log10(Math.max(minGrid, 0.1)));
  const cell =
    unit *
    Math.max(
      1,
      [1, 2, 5, 10]
        .map((n) => n * gridMagnitude)
        .find((n) => n >= minGrid) ?? gridMagnitude,
    );
  const atX = (n: number) => `${(n / width) * 100}%`;
  const atY = (n: number) => `${(n / height) * 100}%`;
  // Direction of a·x₁ + b·x₂ = constant, in screen coordinates.
  const steepness = objective ? Math.hypot(objective[0], objective[1]) : 0;
  const level =
    objective && steepness > 0
      ? [
          (objective[1] / steepness) * PLOT_SPAN * 1.5,
          (objective[0] / steepness) * PLOT_SPAN * 1.5,
        ]
      : null;
  const tickLabel = (n: number) =>
    Math.abs(n) >= 10000 ? n.toExponential(0).replace("e+", "e") : format(n);
  return (
    <svg
      className="feasible-graph"
      role="img"
      aria-labelledby={`${id}-title ${id}-desc`}
    >
      <title id={`${id}-title`}>Feasible region and Simplex path</title>
      <desc id={`${id}-desc`}>{description}</desc>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="100%"
        aria-hidden="true"
      >
        <defs>
          {roomy ? (
            <>
              <pattern
                id={`${id}-grid`}
                width={cell}
                height={cell}
                patternUnits="userSpaceOnUse"
                x={left}
                y={bottom}
              >
                <path
                  d={`M${cell} 0H0V${cell}`}
                  fill="none"
                  className="graph-grid"
                />
              </pattern>
              <marker
                id={`${id}-arrow`}
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path d="M0 0L6 3L0 6" className="graph-arrowhead" />
              </marker>
            </>
          ) : (
            <marker
              id={`${id}-arrow`}
              markerWidth="5"
              markerHeight="4"
              refX="4.5"
              refY="1.8"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0L4.5 1.8L0 3.6Z" className="graph-arrowhead" />
            </marker>
          )}
          <clipPath id={`${id}-window`}>
            <rect x={left} y={top} width={PLOT_SPAN} height={PLOT_SPAN} />
          </clipPath>
        </defs>
        {/* Graph paper: the card's is ruled at the ticks. */}
        {roomy ? (
          <>
            <rect
              x={left}
              y={top}
              width={PLOT_SPAN}
              height={PLOT_SPAN}
              fill={`url(#${id}-grid)`}
            />
            <path
              d={`M${left} ${top - 12}V${bottom}H${right + 12}`}
              fill="none"
              className="graph-axis"
            />
          </>
        ) : (
          <path
            d={ticks
              .slice(1)
              .map((n) => `M${left + n * unit} ${top}V${bottom}M${left} ${bottom - n * unit}H${right}`)
              .join("")}
            fill="none"
            className="graph-grid"
          />
        )}
        {geometry.boundaries.map(([from, to], i) => {
          const [x1, y1] = project(from);
          const [x2, y2] = project(to);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className="graph-boundary"
            />
          );
        })}
        {/* The card's axes and their ticks, over the constraint hairlines. */}
        {!roomy && (
          <>
            <path
              d={`M${left} ${top - 5}V${bottom}H${right + 5}${ticks
                .map((n) => {
                  const x = left + n * unit;
                  const y = bottom - n * unit;
                  return n === 0 ? "" : `M${x} ${bottom}v2.2M${left} ${y}h-2.2`;
                })
                .join("")}`}
              fill="none"
              className="graph-axis"
            />
            <path
              d={`M${left - 1.7} ${top - 4}L${left} ${top - 8.5}L${left + 1.7} ${top - 4}ZM${right + 4} ${bottom - 1.7}L${right + 8.5} ${bottom}L${right + 4} ${bottom + 1.7}Z`}
              className="graph-axis-tip"
            />
          </>
        )}
        {geometry.polygon.length > 0 && (
          <>
            <polygon
              points={coords(geometry.polygon)}
              className="graph-feasible"
            />
            {!roomy && (
              <path
                d={regionEdges(geometry)
                  .map(([p, q]) => `M${project(p)}L${project(q)}`)
                  .join("")}
                fill="none"
                className="graph-outline"
              />
            )}
          </>
        )}
        {level && (
          <g clipPath={`url(#${id}-window)`}>
            <motion.g
              initial={false}
              animate={
                travel ? { x: travel.x, y: travel.y } : { x: px, y: py }
              }
              transition={stride}
            >
              <line
                x1={-level[0]}
                y1={-level[1]}
                x2={level[0]}
                y2={level[1]}
                className="graph-level"
              />
            </motion.g>
          </g>
        )}
        <motion.polyline
          points={coords(path)}
          fill="none"
          className="graph-trail"
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: travel ? travel.drawn : 1 }}
          transition={stride}
        />
        {showCandidate && (
          <motion.g
            key={`cand-${pts.length}`}
            initial={hydrated.current ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={
              reduced
                ? { duration: 0 }
                : { delay: travel ? travel.duration : 0, duration: 0.2 }
            }
          >
            {showConnector && (
              <path
                d={`M${px + ux * guideFrom} ${py + uy * guideFrom}L${px + ux * guideTo} ${py + uy * guideTo}`}
                fill="none"
                className="graph-next"
                markerEnd={`url(#${id}-arrow)`}
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={layout.ring}
              className="graph-next graph-next-point"
            />
          </motion.g>
        )}
        {/* The marker takes the accent once it stands on the region; a Phase I
            point still hunting for it stays in ink. */}
        <motion.circle
          initial={false}
          animate={travel ? { cx: travel.x, cy: travel.y } : { cx: px, cy: py }}
          transition={stride}
          r={layout.halo}
          className="graph-halo"
          data-searching={!feasible}
        />
        <motion.circle
          initial={false}
          animate={travel ? { cx: travel.x, cy: travel.y } : { cx: px, cy: py }}
          transition={stride}
          r={layout.dot}
          className="graph-point"
          data-searching={!feasible}
        />
      </svg>
      <g className="graph-ticks">
        {ticks.map((n, i) => (
          <g key={i}>
            <text
              x={atX(left + n * unit)}
              y={atY(roomy ? bottom + 22 : bottom)}
              dy={roomy ? undefined : "24"}
              textAnchor="middle"
            >
              {tickLabel(n)}
            </text>
            {i > 0 && (
              <text
                x={atX(roomy ? left - 8 : left)}
                y={atY(bottom - n * unit + (roomy ? 4 : 0))}
                dx={roomy ? undefined : "-9"}
                dy={roomy ? undefined : "4.5"}
                textAnchor="end"
              >
                {tickLabel(n)}
              </text>
            )}
          </g>
        ))}
        {roomy && (
          <>
            <text x={atX(right + 18)} y={atY(bottom + 5)}>
              x₁
            </text>
            <text x={atX(left - 7)} y={atY(top - 18)}>
              x₂
            </text>
          </>
        )}
      </g>
      {!roomy && (
        <g className="graph-variable">
          <text x={atX(right + 8.5)} y={atY(bottom)} dx="6" dy="5">
            x
            <tspan className="graph-subscript" dy="4">
              1
            </tspan>
          </text>
          <text
            x={atX(left)}
            y={atY(top - 8.5)}
            dy="-9"
            textAnchor="middle"
          >
            x
            <tspan className="graph-subscript" dy="4">
              2
            </tspan>
          </text>
        </g>
      )}
    </svg>
  );
}
export default memo(FeasibleGraph);
