# Portfolio refinement

The site is set like a printed maths paper: flat warm paper, black ink, one violet accent, figures with captions. The frog, the DIN display face, the section order, the morphing solids, the paper plane and the mathematical subject matter carry through from the original.

## Design refresh

First pass:

- Section kickers, corner labels and the header's reading-progress line are gone; a section is its title and its content. The header is transparent until the page scrolls.
- The hero has a caption naming the current solid and checking Euler's formula for it (8 − 12 + 6 = 2). The pinned track overlaps About by 55svh (`margin-bottom: calc(-1 * var(--overlap))`), so About rises over the end of the flight while a mask clears the scene ahead of it, rather than the whole canvas fading out.
- Experience and education are written as short prose with a few points.
- The Simplex preview holds a labelled plot, the linear programme, and a readout. It walks to the optimum once when first seen, and stops as soon as someone uses it.
- Mathematics is typeset in STIX Two Text through the `.math` class, with real subscripts. The monospace face is IBM Plex Mono.
- In the playground, constraint boundaries are solid hairlines, a dashed line marks points of equal objective value, and the constraint editor is a compact grid where each row reads as an inequality. While edits are pending, the Apply bar sticks to the bottom of the screen.
- Copying the email address launches a paper plane; the footer has a frog that can be poked. Both stay still under reduced motion.
- Styles are split by area: `app/styles/chrome.css` (header, contact, footer), `home.css` (sections, About, Experience, Education), `projects.css` and `graph.css`. `app/globals.css` keeps the tokens, base rules and shared pieces (`.math`, `.fig-caption`, `.button-primary`).

Second pass:

- **Tokens.** `:root` in `app/globals.css` holds one flat ground (`--bg`), three inks, two rule weights (`--hairline`, `--rule`) and one accent (`--accent`, `--accent-deep`). There are no page gradients, shadows or cards. The pearlescent paper plane in `HeroScene.tsx` is the one place with other colours.
- **Type.** DIN sets headings, navigation, buttons and labels; STIX Two Text sets prose, captions and mathematics; IBM Plex Mono sets dates and data. Inter is gone.
- **Sections.** Each opens with a strong rule and its title just beneath. Content sits on a 12-column grid, and starts on one of the lines `--col-label`, `--col-role` or `--col-text` (`home.css`), which fold together on narrower screens. Experience and Education are ruled lists. Projects split the column in two. Contact is left-aligned like the rest.
- **Figures.** The home page numbers them in order: Fig. 1 the avatar inside a feasible region, Fig. 2 the Simplex preview, Fig. 3 the taxi models' R². The playground's plot is its own Fig. 1. All four captions use `.fig-caption`.
- **Hero.** The name is set large on the page column, with the tagline and links beside it and the solid and its caption above. The wireframes are drawn with three's `LineSegments2`, so their lines can be thicker than a pixel.
- **Contact.** The email address, set across the full column, is itself the copy control.
- **Playground.** The plot is a figure between rules; the constraint checks, examples and editor are ruled tables without boxes.
- **Header.** All of its rules are in `chrome.css`. The bar turns opaque as soon as the page leaves the top, without a fade.
- **Shared measures.** `--title-size`, `--title-top` and `--underline-offset` keep section titles and link underlines the same on both pages.

Third pass, removing template habits:

- Sections open with a hairline and the title. The numbered mono kickers ("01 / …") are gone, and so are the uppercase eyebrow lines above each project, which only restated the title.
- Titles no longer end in a violet full stop. The brand and the hero name keep theirs.
- No drop shadows: the portrait, Simplex and chart sheets are flat paper with a hairline, and the mobile menu ends in a hairline.
- No gradient panels: the Simplex figure, the playground's plot panel and the timeline rail are flat colours. The page ground keeps its lavender-to-sky run, and the body text stays in Inter.
- The "Current" pill, its halo and the "Interactive" dot label are gone; "2025 – now" and the title already say both.
- The hero's corner labels are sentence case in the interface face, like the line at the foot of the stage.
- The grain overlay is removed.

## What changed

