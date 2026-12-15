import { chromium, expect } from "@playwright/test";
const url = new URL("/login", process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    const errors = [];
    page.on("pageerror", (err) => {
      console.log(err.message);
      errors.push(err.message);
    });
    page.on("response", (res) => {
      if (res.url().includes("/_next/static/") && res.status() >= 400)
        errors.push(res.url());
    });
    await page.goto(url.href);
    for (const [lang, title, toggle] of [
      ["zh-CN", "登录", "Switch to English"],
      ["en", "Sign in", "切换到简体中文"],
      ["zh-CN", "登录", null],
    ]) {
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("h1")).toHaveText(title);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (toggle) {
        await page.waitForLoadState("networkidle");
        await Promise.all([
          page.waitForEvent("domcontentloaded", { timeout: 12000 }),
          page.getByRole("button", { name: toggle }).click(),
        ]);
      }
    }
    await page.reload();
    await expect(page.locator("h1")).toHaveText("登录");
    expect(errors).toEqual([]);
    console.log(width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
