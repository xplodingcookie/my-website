import * as THREE from "three";

export interface PaperDart {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  /** Fades the whole plane in or out. */
  show: (amount: number) => void;
}

/** Dihedral the wings rest at. */
export const REST_DIHEDRAL = 0.2;

/** A classic dart folded from pearlescent paper: a pinched keel below, and
    long narrow wings in layered fold panels. */
export function foldPaper(inkColor: THREE.Color): PaperDart {
  const planeMats: THREE.Material[] = [];
  const inkMats: THREE.Material[] = [];

  /* the site's gradient as paint: indigo → violet → sky */
  const GRAD = [
    new THREE.Color(0x6366f1), // indigo-500
    new THREE.Color(0xa855f7), // purple-500
    new THREE.Color(0x38bdf8), // sky-400
  ];
  const gradAt = (t: number) => {
    const x = THREE.MathUtils.clamp(t, 0, 1) * (GRAD.length - 1);
    const i = Math.min(Math.floor(x), GRAD.length - 2);
    return new THREE.Color().lerpColors(GRAD[i], GRAD[i + 1], x - i);
  };

  /* pearlescent origami paper: per-vertex gradient + clearcoat glints +
     thin-film iridescence, so the hue shifts as the dart banks */
  const paper = (
    tris: number[],
    colorAt: (x: number, y: number, z: number) => THREE.Color,
  ) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
    const cols: number[] = [];
    for (let i = 0; i < tris.length; i += 3) {
      const c = colorAt(tris[i], tris[i + 1], tris[i + 2]);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.4,
      metalness: 0,
      clearcoat: 0.8,
      clearcoatRoughness: 0.35,
      iridescence: 0.9,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [120, 480],
      envMapIntensity: 0.8,
      /* soft self-light floor so no facet ever drops out */
      emissive: 0xffffff,
      emissiveIntensity: 0.12,
      flatShading: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    planeMats.push(mat);
    const mesh = new THREE.Mesh(g, mat);
    const ink = new THREE.LineBasicMaterial({
      color: inkColor,
      transparent: true,
      opacity: 0,
    });
    inkMats.push(ink);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 15), ink));
    return mesh;
  };

  const plane = new THREE.Group();
  const pearlWhite = new THREE.Color(0xffffff);
  const lavender = new THREE.Color(0xc4b5fd);

  /* The body: the sheet folded in half along its centre line. The fold is the
     bottom edge of the keel, so the two sides meet there in one crease and
     stand a little apart at the top, where each turns out into its wing. */
  const ROOT = 0.016;
  plane.add(
    paper(
      [
        /* left side, from the nose along the bottom crease and up to the root */
        0, 0.02, -0.72, 0, -0.18, 0.42, -ROOT, 0.038, 0.48,
        /* right side, sharing the crease */
        0, 0.02, -0.72, ROOT, 0.038, 0.48, 0, -0.18, 0.42,
      ],
      /* pearl at the wing root shading to lavender at the keel's depth */
      (_x, y) =>
        pearlWhite
          .clone()
          .lerp(lavender, THREE.MathUtils.clamp((0.02 - y) / 0.22, 0, 1)),
    ),
  );

  /* wings: long and narrow like a real dart, each in two panels — the
     inner strip dips toward the body and the main panel rises past the
     fold line, so the layered folds catch the light separately */
  const makeWing = (dir: 1 | -1) => {
    const wing = new THREE.Group();
    wing.position.set(0, 0.02, 0);
    wing.add(
      paper(
        [
          /* inner fold strip along the body */
          0,
          0,
          -0.72,
          dir * 0.11,
          -0.012,
          0.46,
          /* the root, where the wing turns out from its side of the body */
          dir * ROOT,
          0.015,
          0.48,
          /* main wing panel, rising from the fold line to the tip */
          0,
          0,
          -0.72,
          dir * 0.44,
          0.055,
          0.4,
          dir * 0.11,
          -0.012,
          0.46,
        ],
        /* span gradient: near-white at the body, indigo → sky at the tip */
        (x) =>
          Math.abs(x) < 0.115
            ? pearlWhite.clone().lerp(gradAt(0.1), Math.abs(x) / 0.115)
            : gradAt(Math.abs(x) / 0.44),
      ),
    );
    /* the nose fold: the corner of the sheet brought over to the centre line,
       lying on the wing as a second, whiter layer with its own free edge */
    const along = (
      to: readonly [number, number, number],
      t: number,
    ): [number, number, number] => [to[0] * t, to[1] * t + 0.007, -0.72 + (to[2] + 0.72) * t];
    wing.add(
      paper(
        [
          0, 0.007, -0.72,
          ...along([dir * 0.44, 0.055, 0.4], 0.62),
          ...along([dir * 0.11, -0.012, 0.46], 0.44),
        ],
        (x) => pearlWhite.clone().lerp(lavender, 0.1 + 0.25 * (Math.abs(x) / 0.28)),
      ),
    );
    return wing;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  plane.add(leftWing, rightWing);

  leftWing.rotation.z = -REST_DIHEDRAL;
  rightWing.rotation.z = REST_DIHEDRAL;
  const show = (amount: number) => {
    plane.visible = amount > 0.001;
    for (const mat of planeMats) mat.opacity = amount;
    for (const mat of inkMats) mat.opacity = amount * 0.45;
  };
  return { group: plane, leftWing, rightWing, show };
}
