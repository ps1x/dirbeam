import test from "node:test";
import assert from "node:assert/strict";
import { collectDroppedFiles } from "../src/client/utils/dropFiles.js";

function fileEntry(name, size) {
  return {
    name,
    isFile: true,
    isDirectory: false,
    file(resolve) {
      resolve({ name, size });
    },
  };
}

function directoryEntry(name, batches) {
  return {
    name,
    isFile: false,
    isDirectory: true,
    createReader() {
      let index = 0;
      return {
        readEntries(resolve) {
          resolve(batches[index++] || []);
        },
      };
    },
  };
}

test("collectDroppedFiles recursively preserves directory paths", async () => {
  const root = directoryEntry("album", [
    [
      fileEntry("cover.jpg", 10),
      directoryEntry("raw", [[fileEntry("one.png", 20)]]),
    ],
  ]);
  const result = await collectDroppedFiles({
    items: [{ webkitGetAsEntry: () => root }],
    files: [],
  });
  assert.deepEqual(
    result.map(({ relativePath }) => relativePath),
    ["album/cover.jpg", "album/raw/one.png"],
  );
});

test("collectDroppedFiles falls back to DataTransfer.files", async () => {
  const files = [{ name: "plain.txt", size: 4 }];
  assert.deepEqual(await collectDroppedFiles({ items: [], files }), files);
});
