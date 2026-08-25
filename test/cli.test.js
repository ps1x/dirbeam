import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { VERSION } from "../src/server/version.js";

const execFileAsync = promisify(execFile);
const cliPath = fileURLToPath(new URL("../bin/dirbeam.js", import.meta.url));

test("CLI reports its package version", async () => {
  const { stdout } = await execFileAsync(process.execPath, [
    cliPath,
    "--version",
  ]);
  assert.equal(stdout.trim(), VERSION);
});

test("CLI exposes the documented flags without a -h conflict", async () => {
  const { stdout } = await execFileAsync(process.execPath, [cliPath, "--help"]);
  assert.match(stdout, /-h, --host <host>/);
  assert.match(stdout, /--help\s+Display this message/);
  assert.match(stdout, /--pin \[code\]/);
});
