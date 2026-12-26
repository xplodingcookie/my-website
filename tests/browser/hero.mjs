import assert from "node:assert/strict";
import fs from "node:fs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? `${process.env.PLAYWRIGHT_MODULE}/index.mjs`
    : "playwright-core"
);
const base = process.env.REVIEW_URL || "http://127.0.0.1:3001";
const out = process.env.REVIEW_OUTPUT || "/tmp/hero-restored";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : {}),
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const canvas = page.locator(".hero-scene canvas");
async function scroll(y) {
  await page.evaluate((y) => {
    window.__lenis?.stop();
    window.scrollTo({ top: y, behavior: "instant" });
  }, y);
  await page.waitForTimeout(200);
}
try {
  for (const motion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion: motion });
    for (const [width, height] of [
      [1280, 600],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [320, 568],
      [390, 844],
      [430, 932],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(base);
      await page.locator(".hero-scene[data-ready=true]").waitFor();
      await page.waitForTimeout(350);
      const rect = await page.locator(".button-primary").boundingBox();
      assert(
        rect.y >= 68 && rect.y + rect.height <= height,
        `${motion} CTA ${width}x${height}`,
      );
      // The introduction is centred under the solid: the name, the tagline and
      // the two actions, all inside the page column and clear of each other.
      const box = (selector) => page.locator(selector).boundingBox();
      const name = await box("[data-hero-name]");
      const greeting = await box("h1 > span");
      const tagline = await box("[data-hero-copy] p");
      const secondary = await box("[data-hero-copy] a:not(.button-primary)");
      const column = await box("[data-hero-copy]");
      const at = `${motion} ${width}x${height}`;
      const apart = (a, b) =>
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y;
      for (const line of [tagline])
        assert(
          Math.abs(line.x + line.width / 2 - (column.x + column.width / 2)) <= 2,
          `centred ${at}`,
        );
      assert(name.x >= column.x && name.x + name.width <= column.x + column.width + 1, `name fits ${at}`);
      assert(apart(name, tagline) && apart(name, rect), `name clear ${at}`);
      assert(
        secondary.x + secondary.width <= column.x + column.width + 1,
        `actions fit the column ${at}`,
      );
      // The corner labels sit between the header and the drawing.
      const corners = await box("[data-hero-corners] span:first-child");
      assert(corners.y >= 68, `corner label under header ${at}`);
      assert(corners.y + corners.height <= greeting.y, `corner label clear ${at}`);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      assert.equal(
        await canvas.getAttribute("data-motion"),
        motion === "reduce" ? "paused" : "playing",
      );
      await page.screenshot({
        path: `${out}/${motion}-${width}-${height}.png`,
      });
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base);
  await page.locator(".hero-scene[data-ready=true]").waitFor();
  await page.getByRole("button", { name: "Pause hero motion" }).click();
  assert.equal(await canvas.getAttribute("data-motion"), "paused");
  // Let the entrance finish: it is page content over the canvas, and part of
  // its screenshot.
  await page.waitForTimeout(900);
  const paused = await canvas.screenshot();
  await page.waitForTimeout(900);
  assert.deepEqual(
    await canvas.screenshot(),
    paused,
    "Paused frames do not change",
  );
  // Scroll alone places a paused scene: the dive scrubs away and back to rest
  // exactly as it was.
  await scroll(700);
  await scroll(0);
  const rest = await canvas.screenshot();
  await scroll(700);
  const inFlight = await canvas.screenshot();
  await page.waitForTimeout(500);
  assert.deepEqual(await canvas.screenshot(), inFlight, "Paused in mid-flight");
  await scroll(0);
  assert.deepEqual(await canvas.screenshot(), rest, "Scrubs back to rest");
  await page.getByRole("button", { name: "Play hero motion" }).click();
  const before = await canvas.screenshot();
  await page.waitForTimeout(1200);
  assert.notDeepEqual(
    await canvas.screenshot(),
    before,
    "Morphing/rotation resumes",
  );
  await scroll(700);
  assert(
    await page
      .locator(".button-primary")
      .evaluate((e) => !!e.closest("[inert]")),
  );
  await page.getByRole("button", { name: "Pause hero motion" }).focus();
  await page.keyboard.press("Shift+Tab");
  assert.notEqual(
    await page.locator(":focus").innerText(),
    "See my work",
  );
  await scroll(0);
  await page.locator(".button-primary").focus();
  await scroll(700);
  assert.equal(
    await page
      .locator("[data-hero-copy]")
      .evaluate((e) => getComputedStyle(e).opacity),
    "1",
  );
  assert.equal(
    await page.locator("[data-hero-copy]").getAttribute("inert"),
    null,
  );
  await page.getByRole("button", { name: "Pause hero motion" }).focus();
  assert.equal(
    await page.locator("[data-hero-copy]").getAttribute("inert"),
    "",
  );
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/flight-restored.png` });
  // The dive fades into the page: About is already rising over the stage as
  // it lets go, the scene is still alive, and no hero control is left.
  const trackEnd = await page.evaluate(() => {
    const track = document.querySelector("#top");
    return (
      track.getBoundingClientRect().top +
      scrollY +
      track.offsetHeight -
      innerHeight
    );
  });
  const motionToggle = page.getByRole("button", { name: "Pause hero motion" });
  await scroll(trackEnd);
  const aboutTop = await page
    .locator("#about")
    .evaluate((e) => e.getBoundingClientRect().top);
  assert(aboutTop > 80 && aboutTop <= 901, `About at ${aboutTop}`);
  assert.equal(await canvas.getAttribute("data-motion"), "playing");
  assert.equal(await motionToggle.count(), 0, "No stranded motion control");
  await page.screenshot({ path: `${out}/handoff.png` });
  // About has risen over the still-pinned stage here: its links receive
  // presses, not the stage underneath.
  assert(
    await page.locator("#about h2").evaluate((e) => {
      const r = e.getBoundingClientRect();
      return !!document
        .elementFromPoint(r.left + 5, r.top + r.height / 2)
        ?.closest("#about");
    }),
  );
  await scroll(700);
  assert.equal(await motionToggle.count(), 1, "Control returns on the way up");
  await scroll(3500);
  assert.equal(await canvas.getAttribute("data-motion"), "paused");
  await scroll(700);
  assert.equal(await canvas.getAttribute("data-motion"), "playing");
  await page.reload();
  await page.locator(".hero-scene[data-ready=true]").waitFor();
  await page.waitForTimeout(500);
  assert.equal(
    await page.locator("[data-hero-copy]").getAttribute("inert"),
    "",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await scroll(0);
  await page.waitForTimeout(300);
  assert.equal(await canvas.getAttribute("data-motion"), "paused");
  assert.equal(
    await page.locator("[data-hero-copy]").getAttribute("inert"),
    null,
  );
  // A landscape viewport scrolls normally: actions stay visible and usable
  // when brought above the fold, including after rotating from portrait.
  const landscape = await browser.newPage({ isMobile: true, hasTouch: true });
  landscape.on("pageerror", e => errors.push(e.message));
  for (const motion of ["reduce", "no-preference"]) {
    await landscape.emulateMedia({ reducedMotion: motion });
    for (const [width, height] of [[844, 390], [667, 375]]) {
      await landscape.setViewportSize({ width: 390, height: 844 });
      await landscape.goto(base);
      await landscape.locator(".hero-scene[data-ready=true]").waitFor();
      await landscape.setViewportSize({ width, height });
      await landscape.waitForFunction(() => {
        const copy = document.querySelector("[data-hero-copy]");
        return !copy.inert && getComputedStyle(copy).opacity === "1";
      });
      for (const name of ["Take flight", "See my work"]) {
        const link = landscape.getByRole("link", { name, exact: false });
        await link.scrollIntoViewIfNeeded();
        const rect = await link.boundingBox();
        assert(rect.y >= 80 && rect.y + rect.height <= height);
        assert.equal(await link.evaluate(e => !!e.closest("[inert]")), false);
      }
      if (motion === "no-preference") {
        await landscape.getByRole("button", { name: "Pause hero motion" }).tap();
        assert.equal(await landscape.locator(".hero-scene canvas").getAttribute("data-motion"), "paused");
      }
      await landscape.screenshot({ path: `${out}/landscape-${motion}-${width}.png` });
      await landscape.getByRole("link", { name: "See my work" }).tap();
      assert.equal(await landscape.evaluate(() => document.activeElement.id), "experience");
    }
  }
  await landscape.close();
  assert.deepEqual(errors, []);
  console.log(
    "Hero: 14 viewport/motion combinations plus four landscape/rotation cases; live WebGL; paused dive and its return; pause/resume; accessible actions; offscreen shutdown; mid-flight refresh; reactive reduced motion passed.",
  );
} finally {
  await browser.close();
}
