import { test, expect, type Page } from "@playwright/test";

/** 선택 표시는 고른 세그먼트 칸과 정확히 겹쳐야 한다 — 트랙 패딩과 gap 을 빼먹으면 칸마다 어긋난다. */
async function offsets(page: Page) {
  return page.evaluate(() => {
    const track = document.querySelector(
      '#storybook-root [role="radiogroup"]',
    )!;
    const indicator = track
      .querySelector(':scope > span[aria-hidden="true"]')!
      .getBoundingClientRect();
    const active = track
      .querySelector('[aria-checked="true"]')!
      .getBoundingClientRect();
    return {
      left: indicator.left - active.left,
      right: indicator.right - active.right,
    };
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`선택 표시가 고른 칸과 겹친다 — ${dir}`, async ({ page }) => {
    await page.addInitScript((d) => {
      const apply = () => document.documentElement?.setAttribute("dir", d);
      if (document.documentElement) apply();
      else
        new MutationObserver(
          (_, o) => (apply(), document.documentElement && o.disconnect()),
        ).observe(document, { childList: true });
    }, dir);
    await page.goto(
      "/iframe.html?id=components-segmentedcontrol--default&viewMode=story",
    );
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ reducedMotion: "reduce" });

    const radios = page.locator('#storybook-root [role="radio"]');
    await expect(radios.first()).toBeVisible();
    const count = await radios.count();
    expect(count).toBeGreaterThan(1);
    for (let i = 0; i < count; i++) {
      await radios.nth(i).click();
      await page.waitForTimeout(400);
      const { left, right } = await offsets(page);
      expect(Math.abs(left)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(right)).toBeLessThanOrEqual(0.5);
    }
  });
}
