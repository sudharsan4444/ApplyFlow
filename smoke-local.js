import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const dir = await mkdtemp(join(tmpdir(), "applyflow-"));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  for (const first of [true, false]) {
    const child = spawn(process.execPath, ["local.js"], {
      env: { ...process.env, APPLYFLOW_DATA_DIR: dir },
      stdio: ["ignore", "pipe", "inherit"],
    });
    const exited = once(child, "exit");
    try {
      for await (const chunk of child.stdout) {
        if (chunk.toString().includes("5218")) break;
      }
      assert.equal(child.exitCode, null);
      const page = await browser.newPage();
      const response = page.waitForResponse(
        (r) => r.url().endsWith("/api/applications"),
        { timeout: 10000 },
      );
      await page.goto("http://127.0.0.1:5218");
      const list = await response;
      assert.equal((await list.json()).data.length, first ? 0 : 1);
      if (first)
        assert.equal(
          (
            await page.request.post(list.url(), {
              data: {
                companyName: "Example",
                role: "Tester",
                appliedDate: "2026-01-01",
              },
            })
          ).status(),
          201,
        );
      else await page.getByText("Tester", { exact: true }).waitFor();
      await page.close();
    } finally {
      child.kill("SIGINT");
      assert.equal((await exited)[0], 0);
    }
  }
  console.log("Local restart and persistence passed");
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}
