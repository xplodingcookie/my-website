"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, RotateCcw } from "lucide-react";
import FeasibleGraph from "./FeasibleGraph";
import useReducedMotion from "./useReducedMotion";
import { SIMPLE } from "../linear-programming/problem";
import { calculateGeometry } from "../linear-programming/geometry";

const X1 = <><var>x</var><sub>1</sub></>;
const X2 = <><var>x</var><sub>2</sub></>;
const M = ({ children }: { children: ReactNode }) => (
  <span className="math">{children}</span>
);

// Each vertex on the walk, with the constraints that are tight there.
const steps: {
  at: [number, number];
  tight: string[];
  text: string;
  body: ReactNode;
}[] = [
  {
    at: [0, 0],
    tight: [],
    text: "At (0, 0), all three constraints hold. Increasing x1 improves the objective until x1 = 4 stops us.",
    body: (
      <>
        All three constraints hold here. Increasing <M>{X1}</M> improves the
        objective until <M>{X1} = 4</M> stops us.
      </>
    ),
  },
  {
    at: [4, 0],
    tight: ["x1"],
    text: "Now increase x2. At (4, 2), x1 + x2 = 6 stops the move. The objective rises from 12 to 16.",
    body: (
      <>
        Now increase <M>{X2}</M>. At <M>(4, 2)</M>, <M>{X1} + {X2} = 6</M> stops
        the move, and the objective rises from 12 to 16.
      </>
    ),
  },
  {
    at: [4, 2],
    tight: ["x1", "sum"],
    text: "No feasible edge improves the objective, so (4, 2) is optimal.",
    body: (
      <>
        No feasible edge improves the objective, so <M>(4, 2)</M> is optimal.
      </>
    ),
  },
];
const last = steps.length - 1;

export default function FeaturedProject() {
  const [step, setStep] = useState(0);
  // The preview walks to the optimum once, the first time it is seen. Any sign
  // that someone is about to use it themselves ends that for good.
  const [walk, setWalk] = useState<"waiting" | "playing" | "done">("waiting");
  const plot = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const geometry = useMemo(() => calculateGeometry(SIMPLE), []);
  const path = useMemo(() => steps.slice(0, step + 1).map((s) => s.at), [step]);
  const { at, tight, text, body } = steps[step];
  const [x, y] = at;
  const z = 3 * x + 2 * y;
  const takeOver = () => setWalk("done");

  useEffect(() => {
    if (reduced || walk !== "waiting" || !plot.current) return;
    const seen = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setWalk("playing"),
      { threshold: 0.75 },
    );
    seen.observe(plot.current);
    return () => seen.disconnect();
  }, [reduced, walk]);

  useEffect(() => {
    if (walk !== "playing") return;
    if (reduced || step === last) {
      setWalk("done");
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), 1600);
    return () => clearTimeout(timer);
  }, [reduced, walk, step]);

  const row = (name: string) => (tight.includes(name) ? "is-tight" : undefined);

  return (
    <article className="simplex">
      <div className="simplex-copy">
        <div>
          <p className="work-eyebrow">
            <span>Simplex visualiser</span>
            <span className="simplex-live">Interactive</span>
          </p>
          <h3 className="work-title">
            <Link href="/linear-programming">
              Interactive Linear Programming
              <span className="work-stop" aria-hidden="true">.</span>
            </Link>
          </h3>
          <p className="work-standfirst">An algorithm you can reason through.</p>
          <p className="work-text">
            I built a two-phase Simplex solver and a visual way to follow it.
            Step through improving vertices, inspect the constraints, then try a
            problem of your own.
          </p>
        </div>
        <div className="simplex-problem">
        <div
          className="lp math"
          role="math"
          aria-label="Maximise z = 3 x1 + 2 x2, subject to x1 ≤ 4, x2 ≤ 4, x1 + x2 ≤ 6, and x1, x2 ≥ 0"
        >
          <div aria-hidden="true">
            <i>maximise</i>
            <b><var>z</var> = 3{X1}</b><b>+</b><b>2{X2}</b>
          </div>
          <div aria-hidden="true" className={row("x1")}>
            <i>subject to</i>
            <b>{X1}</b><b /><b /><b>≤</b><b>4</b>
          </div>
          <div aria-hidden="true">
            <i /><b /><b /><b>{X2}</b><b>≤</b><b>4</b>
          </div>
          <div aria-hidden="true" className={row("sum")}>
            <i /><b>{X1}</b><b>+</b><b>{X2}</b><b>≤</b><b>6</b>
          </div>
          <div aria-hidden="true">
            <i /><b>{X1}</b><b>,</b><b>{X2}</b><b>≥</b><b>0</b>
          </div>
        </div>
        </div>
        <Link href="/linear-programming" className="work-link">
          Open the playground <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className="simplex-figure" onPointerDown={takeOver}>
        <div className="simplex-key">
          <span aria-hidden="true">
            <i /> Current <i className="is-next" /> Next
          </span>
          <span>Step {step + 1} of {steps.length}</span>
        </div>

        <div className="simplex-plot" ref={plot}>
          <FeasibleGraph
            geometry={geometry}
            point={at}
            candidate={steps[step + 1]?.at}
            path={path}
            feasible
            description={`Maximise 3x1 + 2x2. Current point (${x}, ${y}); objective ${z}. ${text}`}
          />
          {/* Written on the figure, the way a textbook labels one. */}
          <div className="simplex-labels" aria-hidden="true">
            <span data-label="region">feasible region</span>
            <span data-label="x1" className={`math ${row("x1") ?? ""}`}>{X1} = 4</span>
            <span data-label="x2" className="math">{X2} = 4</span>
            <span data-label="sum" className={`math ${row("sum") ?? ""}`}>{X1} + {X2} = 6</span>
          </div>
        </div>

        <div className="simplex-working">
          {/* Quiet while the preview plays itself; it speaks once it's yours. */}
          <div
            className="simplex-readout"
            aria-live={walk === "playing" ? "off" : "polite"}
            aria-atomic="true"
          >
            <p className={`simplex-value math${step === last ? " is-optimal" : ""}`}>
              <span>({x}, {y})</span>{" "}
              <span><var>z</var> = <strong>{z}</strong></span>
            </p>
            <p className="simplex-why">{body}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              takeOver();
              setStep((step + 1) % steps.length);
            }}
            onPointerEnter={takeOver}
            onFocus={takeOver}
            className="simplex-step needs-js"
            aria-label={
              step === last ? "Reset the simplex preview" : "Next simplex step"
            }
          >
            {step === last ? "Reset" : "Next step"}
            {step === last ? (
              <RotateCcw size={16} aria-hidden="true" />
            ) : (
              <ArrowRight size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
