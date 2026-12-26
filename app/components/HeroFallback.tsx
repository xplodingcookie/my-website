import styles from "./PolyHero.module.css";

/* The plate as a still drawing, for while WebGL loads or where it is missing:
   the first solid in the place the scene rests it, with four satellites. Each
   figure is its edges, then its vertices as zero-length round-capped strokes. */
const SOLID = {
  edges:
    "M454 156L212 349L182 51ZM352 244L454 156M352 244L212 349M352 244L182 51",
  vertices: "M454 156h0M212 349h0M182 51h0M352 244h0",
};
const SATELLITES = {
  edges:
    "M68 300L46 274L12 300L34 326ZM50 314L68 300M50 314L12 300M50 314L46 274M50 314L34 326M30 286L68 300M30 286L12 300M30 286L46 274M30 286L34 326" +
    "M34 96L50 112L77 112L61 96ZM43 68L59 84L86 84L70 68ZM34 96L43 68M50 112L59 84M77 112L86 84M61 96L70 68" +
    "M585 242L557 270L544 230ZM554 258L585 242M554 258L557 270M554 258L544 230" +
    "M561 80L541 48L509 80L529 112ZM556 90L561 80M556 90L541 48M556 90L509 80M556 90L529 112M514 70L561 80M514 70L541 48M514 70L509 80M514 70L529 112",
  vertices:
    "M68 300h0M12 300h0M46 274h0M34 326h0M50 314h0M30 286h0M34 96h0M50 112h0M43 68h0M59 84h0M61 96h0M77 112h0M70 68h0M86 84h0M585 242h0M557 270h0M544 230h0M554 258h0M561 80h0M509 80h0M541 48h0M529 112h0M556 90h0M514 70h0",
};

export default function HeroFallback() {
  return (
    <svg
      className={`hero-wire-fallback ${styles.fallback}`}
      viewBox="0 0 600 400"
      aria-hidden="true"
      fill="none"
      stroke="var(--ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g>
        <path d={SOLID.edges} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <path d={SOLID.vertices} strokeWidth="7" vectorEffect="non-scaling-stroke" />
      </g>
      <g opacity=".4">
        <path d={SATELLITES.edges} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={SATELLITES.vertices} strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  );
}
