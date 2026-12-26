"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { ReactNode, useRef } from "react";
import useReducedMotion from "./useReducedMotion";

/** Dated entries along a rail that fills as they are read. */
export default function Timeline({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.6"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return (
    <div ref={ref} className="career">
      <div className="career-rail" aria-hidden="true"><motion.span style={{ scaleY: reduced ? 1 : scaleY }} /></div>
      <ol>{children}</ol>
    </div>
  );
}
