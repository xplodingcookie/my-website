"use client";
import { useEffect, useRef, useState } from "react";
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
import {
  INTRO_DONE_EVENT,
  INTRO_DRAWN_EVENT,
  INTRO_SEEN_KEY,
} from "./Preloader";
import styles from "./PolyHero.module.css";

type Scene = typeof import("./HeroScene").default;

/* The opening animation: held back until the intro has gone and the scene is
   built, played once, then finished. */
type Entrance = "waiting" | "in" | "shown";
/* How long the introduction waits for a scene that is slow or never comes. */
const SCENE_PATIENCE_MS = 1200;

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
  /* Building the scene holds the page up for a moment, so it is done while
     nothing is moving: before the introduction enters, and on a first visit
     while the finished intro drawing stands still. */
  const [staged, setStaged] = useState(false);
  /* The scene's code arrives on its own, and is put on stage the moment both
     are ready (a lazy component would wait out React's fallback delay). */
  const [HeroScene, setHeroScene] = useState<Scene>();
  const [introGone, setIntroGone] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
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
    let mounted = true;
    void import("./HeroScene").then(
      (scene) => mounted && setHeroScene(() => scene.default),
    );
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    const line = stageRef.current?.querySelector("h1 span span");
    const stage = () => setStaged(true);
    if (sessionStorage.getItem(INTRO_SEEN_KEY)) {
      stage();
      // A page that hydrated late is already showing its introduction.
      if (line?.getAnimations?.().length === 0) setEntrance("shown");
      else {
        setEntrance("waiting");
        setIntroGone(true);
      }
      return;
    }
    setEntrance("waiting");
    let timer: ReturnType<typeof setTimeout>;
    // The intro slides away upwards; start as it uncovers the heading.
    const enter = () => {
      stage();
      timer = setTimeout(() => setIntroGone(true), 250);
    };
    window.addEventListener(INTRO_DRAWN_EVENT, stage, { once: true });
    window.addEventListener(INTRO_DONE_EVENT, enter, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener(INTRO_DRAWN_EVENT, stage);
      window.removeEventListener(INTRO_DONE_EVENT, enter);
    };
  }, []);
  useEffect(() => {
    if (!introGone) return;
    const enter = () =>
      setEntrance((now) => (now === "waiting" ? "in" : now));
    if (sceneReady) return enter();
    const timer = setTimeout(enter, SCENE_PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [introGone, sceneReady]);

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
            {staged && HeroScene ? (
              <HeroScene
                progress={shortViewport ? restingProgress : scrollYProgress}
                paused={paused}
                reduced={reduced}
                entered={entrance === "in" || entrance === "shown"}
                onReady={() => setSceneReady(true)}
              />
            ) : (
              <HeroFallback />
            )}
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
