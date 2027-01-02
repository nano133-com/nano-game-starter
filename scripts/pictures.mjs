// Makes the two listing pictures from your game as it runs now: public/art/wide.jpg (1600 x 900) and public/art/tall.jpg
// (900 x 1600). Nanoterra shows them for your game.
//
//   npm run dev        (in one terminal: the game on http://localhost:8787)
//   npm run pictures   (in another)
//
// It uses the Chrome or Edge that is already on your computer. When your game changes and the picture misses it (the
// character is hidden or small, or the new thing is not in view), change POSE below, run it again and look at both files.

import { pathToFileURL } from "node:url";

/** How to stand for the picture, after Play: drag the mouse (in pixels) to move the camera, then hold a key to walk. */
export const POSE = {
  drag: { x: 0, y: -40 }, // up: the camera looks less down, so more sky and sea show
  hold: "s", // walk toward the camera, so the character faces it ("" for no walk)
  holdMs: 300,
  settleMs: 1500,
  seed: 1, // the gems' places come from this number: change it when a gem stands in front of the character
};

/**
 * `at` and `atY` say where the middle of the screen (the character) lands in the picture, from its left and top edge. The
 * wide picture keeps the character right of the middle: on a big screen Nanoterra's card covers the left side of it. A
 * larger `viewport` makes the character larger in the picture.
 */
export const SHOTS = [
  { file: "public/art/wide.jpg", width: 1280, height: 720, viewport: { width: 1760, height: 900 }, at: 0.68, atY: 0.5 },
  { file: "public/art/tall.jpg", width: 720, height: 1280, viewport: { width: 1000, height: 1800 }, at: 0.5, atY: 0.56 },
];

/** Takes every shot with `browser` (a Playwright browser) of the game at `url`. Both pictures are 1.25 times their CSS size. */
export async function takePictures(browser, url, { shots = SHOTS, pose = POSE } = {}) {
  for (const shot of shots) {
    // bypassCSP: the game's Content Security Policy would refuse the style below that hides the buttons.
    const page = await browser.newPage({ viewport: shot.viewport, deviceScaleFactor: 1.25, bypassCSP: true });
    // The same number gives the same gems on every run.
    await page.addInitScript((seed) => {
      let n = seed;
      Math.random = () => ((n = (n * 48271) % 2147483647) - 1) / 2147483646;
    }, pose.seed);
    await page.goto(url);
    const play = page.locator("#play");
    if (await play.count()) await play.click();
    await page.waitForTimeout(800);
    const mid = { x: shot.viewport.width / 2, y: shot.viewport.height / 2 };
    await page.mouse.move(mid.x, mid.y);
    await page.mouse.down();
    await page.mouse.move(mid.x + pose.drag.x, mid.y + pose.drag.y, { steps: 8 });
    await page.mouse.up();
    if (pose.hold) {
      await page.keyboard.down(pose.hold);
      await page.waitForTimeout(pose.holdMs);
      await page.keyboard.up(pose.hold);
    }
    await page.waitForTimeout(pose.settleMs);
    // Only the game itself: no buttons, score or cards.
    await page.addStyleTag({ content: "body * { visibility: hidden !important } canvas { visibility: visible !important }" });
    await page.waitForTimeout(200);
    const clip = { x: Math.max(0, Math.round(mid.x - shot.at * shot.width)), y: Math.max(0, Math.round(mid.y - shot.atY * shot.height)), width: shot.width, height: shot.height };
    await page.screenshot({ path: shot.file, type: "jpeg", quality: 88, clip });
    await page.close();
    console.log(`Wrote ${shot.file}`);
  }
}

// Run from the command line (`npm run pictures`, or `npm run pictures -- https://your-game` for another address).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.argv[2] ?? "http://localhost:8787";
  await fetch(url).catch(() => {
    console.error(`No game answers at ${url}. Run "npm run dev" first, and keep it running.`);
    process.exit(1);
  });
  const { chromium } = await import("playwright-core");
  const browser = await chromium
    .launch({ channel: "chrome", chromiumSandbox: true })
    .catch(() => chromium.launch({ channel: "msedge", chromiumSandbox: true }))
    .catch(() => {
      console.error("No Chrome or Edge on this computer. Install Google Chrome, then run this again.");
      process.exit(1);
    });
  try {
    await takePictures(browser, url);
  } finally {
    await browser.close();
  }
}