- The original full-viewport 3D hero is restored: five morphing solids, pointer response, the surrounding geometric field, and the pearlescent paper-plane flight on scroll. The pinned scene reserves layout space for the introduction and CTAs. Faded content becomes inert; a focused link keeps its introduction visible until focus leaves.
- Experience leads with the integrations, applications and products used by thousands of hospital staff, followed by the independently developed and deployed webPAS add-in. These claims come from the original portfolio copy.
- The taxi project shows R² values from the existing report (0.822124 for linear regression; 0.839894 for the neural network), with cleaning counts and concrete modelling decisions. The chart uses a zero-to-one scale and links to the source PDF. It does not claim measured gains in driver income. Inconsistent feature counts and difficult-to-compare MSE values in the report are not promoted.
- The source-code entry keeps its original playful parts — banner image, “ALWAYS A WORK IN PROGRESS :)” caption, “unfinished dreams :P” copy — with the banner redrawn as `public/website_banner.svg` in the site's own language (graph paper, constraint lines, an editor window, wireframe solids), in ink and violet, replacing the off-palette PNG.
- Under the walkthrough commentary, an equation aligned on its equals signs evaluates the objective at the current vertex (z = 3x₁ + 2x₂ = 3(4) + 2(2) = 16). A note beneath lists the boundaries holding with equality there, with an honest fallback for artificial Phase I bases that sit off every boundary. It sits outside the aria-live region so screen readers are not spammed per step.
- The Simplex preview and playground share the same problem and SVG graph. The preview walks (0, 0) → (4, 0) → (4, 2), with objective values 0 → 12 → 16; the playground opens on the original twenty-five-constraint polygon and keeps the preview problem in its examples. Other examples introduce Phase I, more boundaries, infeasibility, and unboundedness.
- Play, Pause, Next, Previous, Reset, Solve, and Random problem operate on explicit vertex states, with a 1–10 Speed slider (5s down to 0.5s per vertex, default 7 = 2s) in the control row like the original playground. The next-vertex marker appears only once playback is engaged (playing, or past the first vertex) and hides again on Reset. The Current point and Objective z readouts roll through the intermediate values on the same travel plan as the plot marker (`travel.ts` shared by `FeasibleGraph` and `RollingNumber`); the rolled values are aria-hidden with a static screen-reader copy, so the live region announces only settled states. The original session-once intro preloader (icosahedron line-draw, reduced-motion skipped) is restored in the layout, on the page's own ground colour. Playback waits at each vertex for reading. Between vertices the marker walks the pivot's real route — every traversed edge in sequence at a brisk constant pace (~400 viewBox px/s, clamped 0.18–2.2s) — with the trail drawing on in sync via path-length keyframes; single steps ease into their vertex, multi-step jumps (Solve) cruise linearly through every intermediate vertex, and the next-vertex marker fades in only on arrival. Backward moves, problem changes, and reduced motion reposition instantly. Feasibility checks and objective gains remain visible as text.
- The original playground's spectacle is restored on the new architecture: a "Random problem" button generates a skewed integer polygon pushed off the origin (so Phase I genuinely runs), verified before use for feasibility, boundedness, and a walk of at least four steps (`random.ts`, with a verified constant fallback). Every constraint boundary is drawn as a solid hairline clipped to the viewing window, so the arrangement of half-planes is visible, not just the hull. The example gallery is open by default.
- The objective coefficients are editable directly in the walkthrough heading ("Maximise [3]x₁ + [2]x₂"), like the original page: a valid value applies immediately (resetting playback, syncing the Experiment editor, relabelling the problem "Your problem"); a partial or invalid value shows the validation message inline and leaves the last valid problem solvable. A visually hidden h2 keeps the section's accessible name; without JavaScript a static formula renders instead.
- The header's active-section marker clamps to the last link at the bottom of the page, so short final sections (Contact) highlight correctly.
- The editor keeps raw string drafts. Whole-number-string validation rejects partial input, empty fields, nonfinite numbers, and magnitudes outside the documented floating-point range. Nothing is silently repaired. Editing pauses playback; changes must be valid and explicitly applied before solving.

## Implementation and accessibility

