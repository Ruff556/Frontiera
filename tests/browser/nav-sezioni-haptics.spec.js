"use strict";

const { devices, expect, test } = require("@playwright/test");

test.use(devices["Pixel 7"]);

const ARTICLE = "/analisi/ugv-fronte-a-distanza/";

async function openArticle(page, { vibrationAvailable = true } = {}) {
  await page.addInitScript(({ vibrationAvailable }) => {
    window.hapticCalls = [];
    const vibrate = navigator.vibrate?.bind(navigator);
    if (!vibrationAvailable) {
      Object.defineProperty(navigator, "vibrate", { value: undefined });
    } else if (vibrate) {
      navigator.vibrate = (duration) => {
        const active = navigator.userActivation.hasBeenActive;
        const accepted = vibrate(duration);
        window.hapticCalls.push({ duration, active, accepted });
        return accepted;
      };
    }
  }, { vibrationAvailable });

  const cdp = await page.context().newCDPSession(page);
  // Playwright's page.evaluate can itself activate the document. Read layout
  // and activation without granting a gesture, including between touch events.
  async function evaluate(expression) {
    const { result } = await cdp.send("Runtime.evaluate", {
      expression,
      userGesture: false,
      returnByValue: true,
    });
    return result.value;
  }

  await page.goto(ARTICLE);
  await evaluate(`scrollTo(0, scrollY +
    document.querySelector(".secroll-start-marker").getBoundingClientRect().top + 140)`);
  await expect.poll(() => evaluate(
    'document.querySelector(".secroll").classList.contains("is-visible")'
  )).toBe(true);

  function state() {
    return evaluate(`({
      active: navigator.userActivation.hasBeenActive,
      haptics: window.hapticCalls,
      hash: location.hash,
      menuOpen: document.querySelector(".secroll-capsule").getAttribute("aria-expanded"),
      dragging: document.querySelector(".secroll-capsule").classList.contains("is-dragging"),
      selected: [...document.querySelectorAll(".secroll-tick")].findIndex(
        (tick) => tick.classList.contains("is-center")
      ),
      title: document.querySelector(".secroll-popup.is-open .secroll-popup-text")?.textContent,
    })`);
  }

  const sections = await evaluate(`[...document.querySelectorAll(".secroll-menu-item")]
    .map((item) => ({ hash: item.hash, title: item.textContent }))`);

  async function startDrag() {
    const { x, y } = await evaluate(`(() => {
      const rect = document.querySelector(".secroll-capsule").getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()`);
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await send("touchStart", [{ x, y }]);
    return {
      move: (offset) => send("touchMove", [{ x, y: y - offset }]),
      end: () => send("touchEnd", []),
      cancel: () => send("touchCancel", []),
    };
  }

  expect(await state()).toMatchObject({ active: false, hash: "", haptics: [] });
  return { state, sections, startDrag };
}

const acceptedPulse = (duration) => ({ duration, active: true, accepted: true });

test("a fresh article confirms the first touch drag on release and ticks during the next drag", async ({ page }) => {
  const { state, sections, startDrag } = await openArticle(page);
  const { selected: start } = await state();
  expect(start).toBeGreaterThanOrEqual(0);
  expect(sections.length).toBeGreaterThan(start + 4);

  const first = await startDrag();
  await first.move(22);
  await first.move(44);
  await expect.poll(state).toMatchObject({
    active: false,
    dragging: true,
    haptics: [],
    hash: "",
    selected: start + 2,
    title: sections[start + 2].title,
  });
  await first.end();
  await expect.poll(state).toMatchObject({
    active: true,
    dragging: false,
    haptics: [acceptedPulse(16)],
    hash: sections[start + 2].hash,
    menuOpen: "false",
  });

  const second = await startDrag();
  await second.move(22);
  await second.move(44);
  const expectedPulses = [acceptedPulse(16), acceptedPulse(28), acceptedPulse(28)];
  await expect.poll(state).toMatchObject({
    dragging: true,
    haptics: expectedPulses,
    selected: start + 4,
    title: sections[start + 4].title,
  });
  await second.end();
  await expect.poll(state).toMatchObject({
    dragging: false,
    haptics: expectedPulses,
    hash: sections[start + 4].hash,
    menuOpen: "false",
  });
});

test("a first tap keeps the menu's opening pulse", async ({ page }) => {
  const { state, startDrag } = await openArticle(page);
  const tap = await startDrag();
  await tap.end();
  await expect.poll(state).toMatchObject({
    active: true,
    dragging: false,
    haptics: [acceptedPulse(16)],
    hash: "",
    menuOpen: "true",
  });
});

test("a cancelled first drag does not confirm or navigate", async ({ page }) => {
  const { state, startDrag } = await openArticle(page);
  const { selected } = await state();
  const drag = await startDrag();
  await drag.move(22);
  await expect.poll(state).toMatchObject({ dragging: true, selected: selected + 1 });
  await drag.cancel();
  await expect.poll(state).toMatchObject({
    dragging: false,
    haptics: [],
    hash: "",
    menuOpen: "false",
    selected,
  });
});

test("a first drag ending on its original tick gives no confirmation", async ({ page }) => {
  const { state, sections, startDrag } = await openArticle(page);
  const { selected } = await state();
  const drag = await startDrag();
  await drag.move(22);
  await expect.poll(state).toMatchObject({ dragging: true, selected: selected + 1 });
  await drag.move(0);
  await expect.poll(state).toMatchObject({ dragging: true, selected });
  await drag.end();
  await expect.poll(state).toMatchObject({
    dragging: false,
    haptics: [],
    hash: sections[selected].hash,
    menuOpen: "false",
  });
});

test("a first drag navigates even when the vibration API is unavailable", async ({ page }) => {
  const { state, sections, startDrag } = await openArticle(page, { vibrationAvailable: false });
  const { selected } = await state();
  const drag = await startDrag();
  await drag.move(22);
  await expect.poll(state).toMatchObject({ dragging: true, selected: selected + 1 });
  await drag.end();
  await expect.poll(state).toMatchObject({
    dragging: false,
    haptics: [],
    hash: sections[selected + 1].hash,
    menuOpen: "false",
  });
});
