import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "../src/server/server.js";

async function fixture(t, overrides = {}) {
  const root = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "dirbeam-server-"),
  );
  await fs.promises.mkdir(path.join(root, "docs"));
  await fs.promises.writeFile(path.join(root, "hello.txt"), "hello world");
  await fs.promises.writeFile(path.join(root, ".secret"), "hidden");
  const app = createServer({
    root,
    hidden: false,
    readonly: false,
    auth: null,
    pin: null,
    logging: false,
    ...overrides,
  });
  const server = await new Promise((resolve, reject) => {
    app.listen(0, "127.0.0.1", () => resolve(app.server));
    app.server.once("error", reject);
  });
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.promises.rm(root, { recursive: true, force: true });
  });
  return { root, base: `http://127.0.0.1:${server.address().port}` };
}

async function json(response) {
  const body = await response.json();
  assert.ok(response.ok, `${response.status}: ${JSON.stringify(body)}`);
  return body;
}

test("filesystem API supports listing, editing, moving, and deleting", async (t) => {
  const { base } = await fixture(t);
  const listing = await json(await fetch(`${base}/api/v1/fs/list`));
  assert.deepEqual(
    listing.items.map((item) => item.name),
    ["docs", "hello.txt"],
  );

  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "create",
        type: "file",
        path: "docs",
        name: "note.md",
      }),
    }),
  );
  for (const name of ["one.txt", "two.txt"]) {
    await json(
      await fetch(`${base}/api/v1/fs/action`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          type: "file",
          path: "",
          name,
        }),
      }),
    );
  }
  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "move",
        paths: ["one.txt", "two.txt"],
        destination: "docs",
      }),
    }),
  );
  assert.equal(
    (await fetch(`${base}/api/v1/fs/content?path=docs%2Fone.txt`)).status,
    200,
  );
  assert.equal(
    (await fetch(`${base}/api/v1/fs/content?path=docs%2Ftwo.txt`)).status,
    200,
  );
  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "copy",
        paths: ["docs/one.txt", "docs/two.txt"],
        destination: "",
      }),
    }),
  );
  assert.equal(
    (await fetch(`${base}/api/v1/fs/content?path=one.txt`)).status,
    200,
  );
  assert.equal(
    (await fetch(`${base}/api/v1/fs/content?path=two.txt`)).status,
    200,
  );
  await json(
    await fetch(`${base}/api/v1/fs/content`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: "docs/note.md", content: "# DirBeam" }),
    }),
  );
  assert.equal(
    (await json(await fetch(`${base}/api/v1/fs/content?path=docs%2Fnote.md`)))
      .content,
    "# DirBeam",
  );

  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "rename",
        path: "docs/note.md",
        name: "readme.md",
      }),
    }),
  );
  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "move",
        path: "docs/readme.md",
        destination: "",
      }),
    }),
  );
  await json(
    await fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete", paths: ["readme.md"] }),
    }),
  );
  assert.equal(
    (await fetch(`${base}/api/v1/fs/content?path=readme.md`)).status,
    404,
  );
});

test("raw responses support byte ranges and traversal stays forbidden", async (t) => {
  const { base } = await fixture(t);
  const partial = await fetch(`${base}/api/v1/fs/raw?path=hello.txt`, {
    headers: { range: "bytes=0-4" },
  });
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("content-range"), "bytes 0-4/11");
  assert.equal(await partial.text(), "hello");
  assert.equal(
    (await fetch(`${base}/api/v1/fs/raw?path=..%2F..%2Fetc%2Fpasswd`)).status,
    403,
  );
  assert.equal((await fetch(`${base}/api/v1/fs/raw?path=.secret`)).status, 403);
});

test("upload and ZIP endpoints stream file data", async (t) => {
  const { base, root } = await fixture(t);
  const form = new FormData();
  form.append("path", "docs");
  form.append("files", new Blob(["uploaded"]), "upload.txt");
  form.append("files", new Blob(["nested"]), "album/nested.txt");
  const uploaded = await json(
    await fetch(`${base}/api/v1/fs/upload`, { method: "POST", body: form }),
  );
  assert.deepEqual(uploaded.uploaded.sort(), [
    "docs/album/nested.txt",
    "docs/upload.txt",
  ]);
  assert.equal(
    await fs.promises.readFile(path.join(root, "docs/upload.txt"), "utf8"),
    "uploaded",
  );
  assert.equal(
    await fs.promises.readFile(
      path.join(root, "docs/album/nested.txt"),
      "utf8",
    ),
    "nested",
  );

  const archive = await fetch(`${base}/api/v1/fs/zip`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ paths: ["hello.txt", "docs"] }),
  });
  assert.equal(archive.status, 200);
  assert.equal(archive.headers.get("content-type"), "application/zip");
  const bytes = new Uint8Array(await archive.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 2)], [0x50, 0x4b]);
});

test("read-only mode rejects every mutating endpoint", async (t) => {
  const { base } = await fixture(t, { readonly: true });
  const requests = [
    fetch(`${base}/api/v1/fs/content`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: "hello.txt", content: "changed" }),
    }),
    fetch(`${base}/api/v1/fs/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete", path: "hello.txt" }),
    }),
    fetch(`${base}/api/v1/fs/upload`, { method: "POST", body: new FormData() }),
  ];
  assert.deepEqual(
    await Promise.all(requests.map(async (request) => (await request).status)),
    [403, 403, 403],
  );
});

test("PIN sessions authorize with an HttpOnly cookie and rate-limit failures", async (t) => {
  const { base } = await fixture(t, { pin: "1234" });
  assert.equal((await fetch(`${base}/api/v1/fs/list`)).status, 401);
  const login = await fetch(`${base}/api/v1/auth/pin`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pin: "1234" }),
  });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/);
  assert.equal(
    (
      await fetch(`${base}/api/v1/fs/list`, {
        headers: { cookie: setCookie.split(";")[0] },
      })
    ).status,
    200,
  );
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal(
      (
        await fetch(`${base}/api/v1/auth/pin`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pin: "0000" }),
        })
      ).status,
      401,
    );
  }
  assert.equal(
    (
      await fetch(`${base}/api/v1/auth/pin`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pin: "1234" }),
      })
    ).status,
    429,
  );
});

test("Basic Auth protects both the SPA and API", async (t) => {
  const { base } = await fixture(t, { auth: "admin:secret" });
  assert.equal((await fetch(base)).status, 401);
  const authorization = `Basic ${Buffer.from("admin:secret").toString("base64")}`;
  assert.equal(
    (await fetch(`${base}/api/v1/fs/list`, { headers: { authorization } }))
      .status,
    200,
  );
});
