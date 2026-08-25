import fs from "node:fs";
import path from "node:path";
import { safePath, HttpError } from "../security.js";
import { readJson } from "../utils.js";

export async function zipRoute(req, res, { root, hidden }) {
  const { default: archiver } = await import("archiver");
  const { paths = [] } = await readJson(req);
  if (!Array.isArray(paths) || !paths.length)
    throw new HttpError(400, "Select files first");
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/zip");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="dirbeam-download.zip"',
  );
  const archive = archiver("zip", { zlib: { level: 6 } });
  archive.on("error", (err) => res.destroy(err));
  archive.pipe(res);
  for (const value of paths) {
    const target = safePath(root, value, { allowHidden: hidden });
    const s = await fs.promises.stat(target);
    const name = path.basename(target);
    if (s.isDirectory()) await addDirectory(archive, target, name, hidden);
    else archive.file(target, { name });
  }
  await archive.finalize();
  return true;
}

async function addDirectory(archive, dir, prefix, hidden) {
  for (const entry of await fs.promises.readdir(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || (!hidden && entry.name.startsWith(".")))
      continue;
    const target = path.join(dir, entry.name);
    const name = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) {
      archive.append("", { name: `${name}/` });
      await addDirectory(archive, target, name, hidden);
    } else if (entry.isFile()) archive.file(target, { name });
  }
}
