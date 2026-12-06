import { test, expect } from "@playwright/test";

const story = (id: string) =>
  `/iframe.html?id=navigation-tabs--${id}&viewMode=story`;

test("화면 아래에 마운트된 탭 목록이 페이지를 스크롤하지 않는다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.addInitScript(() => {
    const apply = () => {
      const style = document.createElement("style");
      style.textContent = "#storybook-root { margin-top: 3000px; }";
      document.documentElement.appendChild(style);
    };
    if (document.documentElement) apply();
    else
      new MutationObserver(
        (_, o) => document.documentElement && (apply(), o.disconnect()),
      ).observe(document, { childList: true });
  });
  await page.goto(story("default"));
  await expect(
    page.locator('#storybook-root [role="tab"]').first(),
  ).toBeAttached();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("넘치는 탭 목록에서 새로 활성화된 탭이 목록 안으로 들어온다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto(story("many-tabs"));
  await expect(
    page.locator('#storybook-root [role="tab"]').first(),
  ).toBeVisible();
  const result = await page.evaluate(async () => {
    const list = document.querySelector<HTMLElement>(
      '#storybook-root [role="tablist"]',
    )!;
    list.scrollLeft = 0;
    const tabs = list.querySelectorAll<HTMLElement>('[role="tab"]');
    tabs[tabs.length - 1].click();
    await new Promise((r) => setTimeout(r, 300));
    const l = list.getBoundingClientRect();
    const a = list
      .querySelector('[aria-selected="true"]')!
      .getBoundingClientRect();
    return {
      inside: a.left >= l.left - 0.5 && a.right <= l.right + 0.5,
      pageY: window.scrollY,
    };
  });
  expect(result.inside).toBe(true);
  expect(result.pageY).toBe(0);
});
