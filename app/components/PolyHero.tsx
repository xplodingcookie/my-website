"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";
import useReducedMotion from "./useReducedMotion";
import useMediaQuery from "./useMediaQuery";
import HeroFallback from "./HeroFallback";
import { INTRO_DONE_EVENT, INTRO_SEEN_KEY } from "./Preloader";
import styles from "./PolyHero.module.css";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

/* The opening animation: held back until the intro has gone, played once,
   then finished. */
type Entrance = "waiting" | "in" | "shown";

export default function PolyHero() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const shortViewport = useMediaQuery("(max-height: 559px)");
  const staticLayout = reduced || shortViewport;
  const restingProgress = useMotionValue(0);
  const [paused, setPaused] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [ended, setEnded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [entrance, setEntrance] = useState<Entrance>();
  const { scrollY } = useScroll();
  /* The next section rises over the pinned stage. `cover` is how many pixels
     of the stage it has taken from the bottom, measured from the layout and
     negative while it is still below the fold. */
  const geometry = useMotionValue({ bottom: 1e6, height: 0, top: 0, overlap: 0 });
  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const measure = () =>
      geometry.set({
        bottom: track.getBoundingClientRect().bottom + window.scrollY,
        height: stage.offsetHeight,
        top: parseFloat(getComputedStyle(stage).top) || 0,
        overlap: -parseFloat(getComputedStyle(track).marginBottom) || 0,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [geometry, staticLayout]);
  /* The stage is pinned from the very top of the page, so the flight answers
     the first pixel of scroll and ends as the stage lets go. */
  const scrollYProgress = useTransform(() => {
    const { bottom, height, top } = geometry.get();
    /* the static layout has no distance to fly */
    const distance = Math.max(bottom - height - top, 1);
    return Math.min(Math.max(scrollY.get() / distance, 0), 1);
  });
  const textOpacity = useTransform(scrollYProgress, [0, 0.125], [1, 0]);
  const textScale = useTransform(scrollYProgress, [0, 0.125], [1, 1.3]);

  const cover = useTransform(() => {
    const { bottom, height, top, overlap } = geometry.get();
    const edge = bottom - overlap - scrollY.get() - top;
    return Math.min(height - edge, overlap);
  });
  /* The scene lifts at half speed, so the plane stays ahead of the page. */
  const sceneY = useTransform(cover, (px) => -Math.max(px, 0) * 0.5);
  /* Lines thin out just above the arriving section and are gone by its rule.
     It is a mask, so whatever the page's ground is shows through. */
  const sceneMask = useTransform(cover, (px) =>
    px <= -96
      ? "none"
      : `linear-gradient(to top, transparent ${px}px, #000 ${px + 96}px)`,
  );
  const chromeOpacity = useTransform(cover, [-150, -30], [1, 0]);
  /* The flight ends by fading into the page. */
  const sceneOpacity = useTransform(scrollYProgress, [0.85, 1], [1, 0]);

  useMotionValueEvent(scrollYProgress, "change", (value) =>
    setUnavailable(value >= 0.11),
  );
  useMotionValueEvent(cover, "change", (px) => setEnded(px >= -30));

  useEffect(() => {
    const line = stageRef.current?.querySelector("h1 span span");
    if (sessionStorage.getItem(INTRO_SEEN_KEY)) {
      setEntrance(line?.getAnimations?.().length === 0 ? "shown" : "in");
      return;
    }
    setEntrance("waiting");
    let timer: ReturnType<typeof setTimeout>;
    // The intro slides away upwards; start as it uncovers the heading.
    const enter = () => {
      timer = setTimeout(() => setEntrance("in"), 250);
    };
    window.addEventListener(INTRO_DONE_EVENT, enter, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener(INTRO_DONE_EVENT, enter);
    };
  }, []);

  const hidden = unavailable && !focused && !staticLayout;
  const gone = ended && !staticLayout;
  return (
    <section
      id="top"
      ref={trackRef}
      className={`${styles.track} ${staticLayout ? styles.trackStatic : ""}`}
      aria-label="Introduction"
      data-entrance={entrance}
    >
      <noscript>
        <style>{`.${styles.track}{height:auto!important;margin-bottom:0!important}.${styles.stage}{position:relative!important;top:0!important}`}</style>
      </noscript>
      <div className={styles.stage} ref={stageRef} data-hero-stage>
        <motion.div
          className={styles.scene}
          style={
            staticLayout
              ? { maskImage: "none", WebkitMaskImage: "none" }
              : {
                  maskImage: sceneMask,
                  WebkitMaskImage: sceneMask,
                  opacity: sceneOpacity,
                }
          }
          aria-hidden="true"
        >
          <motion.div
            className={styles.lift}
            style={{ y: staticLayout ? 0 : sceneY }}
          >
            <HeroScene
              progress={shortViewport ? restingProgress : scrollYProgress}
              paused={paused}
              reduced={reduced}
              entered={entrance === "in" || entrance === "shown"}
            />
          </motion.div>
        </motion.div>
        <div
          className={styles.sightline}
          data-hero-sightline
          aria-hidden="true"
        />
        <motion.div
          className={`${styles.inner} ${gone ? styles.gone : ""}`}
          style={{ opacity: staticLayout ? 1 : chromeOpacity }}
        >
          <motion.p
            className={styles.corners}
            style={{ opacity: staticLayout ? 1 : textOpacity }}
            data-hero-corners
          >
            <span>Mathematics × Computer Science</span>
            <span>Melbourne, Australia</span>
          </motion.p>
          <motion.div
            className={styles.copy}
            data-hero-copy
            inert={hidden}
            aria-hidden={hidden || undefined}
            onFocusCapture={(event) =>
              // Keyboard focus keeps the copy on screen. A mouse press on a
              // link should not hold it there for the flight down the page.
              setFocused(event.target.matches(":focus-visible"))
            }
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setFocused(false);
            }}
            style={
              staticLayout || focused
                ? { opacity: 1, scale: 1 }
                : { opacity: textOpacity, scale: textScale }
            }
          >
            <h1>
              <span className={`${styles.line} ${styles.greeting}`}>
                <span>Hi, I’m</span>
              </span>{" "}
              <strong className={styles.line} data-hero-name>
                <span>
                  Dong Li<span className={styles.period}>.</span>
                </span>
              </strong>
            </h1>
            <div>
              <p className={styles.tagline}>
                I love everything maths and computer science{"\u00a0"}:)
              </p>
              <div className={styles.actions}>
                {/* SmoothScroll flies a data-flight link through the whole dive. */}
                <a href="#about" className="button-primary" data-flight>
                  Take flight <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a href="#experience" className={styles.secondary}>
                  <span>See my work</span>
                </a>
              </div>
            </div>
          </motion.div>
          <div className={styles.bottomline}>
            <span className={styles.role}>Software engineer</span>
            {!reduced && (
              <button
                type="button"
                className={`${styles.motionToggle} needs-js`}
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Play hero motion" : "Pause hero motion"}
              >
                {paused ? (
                  <Play size={14} aria-hidden="true" />
                ) : (
                  <Pause size={14} aria-hidden="true" />
                )}
                {paused ? "Play" : "Pause"}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