The hero retains its original solids, paper-plane materials, and flight path. The five morphing solids are cached rather than reallocated each cycle. Rendering stops offscreen, on hidden tabs, when paused, and for reduced motion; it renders a static frame for reduced motion. GPU resources, observers, listeners, and frame callbacks are cleaned up. A wireframe fallback remains available while the scene loads or WebGL is unavailable. At rest the solid fills the clear space above the introduction with satellites to either side; satellites without room (narrow screens) stay hidden until the flight begins.

Problem definitions/validation, the two-phase solver, geometry, playback timing, and graph rendering are separate modules. Feasible-region clipping and solving are memoised by the applied problem. Playback changes state only at vertices; there is no frame-by-frame React render or hull recalculation. The SVG graph replaces the former canvas and provides a server-rendered diagram. The graph uses fixed coordinates so the browser scales every shape together. Axis labels live outside the scaling SVG layer so they stay readable before and after hydration.

Section content does not depend on entrance animation. Section titles and the hero introduction do animate in, but only when scripting is running and motion is allowed, and the hero's hold expires on its own if hydration fails. Mobile navigation unmounts immediately on dismissal, closes on Escape, and restores toggle focus. Section links focus their destination with mouse, touch, and reduced motion. Without JavaScript, navigation links and content remain available; inactive editing/playback controls are hidden and the example's complete path is provided in text.

## Verification

```sh
npm run lint
npm test
npm run build
```

`tests/solver.test.mjs` covers bounded, Phase-I, infeasible, unbounded, degenerate, redundant, and iteration-limit cases. `tests/problem.test.mjs` covers retained invalid input, valid numeric syntax, feasible-region clipping, and phase metadata.

Run the production site separately from the dev server, since both write `.next`:

```sh
npm run start -- --port 3001
# Install Chromium once; both scripts use the declared playwright-core package.
npx playwright-core install chromium
node tests/browser/refinement.mjs
node tests/browser/hero.mjs
```

Both scripts default to port 3001. If using an existing Chromium installation,
set `CHROMIUM_PATH=/absolute/path/to/chromium` instead of installing a browser.
`PLAYWRIGHT_MODULE` remains an optional override for a custom Playwright installation.

The browser script defaults to `http://127.0.0.1:3001` and writes screenshots to `/tmp/portfolio-final`. Override these with `REVIEW_URL` and `REVIEW_OUTPUT`. It tests 1280×600, 1280×720, 1440×900, 1920×1080, 320×568, 390×844, and 430×932; mouse/touch/keyboard controls; slow pause/reset; invalid inputs; example outcomes; anchor refreshes; reduced motion; offscreen shutdown; and no-JavaScript content.

The earlier SVG-hero JavaScript measurements no longer apply: the original WebGL experience has been restored. `tests/browser/hero.mjs` additionally covers live rendering, all seven viewports with and without reduced motion, pause/resume, inert faded links, focused-link visibility, offscreen shutdown, and refresh during flight.

Browser checks use Chromium and emulated mobile touch. They do not substitute for testing on physical iOS/Android devices or with a screen reader.

## Release review fixes

- Next.js and its lint configuration use patched 15.5.25, and React/React DOM
  stay on patched 19.2.8. Compatible transitive security updates are locked.
  Next.js 15 still pins PostCSS 8.4.31; a scoped override shares the project's
  patched PostCSS 8.5.23+ until the framework removes that vulnerable pin.
- Pending Experiment drafts make the heading coefficients read-only until the
  changes are applied. A nearby explanation keeps the state clear; valid heading
  edits still apply immediately when no draft is pending.
- At viewport heights below 560px the hero scrolls in normal document flow, with
  no scroll fade or camera dive. The links and motion control remain reachable.
  Rotation updates this layout without requiring a page reload.
- Geometry normalises nonzero constraint rows before intersection and clipping;
  equivalent positive scalings preserve the plot. Zero rows are explicitly
  redundant or infeasible.
- Regression checks cover pending valid/invalid drafts, the resulting optimum,
  small and mixed row scalings, zero rows, and 844×390 / 667×375 landscape
  interactions with and without reduced motion.
