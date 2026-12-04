"use strict";

const { devices, expect, test } = require("@playwright/test");

test.use(devices["Pixel 7"]);

async function openArticle(page) {
  await page.goto("/analisi/ugv-fronte-a-distanza/");
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo({ top: 1350, behavior: "instant" });
  });
  const client = await page.context().newCDPSession(page);
  return async function swipe(x, y, distance) {
    const send = (type, touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [{ x, y }]);
    for (let step = 1; step <= 12; step++) {
      await send("touchMove", [{ x, y: y - distance * step / 12 }]);
    }
    await send("touchEnd", []);
  };
}

const readY = (page) => page.evaluate(() => window.scrollY);
const waitForDrawer = (drawer) => expect(drawer).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
const articleTop = (page) => page.locator(".articlebody").evaluate((el) => el.getBoundingClientRect().top);

test("mobile drawer holds the article in place and restores scrolling on close", async ({ page }) => {
  const swipe = await openArticle(page);
  const burger = page.locator("#burger");
  const drawer = page.locator("#mobilemenu");
  const y = await readY(page);
  const top = await articleTop(page);
  expect(y).toBe(1350);

  await burger.tap();
  await expect(drawer).toHaveAttribute("aria-hidden", "false");
  await waitForDrawer(drawer);
  await swipe(24, 670, 330);  // scrim
  await swipe(220, 670, 330); // drawer with no overflow
  expect(await articleTop(page)).toBe(top);
  await burger.tap();
  expect(await readY(page)).toBe(y);
  expect(await articleTop(page)).toBe(top);

  await burger.tap();
  await drawer.locator("a").first().focus();
  await page.keyboard.press("Escape");
  await expect(burger).toBeFocused();
  expect(await readY(page)).toBe(y);

  await burger.tap();
  await page.locator("#scrim").tap({ position: { x: 24, y: 500 } });
  await expect(drawer).toHaveAttribute("aria-hidden", "true");
  expect(await readY(page)).toBe(y);

  await swipe(24, 670, 330);
  await expect.poll(() => readY(page)).toBeGreaterThan(y);
});

test("short mobile drawer scrolls independently and a desktop resize releases the page", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 270 });
  const swipe = await openArticle(page);
  const drawer = page.locator("#mobilemenu");
  const top = await articleTop(page);
  const y = await readY(page);

  await page.locator("#burger").tap();
  await waitForDrawer(drawer);
  expect(await drawer.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0);
  const drawerY = () => drawer.evaluate((el) => el.scrollTop);
  expect(await drawerY()).toBe(0);
  await swipe(240, 245, 135);
  await expect.poll(drawerY).toBeGreaterThan(0);
  await swipe(240, 245, 135);
  expect(await articleTop(page)).toBe(top);

  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(drawer).toHaveAttribute("aria-hidden", "true");
  expect(await readY(page)).toBe(y);
  await page.mouse.move(400, 500);
  await page.mouse.wheel(0, 420);
  await expect.poll(() => readY(page)).toBeGreaterThan(y);
});
