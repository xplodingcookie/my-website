"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import useReducedMotion from "./useReducedMotion";

/**
 * How many ribbits each poke earns, after two quiet hops: Fibonacci, naturally.
 * The next term is 5, by which point the frog has had enough and sends the kids.
 */
const RIBBITS = [0, 0, 1, 1, 2, 3];
const FROGLETS = 5;
const HOPS = 6;
const ribbits = (n: number) => Array(n).fill("ribbit").join(" ");

/** Crouch, stretch on the way up, squash on landing, settle. */
const HOP = {
  y: [0, 0, -30, 0, 0, 0],
  scaleX: [1, 1.16, 0.92, 1, 1.12, 1],
  scaleY: [1, 0.8, 1.1, 1, 0.88, 1],
};

function Froglet({ index, stride, onDone }: { index: number; stride: number; onDone?: () => void }) {
  const duration = HOPS * 0.34;
  const height = 13 + (index % 3) * 4;
  return (
    <motion.span className="froglet"
      initial={{ x: 0, y: 0, opacity: 0 }}
      animate={{
        x: Array.from({ length: HOPS * 2 + 1 }, (_, i) => (i / 2) * stride),
        y: Array.from({ length: HOPS * 2 + 1 }, (_, i) => (i % 2 ? -height : 0)),
        opacity: [0, 1, 1, 0],
      }}
      transition={{
        delay: 0.25 + index * 0.17,
        x: { delay: 0.25 + index * 0.17, duration, ease: "linear" },
        y: { delay: 0.25 + index * 0.17, duration, ease: Array.from({ length: HOPS * 2 }, (_, i) => (i % 2 ? "easeIn" : "easeOut")) },
        opacity: { delay: 0.25 + index * 0.17, duration, times: [0, 0.06, 0.88, 1] },
      }}
      onAnimationComplete={onDone}>
      <Image src="/frog_transparent.png" alt="" width={26} height={26} />
    </motion.span>
  );
}

export default function FooterFrog() {
  const reduced = useReducedMotion();
  const body = useAnimationControls();
  const ground = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pokes, setPokes] = useState(0);
  const [bubble, setBubble] = useState("");
  const [parade, setParade] = useState<{ id: number; stride: number } | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function poke() {
    if (!reduced) body.start({ ...HOP, transition: { duration: 0.62, times: [0, 0.16, 0.44, 0.7, 0.82, 1], ease: "easeInOut" } });
    clearTimeout(timer.current);
    const finale = pokes === RIBBITS.length;
    if (finale) {
      const width = ground.current?.clientWidth ?? 320;
      if (!reduced) setParade(last => ({ id: (last?.id ?? 0) + 1, stride: Math.min(560, width - 90) / HOPS }));
      // Without motion there is no parade, so the frog says the last term itself.
      setBubble(reduced ? ribbits(FROGLETS) : "go, my children");
    } else {
      setBubble(ribbits(RIBBITS[pokes]));
    }
    setPokes(finale ? 0 : pokes + 1);
    timer.current = setTimeout(() => setBubble(""), finale ? 2600 : 1600);
  }

  return (
    <div ref={ground} className="frog-ground">
      {parade && Array.from({ length: FROGLETS }, (_, i) => (
        <Froglet key={`${parade.id}-${i}`} index={i} stride={parade.stride}
          onDone={i === FROGLETS - 1 ? () => setParade(null) : undefined} />
      ))}
      <button type="button" className="frog needs-js" onClick={poke} aria-label="Poke the frog">
        <motion.span className="frog-body" animate={body}>
          <Image src="/frog_transparent.png" alt="" width={60} height={60} />
        </motion.span>
      </button>
      <noscript><span className="frog"><Image src="/frog_transparent.png" alt="" width={60} height={60} /></span></noscript>
      {/* Steps aside while the frog has something to say. */}
      <p className="frog-motto" data-hushed={bubble || parade ? true : undefined}>Made with curiosity.</p>
      <span className="sr-only" role="status">{bubble}</span>
      <AnimatePresence>
        {bubble && (
          <motion.span key={pokes} className="frog-says" data-parade={parade ? true : undefined} aria-hidden="true"
            initial={{ opacity: 0, x: -6, rotate: -4 }} animate={{ opacity: 1, x: 0, rotate: -4 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
