import { once } from "node:events";

import { expect, test } from "@playwright/test";

import { makeServer } from "../examples/browser/server.js";

test("two browser clients exchange frames and propagate controller tracking loss", async ({ browser }) => {
  const server = makeServer();
  const pages = [];
  const pageErrors = [];
  let context;

  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const origin = `http://127.0.0.1:${server.address().port}`;
    context = await browser.newContext();

    const first = await context.newPage();
    const second = await context.newPage();
    pages.push(first, second);
    for (const page of pages) {
      page.on("pageerror", (error) => pageErrors.push(error));
      await page.goto(origin);
      await expect(page.locator("#status")).toContainText("Live", { timeout: 10_000 });
    }

    await expect(first.locator("#peers")).toHaveText("1");
    await expect(second.locator("#peers")).toHaveText("1");
    await expect(first.locator("#remote-poses")).toContainText("right controller tracked");
    await expect(second.locator("#remote-poses")).toContainText("right controller tracked");

    const firstSent = Number(await first.locator("#sent").textContent());
    const secondSent = Number(await second.locator("#sent").textContent());
    await expect.poll(async () => Number(await first.locator("#sent").textContent())).toBeGreaterThan(firstSent);
    await expect.poll(async () => Number(await second.locator("#sent").textContent())).toBeGreaterThan(secondSent);

    await first.locator("#tracking").uncheck();
    await expect(second.locator("#remote-poses")).toContainText("right controller not tracked", { timeout: 5_000 });
    await expect(first.locator("#remote-poses")).toContainText("right controller tracked");

    expect(pageErrors).toEqual([]);
  } finally {
    try {
      if (context) await context.close();
      else await Promise.allSettled(pages.map((page) => page.close()));
    } finally {
      if (server.listening) {
        server.closeAllConnections?.();
        await new Promise((resolve, reject) => {
          server.close((error) => error ? reject(error) : resolve());
        });
      }
    }
  }
});
