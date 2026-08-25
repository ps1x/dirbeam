import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "../src/server/server.js";

const chromePath = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((candidate) => candidate && fs.existsSync(candidate));

test(
  "SPA works at desktop and mobile viewports",
  { skip: !chromePath },
  async (t) => {
    const root = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "dirbeam-ui-"),
    );
    await fs.promises.mkdir(path.join(root, "Photos"));
    await fs.promises.writeFile(
      path.join(root, "Welcome.md"),
      "# Welcome\n\nDirBeam is ready.",
    );
    await fs.promises.writeFile(path.join(root, "sample.mp4"), "");
    const app = createServer({
      root,
      hidden: false,
      readonly: false,
      auth: null,
      pin: null,
      logging: false,
    });
    const server = await new Promise((resolve, reject) => {
      app.listen(0, "127.0.0.1", () => resolve(app.server));
      app.server.once("error", reject);
    });
    const browser = await chromium.launch({
      executablePath: chromePath,
      headless: true,
      args: ["--no-sandbox"],
    });
    t.after(async () => {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
      await fs.promises.rm(root, { recursive: true, force: true });
    });

    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      colorScheme: "dark",
    });
    const runtimeErrors = [];
    page.on("pageerror", (error) => runtimeErrors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    await page.getByText("Welcome.md", { exact: true }).waitFor();

    page.once("dialog", (dialog) => dialog.accept("Created"));
    await page.getByRole("button", { name: "New folder" }).click();
    await page.getByText("Created", { exact: true }).waitFor();

    await page.getByLabel("Search this folder").fill("welcome");
    assert.equal(
      await page.getByText("Welcome.md", { exact: true }).count(),
      1,
    );
    assert.equal(await page.getByText("Created", { exact: true }).count(), 0);
    await page.getByLabel("Clear search").click();

    await page.getByRole("button", { name: "Grid view" }).click();
    await page.getByText("Welcome.md", { exact: true }).click();
    await page.getByRole("button", { name: "Preview" }).waitFor();
    await page.getByRole("button", { name: "Close" }).click();

    await page.getByText("Photos", { exact: true }).click();
    await page.waitForURL(/#\/Photos$/);
    await page.goBack();
    await page.waitForURL(/#\/$/);
    await page.getByText("Welcome.md", { exact: true }).waitFor();

    await page.getByLabel("Sort by").selectOption("modified");
    await page.getByRole("button", { name: "Sort descending" }).click();

    await page.getByRole("checkbox").first().check({ force: true });
    await page.getByRole("button", { name: "Download ZIP" }).waitFor();
    await page.getByTitle("Copy links").waitFor();
    await page.getByRole("button", { name: "Move" }).waitFor();
    await page.getByRole("button", { name: "Copy to" }).click();
    await page.getByText("Choose a destination folder").waitFor();
    await page.getByRole("button", { name: "Close folder picker" }).click();
    await page.getByRole("button", { name: "Move" }).click();
    await page.getByRole("button", { name: "Move here" }).waitFor();
    await page.getByRole("button", { name: "Close folder picker" }).click();
    await page.getByRole("button", { name: "Clear selection" }).click();

    await page
      .getByText("sample.mp4", { exact: true })
      .click({ button: "right" });
    await page.getByRole("button", { name: "Open in app" }).waitFor();
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "File actions" }).click();
    await page.getByText("Upload files", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Close" }).click();
    assert.deepEqual(runtimeErrors, []);
  },
);
