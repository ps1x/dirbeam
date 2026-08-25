import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { safePath, HttpError } from "../security.js";
import { json } from "./fs.js";

export async function uploadRoute(req, res, { root, hidden, readonly }) {
  if (readonly) throw new HttpError(403, "Read-only mode");
  const { default: Busboy } = await import("busboy");
  const bb = Busboy({
    headers: req.headers,
    preservePath: true,
    limits: { files: 1000, fields: 10 },
  });
  let destination;
  let parseError;
  const uploaded = [];
  const jobs = [];
  bb.on("field", (name, value) => {
    if (name === "path") destination = value;
  });
  bb.on("file", (_field, file, info) => {
    if (destination === undefined) {
      file.resume();
      parseError = new HttpError(
        400,
        "The path field must precede file fields",
      );
      return;
    }
    const relativeName = info.filename
      .replaceAll("\\", "/")
      .replace(/^\/+/, "");
    const target = safePath(root, path.posix.join(destination, relativeName), {
      allowHidden: hidden,
    });
    const job = (async () => {
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      await pipeline(file, fs.createWriteStream(target, { flags: "wx" }));
      uploaded.push(path.relative(root, target).split(path.sep).join("/"));
    })();
    jobs.push(job);
    file.on("limit", () => file.destroy(new HttpError(413, "File too large")));
  });
  await new Promise((resolve, reject) => {
    bb.once("finish", resolve)
      .once("error", reject)
      .once("filesLimit", () => reject(new HttpError(413, "Too many files")));
    req.pipe(bb);
  });
  if (parseError) throw parseError;
  await Promise.all(jobs);
  return json(res, 200, { uploaded });
}
