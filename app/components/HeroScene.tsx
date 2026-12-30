"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MotionValue } from "framer-motion";
import HeroFallback from "./HeroFallback";
import { cameraY, cameraZ, FOV, SCENE_LIFT } from "./hero/course";
import { foldPaper, REST_DIHEDRAL } from "./hero/paperDart";

const FIELD_OPACITY = 0.4;
/* The route past the solid, relative to the flight line: near misses set
   against pieces further out, then clear air for the last stretch. Each entry
   is one of the resting satellites' places in the dive: x, y, z, size. */
const ROUTE = [
  [1.9, 0.7, -1, 0.2],
  [-2.2, 1, -1.6, 0.3],
  [-1, -0.6, -2.4, 0.42],
  [2.6, -1.1, -3, 0.5],
  [1.05, 0.66, -4, 0.34],
  [-2.4, -0.5, -4.2, 0.24],
  [-1.5, 1.25, -5, 0.46],
  [0.95, -0.74, -5.9, 0.5],
  [3, 0.9, -6.4, 0.3],
  [-1, 0.6, -7.4, 0.4],
  [2.2, -1.5, -7.8, 0.34],
  [-2.8, -1.2, -8.6, 0.6],
  [1.2, 0.8, -9.4, 0.46],
  [-1.2, -0.9, -10.4, 0.3],
  [3.1, -0.3, -11.2, 0.4],
  [-3.2, 1, -12, 0.44],
] as const;
/* Constellations in the distance, each drawn as one piece. */
const CLUSTERS = [
  [4.4, 1.7, -8],
  [-4.8, 1.5, -10.5],
  [5.2, -1.9, -13.5],
  [-4.4, -2.1, -15.5],
] as const;
export default function HeroScene({
  progress,
  paused,
  reduced,
  entered,
  onSolidChange,
  onReady,
}: {
  progress: MotionValue<number>;
  paused: boolean;
  reduced: boolean;
  /** The first solid holds back until the page is ready to show it. */
  entered: boolean;
  /** Called with the solid's index each time the wireframe changes shape. */
  onSolidChange?: (index: number) => void;
  /** Called once the scene is built and has nothing left to stall on. */
  onReady?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const reducedRef = useRef(reduced);
  const enteredRef = useRef(entered);
  const solidChangeRef = useRef(onSolidChange);
  const readyRef = useRef(onReady);
  const resumeRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    enteredRef.current = entered;
    solidChangeRef.current = onSolidChange;
    readyRef.current = onReady;
  }, [entered, onSolidChange, onReady]);
  useEffect(() => {
    pausedRef.current = paused;
    reducedRef.current = reduced;
    resumeRef.current();
  }, [paused, reduced]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let active = false;
    let copyTopRatio = 0.65;
    const projected = new THREE.Vector3();
    /* ── scene, camera, renderer ── */
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
      });
    } catch {
      return;
    }
    setReady(true);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene = new THREE.Scene();
    /* everything drawn with the pen uses the page's own ink */
    const pageInk = () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--ink")
        .trim() || "black";
    const ink = new THREE.Color(pageInk());
    /* The ink changes with the theme. Materials copy the colour they are
       given, so each one drawn in ink is kept here and repainted on a switch;
       the solids waiting their turn in the morph are not in the scene. */
    const inkMaterials: { color: THREE.Color }[] = [];
    const themeWatcher = new MutationObserver(() => {
      ink.set(pageInk());
      for (const material of inkMaterials) material.color.copy(ink);
    });
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    /* generated environment map, for the sheen on the paper */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture;
    /* enough of the room for a sheen on the paper, not so much that the top
       of the wings burns out to white */
    scene.environmentIntensity = 0.55;
    room.dispose();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    /* start further back on narrow screens so the solid isn't wall-to-wall */
    let startZ = 5.5;
    camera.position.z = startZ;

    /* ── Geometries and helper ── */
    const CUBE = 2 / Math.sqrt(3);
    const geometries = [
      new THREE.TetrahedronGeometry(1),
      /* edge 2/√3 puts the cube on the same unit sphere as the others */
      new THREE.BoxGeometry(CUBE, CUBE, CUBE),
      new THREE.OctahedronGeometry(1),
      new THREE.DodecahedronGeometry(1),
      new THREE.IcosahedronGeometry(1),
    ];
    /* One point per vertex. The solids repeat a vertex for every face that
       meets there, which would print a translucent dot several times over. */
    const verticesOf = (edges: THREE.EdgesGeometry) => {
      const source = edges.getAttribute("position");
      const seen = new Map<string, number[]>();
      for (let i = 0; i < source.count; i++) {
        const v = [source.getX(i), source.getY(i), source.getZ(i)];
        seen.set(v.map((n) => Math.round(n * 1e3)).join(), v);
      }
      return new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.Float32BufferAttribute([...seen.values()].flat(), 3),
      );
    };
    /* Round dots with a one-pixel soft edge, capped so that a vertex passing
       close to the camera stays in proportion to its lines. */
    const dotMaterial = (size: number, opacity: number, cap: number) => {
      const material = new THREE.PointsMaterial({
        color: ink,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <fog_vertex>",
          `#include <fog_vertex>
          gl_PointSize = min(gl_PointSize, ${(cap * renderer.getPixelRatio()).toFixed(1)});`,
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `float edge = length(gl_PointCoord - 0.5);
          diffuseColor.a *= 1.0 - smoothstep(0.5 - fwidth(edge), 0.5, edge);
          #include <opaque_fragment>`,
        );
      };
      material.customProgramCacheKey = () => `dot-${cap}`;
      inkMaterials.push(material);
      return material;
    };
    /* Line widths are in CSS pixels, so the drawing keeps one weight on every
       screen density. */
    const createPoly = (
      g: THREE.BufferGeometry,
      { opacity = 1, width = 1.4, dot = 0.09, cap = 11 } = {},
    ) => {
      const group = new THREE.Group();
      const edges = new THREE.EdgesGeometry(g);
      const line = new LineMaterial({
        color: ink,
        linewidth: width,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      inkMaterials.push(line);
      group.add(
        new LineSegments2(
          new LineSegmentsGeometry().fromEdgesGeometry(edges),
          line,
        ),
        new THREE.Points(verticesOf(edges), dotMaterial(dot, opacity, cap)),
      );
      edges.dispose();
      return group;
    };

    /* ── Foreground solid, inside a holder that follows the pointer ── */
    const holder = new THREE.Group();
    holder.position.y = SCENE_LIFT;
    scene.add(holder);
    // Cache the five original solids instead of allocating on every morph.
    const solids = geometries.map((g) => createPoly(g));
    const solidLines = solids.map(
      (solid) => (solid.children[0] as LineSegments2).material,
    );
    let idx = 0;
    let current = solids[idx];
    holder.add(current);
    solidChangeRef.current?.(idx);

    /* ── The paper plane ── */
    /* Hidden at rest; it fades in as the dive begins. */
    const { group: plane, leftWing, rightWing, show: showPlane } = foldPaper(
      /* the paper is pale in both themes, so its creases stay in dark ink */
      new THREE.Color(0x292535),
    );
    plane.scale.setScalar(0.9);
    plane.rotation.set(-0.06, 0, 0);
    showPlane(0);
    scene.add(plane);

    /* mostly ambient: bright paper everywhere with gentle shading. A hard key
       light turns the undersides into grey shards. The line work is unlit. */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xf1ebff, 2.0));
    const sun = new THREE.DirectionalLight(0xfff6e8, 0.8);
    sun.position.set(-2, 3, 2);
    scene.add(sun);

    /* ── Field: small solids set around the solid at rest, and along the
       flight path once the dive begins ── */
    const FIELD_COUNT = ROUTE.length;
    const fieldSpin: number[] = [];
    const field = new THREE.Group();
    for (let i = 0; i < FIELD_COUNT; i++) {
      const piece = createPoly(geometries[i % geometries.length], {
        opacity: FIELD_OPACITY,
        width: 1,
        dot: 0.034,
        cap: 7,
      });
      piece.rotation.set(i * 0.7, i * 1.3, 0);
      fieldSpin.push(0.002 + (i % 5) * 0.0012);
      field.add(piece);
    }
    scene.add(field);
    const fieldMaterials = field.children.map((piece) =>
      piece.children.map(
        (object) => (object as THREE.Mesh).material as THREE.Material,
      ),
    );

    const clusters = CLUSTERS.map(([x, y, z], c) => {
      const pieces = Array.from({ length: 5 }, (_, i) => {
        const angle = i * 2.399963 + c;
        const size = 0.12 + ((i * 3 + c) % 5) * 0.07;
        const reach = 0.35 + i * 0.27;
        return geometries[(i + c) % geometries.length]
          .clone()
          .rotateX(i + c)
          .scale(size, size, size)
          .translate(
            Math.cos(angle) * reach,
            Math.sin(angle) * reach,
            Math.sin(i * 2.1 + c) * 0.8,
          );
      });
      const merged = mergeGeometries(
        pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece)),
      );
      const cluster = createPoly(merged, { opacity: 0, width: 1, dot: 0.04, cap: 5 });
      [...pieces, merged].forEach((geometry) => geometry.dispose());
      cluster.position.set(x, SCENE_LIFT + y, z);
      scene.add(cluster);
      return cluster;
    });
    const clusterMaterials = clusters.map((piece) =>
      piece.children.map(
        (object) => (object as THREE.Mesh).material as THREE.Material,
      ),
    );

    /* ── Resting composition: the solid fills the clear space above the
       introduction, with the satellites set out to either side of it. All of
       it eases onto the flight line over the first stretch of the dive. ── */
    const restDepth = ROUTE.map((_, i) => -0.6 - i * 0.5);
    /* Four sizes, dealt to each side in turn (odd places stand on the left,
       even on the right) so both get large and small ones. Later places sit
       deeper, so they are drawn a little bigger to hold their size on screen. */
    const REST_SIZES = [0.2, 0.3, 0.14, 0.25];
    const restFullSize = ROUTE.map(
      (_, i) =>
        REST_SIZES[(Math.floor(i / 2) + (i % 2 ? 0 : 2)) % 4] * (1 + i * 0.035),
    );
    /* what each one is drawn at, once composeRest has found it room */
    const restSize = [...restFullSize];
    const flightPath = ROUTE.map(
      ([x, y, z]) => new THREE.Vector3(x, SCENE_LIFT + y, z),
    );
    const restPath = flightPath.map((position) => position.clone());
    const restVisible = flightPath.map(() => 1);
    const rest = { y: SCENE_LIFT, scale: 1 };
    let reveal = 0;
    let lift = SCENE_LIFT;

    const composeRest = (w: number, h: number, copyTop: number, head: number) => {
      const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      /* world units per pixel, one unit in front of the camera */
      const unit = (2 * half) / h;
      const top = Math.max(h * 0.035, head);
      const room = Math.max(copyTop - top - h * 0.03, 120);
      /* The solid takes four fifths of the clear space, so no vertex reaches
         the labels above or the greeting below as it turns. */
      const radius = Math.min(room * 0.4, w * 0.35);
      const centre = top + room / 2;
      rest.scale = radius * unit * startZ;
      rest.y = (h / 2 - centre) * unit * startZ;

      /* Satellites stand in eight evenly spaced rows on each side of the
         solid, alternating between a column close to it and one further out,
         each nudged a little so the grid does not show. The two sides stagger
         their columns, so they balance without mirroring. One with no room
         (narrow screens) waits for the dive. */
      const ROWS = 8;
      const placed: { x: number; y: number; r: number }[] = [];
      restPath.forEach((place, i) => {
        const depth = startZ - restDepth[i];
        const left = i % 2 === 1;
        const slot = Math.floor(i / 2);
        /* 3 and 5 are coprime to 8: each side fills every row once, in an
           order that mixes the sizes up the column */
        const row = (slot * (left ? 3 : 5) + (left ? 0 : 2)) % ROWS;
        const outer = (row + (left ? 0 : 1)) % 2 === 1;
        let r = 0;
        let x = 0;
        let y = 0;
        let fits = false;
        /* a crowded one is drawn smaller before it is left out */
        for (const shrink of [1, 0.85, 0.7, 0.55]) {
          restSize[i] = restFullSize[i] * shrink;
          r = restSize[i] / (unit * depth);
          const top = room / 2 - r;
          const bottom = -(room / 2 - Math.max(r, h * 0.085));
          y =
            top +
            ((row + 0.5) / ROWS) * (bottom - top) +
            Math.sin(i * 12.9898) * room * 0.012;
          const clear = radius * 1.18 + r;
          x =
            (left ? -1 : 1) *
            Math.min(
              Math.max(
                Math.sqrt(Math.max(clear * clear - y * y, 0)),
                radius * 0.95,
              ) +
                (outer ? 0.95 : 0.2) * radius +
                Math.cos(i * 78.233) * radius * 0.07,
              w / 2 - r - 10,
            );
          const px = x;
          const py = y;
          const pr = r;
          fits =
            slot < ROWS &&
            Math.hypot(px, py) > radius * 1.06 + pr &&
            placed.every(
              (p) => Math.hypot(p.x - px, p.y - py) > p.r + pr + 10,
            );
          if (fits) break;
        }
        restVisible[i] = fits ? 1 : 0;
        if (fits) placed.push({ x, y, r });
        place.set(
          x * unit * depth,
          (h / 2 - centre + y) * unit * depth,
          restDepth[i],
        );
      });
    };
    const applyRest = (pr: number) => {
      const k = 1 - THREE.MathUtils.smoothstep(pr, 0, 0.18);
      /* going through the solid its edges open out and the pen presses harder,
         so they are felt going past */
      const through =
        1 - THREE.MathUtils.smoothstep(Math.abs(camera.position.z), 0.4, 2.4);
      holder.scale.setScalar(
        THREE.MathUtils.lerp(1, rest.scale, k) * (1 + through * 0.25),
      );
      solidLines.forEach((material) => {
        material.linewidth = 1.4 + through * 1.4;
      });
      /* the solid holds its height until the introduction has faded, so it
         never sinks through the words */
      const settle = THREE.MathUtils.smoothstep(pr, 0.06, 0.2);
      lift = THREE.MathUtils.lerp(rest.y, SCENE_LIFT, settle);
      field.children.forEach((piece, i) => {
        piece.position.lerpVectors(flightPath[i], restPath[i], k);
        piece.scale.setScalar(THREE.MathUtils.lerp(ROUTE[i][3], restSize[i], k));
      });
    };

    const updateFieldOpacity = (pr: number) => {
      camera.updateMatrixWorld();
      field.children.forEach((piece, i) => {
        // Give the introduction clear space at rest; the full original field
        // returns as soon as the visitor enters the flight.
        projected.copy(piece.position).project(camera);
        const clearance =
          1 -
          THREE.MathUtils.smoothstep(
            (1 - projected.y) / 2,
            copyTopRatio - 0.08,
            copyTopRatio,
          );
        /* in the dive, distance is drawn fainter */
        const depth = camera.position.z - piece.position.z;
        const inFlight = 0.62 - 0.4 * THREE.MathUtils.smoothstep(depth, 1, 11);
        const opacity =
          reveal *
          THREE.MathUtils.lerp(
            FIELD_OPACITY * clearance * restVisible[i],
            inFlight,
            Math.min(pr / 0.1, 1),
          );
        fieldMaterials[i].forEach((material) => {
          material.opacity = opacity;
        });
      });
      clusterMaterials.forEach((materials, i) => {
        const depth = camera.position.z - clusters[i].position.z;
        const opacity =
          0.34 *
          reveal *
          THREE.MathUtils.smoothstep(pr, 0.1, 0.24) *
          (1 - 0.6 * THREE.MathUtils.smoothstep(depth, 5, 18));
        clusters[i].visible = opacity > 0.01;
        materials.forEach((material) => {
          material.opacity = opacity;
        });
      });
    };

    /* ── The flight ── */
    /* The camera follows the scroll through a damper, and the plane rides the
       air a fixed way ahead of it. */
    let eyeAt = 0;
    let airX = 0.4;
    let airY = SCENE_LIFT - 0.45;
    let airVx = 0;
    let airVy = 0;
    let divePitch = 0;
    let flutterPhase = 0;
    const { clamp, lerp, smoothstep: ease } = THREE.MathUtils;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    /* an upright screen sees less to either side, so it flies further off */
    const ahead = () => (camera.aspect < 0.9 ? 4.4 : 2.8);
    const planeShown = (p: number) => clamp((p - 0.04) / 0.08, 0, 1);

    /* ── Pointer tracking ── */
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (
        !active ||
        pausedRef.current ||
        reducedRef.current ||
        e.pointerType === "touch"
      )
        return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = ((e.clientY - bounds.top) / bounds.height) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    /* ── Resize ── */
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      renderer.setSize(w, h, false);
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      startZ = camera.aspect < 0.9 ? 6.6 : 5.5;
      /* offsetTop ignores the copy's scroll-driven scale, so a resize or a
         refresh in mid-flight measures the same resting layout */
      const copy = canvas
        .closest("section")
        ?.querySelector<HTMLElement>("[data-hero-copy]");
      const copyTop = copy ? copy.offsetTop : h * 0.65;
      copyTopRatio = copyTop / h;
      /* the corner labels: the drawing starts beneath them */
      const label = canvas
        .closest("section")
        ?.querySelector<HTMLElement>("[data-hero-corners]");
      const head = label ? label.offsetTop + label.offsetHeight + 8 : 0;
      composeRest(w, h, copyTop, head);
      syncCamera();
      renderer.render(scene, camera);
    };

    /* ── Deterministic timing & easing ── */
    const SHRINK_DUR = 0.2;
    const GROW_DUR = 0.8;
    const START_TO_START_MS = 3500;

    const easeInCubic = (x: number) => x * x * x;
    const easeOutBack = (x: number, s = 1.70158) =>
      --x * x * ((s + 1) * x + s) + 1;

    /* ── Transition state machine ── */
    type Phase = "idle" | "shrinking" | "growing";
    let phase: Phase = "idle";
    let t = 0;

    const trigger = () => {
      if (phase === "idle") {
        t = 0;
        phase = "shrinking";
      }
    };

    /* The first solid grows in with the introduction, then the cycle runs. */
    let started = false;
    let nextMorph = Infinity;
    current.scale.setScalar(0);
    const begin = () => {
      started = true;
      phase = "growing";
      t = 0;
      nextMorph = elapsed + START_TO_START_MS / 1000;
    };

    /* ── Animation loop ── */
    let rafId = 0;
    let lastTime = 0;
    let elapsed = 0;
    const tick = (now: number) => {
      rafId = 0;
      if (!active || pausedRef.current || reducedRef.current) return;
      const dt = clamp(lastTime ? (now - lastTime) / 1000 : 1 / 60, 0.001, 0.05);
      lastTime = now;
      elapsed += dt;
      if (!started && enteredRef.current) begin();
      if (started) reveal = Math.min(reveal + dt / GROW_DUR, 1);
      if (elapsed >= nextMorph) {
        /* never change shape while the camera is on its way through */
        const passing = camera.position.z < 3.4 && camera.position.z > -1.4;
        if (!passing) trigger();
        nextMorph = elapsed + START_TO_START_MS / 1000;
      }

      current.rotation.x += 0.6 * dt;
      current.rotation.y += 0.78 * dt;

      const pr = progress.get();
      eyeAt += (pr - eyeAt) * (1 - Math.exp(-dt * 5.7));

      camera.position.z = cameraZ(eyeAt, startZ);
      camera.position.y = cameraY(eyeAt);

      /* pointer tilt fades as the dive takes over, so the flight stays true */
      const steering = 1 - Math.min(eyeAt * 3, 1);
      holder.rotation.x +=
        (pointer.y * 0.3 * steering - holder.rotation.x) * 0.04;
      holder.rotation.y +=
        (pointer.x * 0.4 * steering - holder.rotation.y) * 0.04;
      applyRest(eyeAt);
      holder.position.y = lift + Math.sin(elapsed * 0.8) * 0.05;

      camera.position.x +=
        (pointer.x * 0.12 * steering - camera.position.x) * (1 - Math.exp(-dt * 2.5));

      /* the dart fades in as the dive begins and leads the flight */
      showPlane(planeShown(pr));

      /* Fly-by: as the dart reaches the solid it breaks off its wander and
         rounds it like a pylon turn, swinging wide to one side and rising to
         the solid's waist, then settling back onto its path. Keyed to the
         dart's own depth, so it plays forwards on the dive and backwards on
         the way up. */
      const lead = camera.position.z - ahead();
      const pass = Math.sin(clamp((2.2 - lead) / 4.4, 0, 1) * Math.PI);
      /* how much of the weave the screen has room for */
      const room = clamp((half * ahead() * camera.aspect - 0.45) / 1.6, 0.2, 1);

      /* Its path: wide round the solid, a swing out to the left once it is
         past, then back to the centre and on into the page. The idle wander
         with its tiny corrections, like riding air currents, lies over all of
         it, and yields to the fly-by and the swing. */
      const swing = Math.sin(clamp((pr - 0.38) / 0.36, 0, 1) * Math.PI);
      const wander = (1 - pass * 0.85) * lerp(1, 0.3, ease(pr, 0.3, 0.45));
      const swayX =
        ((Math.sin(elapsed * 0.55) * 0.75 + pointer.x * 0.25) * wander +
          0.02 * Math.sin(elapsed * 2.9 + 1.7) +
          0.012 * Math.sin(elapsed * 4.3) +
          pass * 1.4 -
          swing * 1.05) *
        room;
      const swayY =
        camera.position.y -
        0.45 +
        (Math.sin(elapsed * 1.15 + 1) * 0.22 - pointer.y * 0.15) * (1 - pass * 0.6) +
        0.015 * Math.sin(elapsed * 3.4 + 0.6) +
        pass * 0.35 +
        swing * 0.12;

      /* a dart does not flap: it glides, wings buzzing in the airstream, and
         trims them flatter when it is moving fast */
      const behind = (pr - eyeAt) * 12;
      const diveSpeed = Math.abs(behind);
      flutterPhase += dt * (7 + Math.min(diveSpeed * 8, 10));
      const flutter = 0.015 + Math.min(diveSpeed * 0.05, 0.04);
      const dihedral = REST_DIHEDRAL - Math.min(diveSpeed * 0.04, 0.04);
      leftWing.rotation.z = -(dihedral + Math.sin(flutterPhase) * flutter);
      rightWing.rotation.z = dihedral + Math.sin(flutterPhase + 0.9) * flutter;

      /* the run-out: over the last stretch the dart stops wandering and
         lines up dead centre */
      const lineUp = ease(pr, 0.62, 0.88);
      /* it chases its path harder the faster the dive, so a hard scroll never
         leaves it trailing off-path */
      const chase =
        (0.055 + pass * 0.05 + swing * 0.03 + lineUp * 0.06 + Math.min(diveSpeed * 0.03, 0.05)) *
        60;
      const beforeX = airX;
      const beforeY = airY;
      airX += (lerp(swayX, 0, lineUp) - airX) * (1 - Math.exp(-dt * chase));
      airY +=
        (lerp(swayY, camera.position.y, lineUp) - airY) *
        (1 - Math.exp(-dt * (chase + 1.2)));
      plane.position.set(airX, airY, lead);

      /* its heading follows the path: it yaws and banks into the weave. The
         velocity is smoothed first, so the small corrections move it without
         rocking it. */
      const settle = Math.min(dt * 2, 1);
      airVx += ((airX - beforeX) / dt - airVx) * settle;
      airVy += ((airY - beforeY) / dt - airVy) * settle;
      const yaw = clamp(-airVx * 1.5, -0.65, 0.65) * (1 - lineUp);
      const bank = clamp(-airVx * 2, -0.7, 0.7) * (1 - lineUp);
      plane.rotation.y += (yaw - plane.rotation.y) * Math.min(dt * 3, 1);
      plane.rotation.z += (bank - plane.rotation.z) * Math.min(dt * 4, 1);
      /* scrolling deeper noses it over into the dive with the visitor, and it
         eases back level once the camera settles */
      divePitch += (clamp(behind * 0.55, -0.12, 0.5) - divePitch) * Math.min(dt * 3, 1);
      plane.rotation.x =
        -0.06 -
        divePitch +
        (clamp(airVy * 0.9, -0.25, 0.25) + Math.sin(elapsed * 1.15 + 1) * 0.03) *
          (1 - lineUp);

      updateFieldOpacity(eyeAt);
      clusters.forEach((cluster, i) => {
        cluster.rotation.z += dt * (i % 2 ? 0.05 : -0.05);
      });
      field.children.forEach((piece, i) => {
        piece.rotation.x += fieldSpin[i] * dt * 60;
        piece.rotation.y += fieldSpin[i] * 1.4 * dt * 60;
      });

      if (phase === "shrinking") {
        t = Math.min(t + dt, SHRINK_DUR);
        const p = t / SHRINK_DUR;
        const s = 1 - easeInCubic(p);
        current.scale.set(s, s, s);

        if (p === 1) {
          holder.remove(current);
          idx = (idx + 1) % geometries.length;
          current = solids[idx];
          current.rotation.set(0, 0, 0);
          current.scale.set(0, 0, 0);
          holder.add(current);
          solidChangeRef.current?.(idx);
          phase = "growing";
          t = 0;
        }
      } else if (phase === "growing") {
        t = Math.min(t + dt, GROW_DUR);
        const p = t / GROW_DUR;
        const s = easeOutBack(p);
        current.scale.set(s, s, s);
        if (p === 1) phase = "idle";
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    /* Settles everything exactly where the scroll position puts it, with no
       speed: for still frames, and for arriving part-way down. */
    const syncCamera = () => {
      const pr = reducedRef.current ? 0 : progress.get();
      eyeAt = pr;
      airVx = airVy = divePitch = 0;
      camera.position.set(0, cameraY(pr), cameraZ(pr, startZ));
      showPlane(planeShown(pr));
      airX = 0.4 * clamp((half * ahead() * camera.aspect - 0.45) / 1.6, 0.2, 1);
      airY = camera.position.y - 0.45;
      plane.position.set(airX, airY, camera.position.z - ahead());
      plane.rotation.set(-0.06, 0, 0);
      leftWing.rotation.z = -REST_DIHEDRAL;
      rightWing.rotation.z = REST_DIHEDRAL;
      applyRest(pr);
      holder.position.y = lift;
      updateFieldOpacity(pr);
    };
    const updatePlayback = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      lastTime = 0;
      if (pausedRef.current || reducedRef.current) {
        /* a still scene always holds a whole solid, never one mid-morph */
        current.scale.setScalar(1);
        phase = "idle";
        reveal = 1;
        if (!started) {
          started = true;
          nextMorph = elapsed + START_TO_START_MS / 1000;
        }
        if (reducedRef.current) syncCamera();
        else updateFieldOpacity(eyeAt);
        renderer.render(scene, camera);
      }
      canvas.dataset.motion =
        active && !pausedRef.current && !reducedRef.current
          ? "playing"
          : "paused";
      if (active && !pausedRef.current && !reducedRef.current)
        rafId = requestAnimationFrame(tick);
    };
    resumeRef.current = updatePlayback;
    let inView = false;
    const visibility = () => {
      active = inView && !document.hidden;
      updatePlayback();
    };
    /* The next section rises over the lower part of the stage, so the scene
       is on screen only while the part above that is clear of the header. */
    const sightline =
      canvas.closest("section")?.querySelector("[data-hero-sightline]") ??
      canvas;
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView !== active) {
        /* settle the scene on both edges: a fast jump down the page must not
           leave the camera stopped halfway through the dive */
        syncCamera();
        renderer.render(scene, camera);
      }
      visibility();
    }, { rootMargin: "-106px 0px 0px" });
    observer.observe(sightline);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    document.addEventListener("visibilitychange", visibility);
    const unsubscribe = progress.on("change", () => {
      if (active && (pausedRef.current || reducedRef.current)) {
        // Scroll is user-driven; a paused scene has no autonomous movement.
        syncCamera();
        renderer.render(scene, camera);
      }
    });
    resize();
    /* All the slow work is done here, in one go, while the page is still:
       one frame draws the pieces waiting out of sight (they have no opacity
       yet, so nothing shows), and reading a pixel back makes the graphics
       card finish everything it has been handed, the paper's environment
       included. Left to run in its own time, that work stalled whatever was
       moving on the page. */
    const waiting = [plane, ...clusters].filter((piece) => !piece.visible);
    waiting.forEach((piece) => (piece.visible = true));
    renderer.render(scene, camera);
    waiting.forEach((piece) => (piece.visible = false));
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    readyRef.current?.();
    return () => {
      themeWatcher.disconnect();
      resumeRef.current = () => {};
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      unsubscribe();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointermove", onPointerMove);
      const buffers = new Set<THREE.BufferGeometry>(geometries);
      const materials = new Set<THREE.Material>();
      const collect = (obj: THREE.Object3D) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) buffers.add(mesh.geometry);
        if (mesh.material)
          (Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material]
          ).forEach((mat) => materials.add(mat));
      };
      scene.traverse(collect);
      solids.forEach((solid) => solid.traverse(collect));
      buffers.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [progress]);
  return (
    <div className="hero-scene" data-ready={ready}>
      {!ready && <HeroFallback />}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ opacity: ready ? 1 : 0 }}
      />
    </div>
  );
}
