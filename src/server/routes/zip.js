import fs from "node:fs";
import path from "node:path";
import { safePath, HttpError } from "../security.js";
import { readJson } from "../utils.js";

export async function zipRoute(req, res, { root, hidden }) {
  const { ZipFile } = await import("yazl");
  const { paths = [] } = await readJson(req);
  if (!Array.isArray(paths) || !paths.length)
    throw new HttpError(400, "Select files first");
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/zip");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="dirbeam-download.zip"',
  );
  const archive = new ZipFile();
  archive.outputStream.on("error", (error) => res.destroy(error));
  archive.outputStream.pipe(res);
  for (const value of paths) {
    const target = safePath(root, value, { allowHidden: hidden });
    const s = await fs.promises.stat(target);
    const name = path.basename(target);
    if (s.isDirectory()) {
      archive.addEmptyDirectory(`${name}/`);
      await addDirectory(archive, target, name, hidden);
    } else {
      archive.addFile(target, name, { compress: true });
    }
  }
  archive.end();
  return true;
}

async function addDirectory(archive, dir, prefix, hidden) {
  for (const entry of await fs.promises.readdir(dir, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || (!hidden && entry.name.startsWith(".")))
      continue;
    const target = path.join(dir, entry.name);
    const name = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) {
      archive.addEmptyDirectory(`${name}/`);
      await addDirectory(archive, target, name, hidden);
    } else if (entry.isFile()) {
      archive.addFile(target, name, { compress: true });
    }
  }
}
