import { chromium } from "playwright-core";
import { createServer } from "vite";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
import Application from "./server/models/Application.js";
import { day } from "./client/src/api.js";
const db = await MongoMemoryServer.create();
let browser, web, api;
try {
  const uri = db.getUri("applyflow");
  await mongoose.connect(uri);
  const check = execFileSync(process.execPath, ["server/check-db.js"], {
    env: { ...process.env, MONGODB_URI: uri },
    encoding: "utf8",
  });
  assert.match(check, /Ping and applications read succeeded/);
  process.env.CLIENT_ORIGIN = "http://127.0.0.1:5217";
  api = (await import("./server/app.js")).default.listen(0, "127.0.0.1");
  await once(api, "listening");
  process.env.VITE_API_URL = "http://127.0.0.1:" + api.address().port + "/api";
  web = await createServer({
    root: "client",
    server: { host: "127.0.0.1", port: 5217, strictPort: true },
  });
  await web.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1020 },
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  const visible = (name) =>
    page.getByText(name, { exact: true }).first().waitFor();
  const shot = async (name) => {
    if (!process.env.UPDATE_SCREENSHOTS) return;
    await page.waitForTimeout(450);
    await page.screenshot({ path: "docs/" + name + ".png", fullPage: true });
  };
  await page.route("**/api/applications/stats*", async (route) => {
    await page.waitForTimeout(600);
    await route.abort();
  });
  await page.goto(process.env.CLIENT_ORIGIN);
  await page.getByLabel("Loading").waitFor();
  await visible("Retry");
  await page.unrouteAll();
  await click("Retry");
  await visible("No applications yet. Add your first one to get started.");
  const seed = (...args) =>
    execFileSync(process.execPath, ["server/seed.js", ...args], {
      env: { ...process.env, MONGODB_URI: uri },
    });
  seed();
  seed();
  assert.equal(await Application.countDocuments(), 8);
  await page.reload();
  await visible("Status distribution");
  await shot("dashboard");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await page.getByLabel("Menu", { exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByLabel("Menu", { exact: true }).waitFor();
  await page.getByLabel("Menu", { exact: true }).click();
  await click("My Applications");
  await page.setViewportSize({ width: 320, height: 640 });
  await visible("Frontend Developer");
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= 320 &&
        document.querySelector(".table-responsive").scrollWidth <=
          document.querySelector(".table-responsive").clientWidth,
    ),
  );
  await page.setViewportSize({ width: 1440, height: 920 });
  await visible("Frontend Developer");
  await shot("applications");
  await page.selectOption("[aria-label=sort]", "Company A–Z");
  assert.match(await page.locator("tbody tr").first().innerText(), /Bloomgrid/);
  await click("Clear filters");
  await page.getByRole("link", { name: /Follow-ups/ }).click();
  await visible("Overdue (1)");
  await visible("Today & upcoming (5)");
  await click("My Applications");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await click("Add application");
  await click("Save application");
  await visible("This field is required.");
  await page.fill("#companyName", "QA Labs");
  await page.fill("#role", "Tester");
  await page.fill("#followUpDate", day(-1));
  await click("Save application");
  await visible("Choose the application date or later.");
  await page.fill("#followUpDate", day());
  await click("Save application");
  await visible("Tester");
  await page.setViewportSize({ width: 1440, height: 920 });
  assert(await Application.exists({ companyName: "QA Labs" }));
  await page.fill("[aria-label=Search]", "test");
  await page.selectOption("[aria-label=status]", "Selected");
  await visible("No matching applications. Try clearing filters.");
  await page.selectOption("[aria-label=status]", "Applied");
  await page.selectOption("[aria-label=jobType]", "Internship");
  assert.equal(await page.locator("tbody tr").count(), 1);
  await click("Clear filters");
  await page.fill("[aria-label=Search]", "qa labs");
  await click("Tester");
  await page.getByText(/^Today ·/).waitFor();
  await click("My applications");
  assert.equal(await page.getByLabel("Search").inputValue(), "qa labs");
  await click("Tester");
  await click("Edit application");
  await page.fill("#followUpDate", "");
  await page.selectOption("#status", "Selected");
  await click("Save changes");
  await page.locator(".stage").filter({ hasText: "Selected" }).waitFor();
  assert(
    await Application.exists({
      companyName: "QA Labs",
      status: "Selected",
      followUpDate: null,
    }),
  );
  seed("--clear");
  assert.equal(await Application.countDocuments(), 1);
  await click("Delete");
  await page.locator(".modal .btn-danger").click();
  await visible("No applications yet. Add your first one to get started.");
  assert.equal(await Application.countDocuments(), 0);
  assert.deepEqual(errors, []);
  console.log("Browser workflow passed");
} finally {
  await browser?.close();
  await web?.close();
  api?.close();
  await mongoose.disconnect();
  await db.stop();
}
