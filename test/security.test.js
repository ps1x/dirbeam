import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  safePath,
  HttpError,
  timingSafeEqual,
} from "../src/server/security.js";

test("safePath contains paths inside the shared root", async (t) => {
  const root = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "dirbeam-security-"),
  );
  await t.test("normalizes safe relative paths", () => {
    assert.equal(
      safePath(root, "folder/file.txt"),
      path.join(root, "folder/file.txt"),
    );
  });
  await t.test("rejects POSIX and Windows traversal", () => {
    for (const candidate of ["../secret", "a/../../secret", "..\\secret"]) {
      assert.throws(() => safePath(root, candidate), HttpError);
    }
  });
  await t.test("rejects hidden path segments by default", () => {
    assert.throws(() => safePath(root, ".env"), /Hidden files/);
    assert.equal(
      safePath(root, ".env", { allowHidden: true }),
      path.join(root, ".env"),
    );
  });
  await t.test("does not expose symbolic links", async () => {
    await fs.promises.symlink(os.tmpdir(), path.join(root, "escape"));
    assert.throws(() => safePath(root, "escape/file"), /Symbolic links/);
  });
  await fs.promises.rm(root, { recursive: true, force: true });
});

test("timingSafeEqual handles both equal and unequal values", () => {
  assert.equal(timingSafeEqual("1234", "1234"), true);
  assert.equal(timingSafeEqual("1234", "0000"), false);
  assert.equal(timingSafeEqual("short", "longer"), false);
});
