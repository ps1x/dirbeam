import fs from "node:fs";
import path from "node:path";
import mime from "mime-types";
import { safePath, HttpError } from "../security.js";
import { readJson } from "../utils.js";

const textLimit = 5 * 1024 * 1024;
const rel = (root, target) =>
  path.relative(root, target).split(path.sep).join("/");

async function uniqueTarget(target) {
  let candidate = target;
  let n = 1;
  const ext = path.extname(target);
  const stem = target.slice(0, -ext.length || undefined);
  while (true) {
    try {
      await fs.promises.access(candidate);
      candidate = `${stem} (${n++})${ext}`;
    } catch {
      return candidate;
    }
  }
}

export function fsRoutes({ root, hidden, readonly }) {
  const resolve = (value) => safePath(root, value, { allowHidden: hidden });
  return async function route(req, res, pathname, query) {
    if (req.method === "GET" && pathname === "/api/v1/fs/list") {
      const dir = resolve(query.get("path") || "");
      const stat = await fs.promises.stat(dir);
      if (!stat.isDirectory()) throw new HttpError(400, "Not a directory");
      const entries = await fs.promises.readdir(dir, { withFileTypes: true });
      const items = await Promise.all(
        entries
          .filter(
            (e) => !e.isSymbolicLink() && (hidden || !e.name.startsWith(".")),
          )
          .map(async (entry) => {
            const target = path.join(dir, entry.name);
            const s = await fs.promises.stat(target);
            return {
              name: entry.name,
              path: rel(root, target),
              type: entry.isDirectory() ? "directory" : "file",
              size: s.size,
              modified: s.mtime.toISOString(),
              mode: (s.mode & 0o777).toString(8),
              mime: entry.isDirectory()
                ? null
                : mime.lookup(entry.name) || "application/octet-stream",
            };
          }),
      );
      items.sort((a, b) =>
        a.type === b.type
          ? a.name.localeCompare(b.name, undefined, {
              numeric: true,
              sensitivity: "base",
            })
          : a.type === "directory"
            ? -1
            : 1,
      );
      return json(res, 200, { path: rel(root, dir), items, readonly, hidden });
    }
    if (req.method === "GET" && pathname === "/api/v1/fs/raw")
      return sendRaw(req, res, resolve(query.get("path") || ""));
    if (req.method === "GET" && pathname === "/api/v1/fs/content") {
      const target = resolve(query.get("path") || "");
      const s = await fs.promises.stat(target);
      if (!s.isFile()) throw new HttpError(400, "Not a file");
      if (s.size > textLimit)
        throw new HttpError(413, "File is too large to edit");
      return json(res, 200, {
        content: await fs.promises.readFile(target, "utf8"),
      });
    }
    if (req.method === "PUT" && pathname === "/api/v1/fs/content") {
      writable(readonly);
      const body = await readJson(req, textLimit + 1024);
      const target = resolve(body.path);
      const s = await fs.promises.stat(target);
      if (!s.isFile()) throw new HttpError(400, "Not a file");
      await fs.promises.writeFile(target, String(body.content), "utf8");
      return json(res, 200, { success: true });
    }
    if (req.method === "POST" && pathname === "/api/v1/fs/action") {
      writable(readonly);
      const body = await readJson(req);
      const source = body.path ? resolve(body.path) : null;
      switch (body.action) {
        case "create": {
          const target = resolve(
            path.posix.join(body.path || "", body.name || ""),
          );
          if (!body.name || /[/\\]/.test(body.name))
            throw new HttpError(400, "Invalid name");
          if (body.type === "directory") await fs.promises.mkdir(target);
          else await fs.promises.writeFile(target, "", { flag: "wx" });
          break;
        }
        case "rename": {
          if (!body.name || /[/\\]/.test(body.name))
            throw new HttpError(400, "Invalid name");
          const destination = path.join(path.dirname(source), body.name);
          try {
            await fs.promises.access(destination);
            throw new HttpError(409, "An item with that name already exists");
          } catch (error) {
            if (error instanceof HttpError) throw error;
            if (error.code !== "ENOENT") throw error;
          }
          await fs.promises.rename(source, destination);
          break;
        }
        case "move": {
          const destDir = resolve(body.destination || "");
          const destinationStat = await fs.promises.stat(destDir);
          if (!destinationStat.isDirectory())
            throw new HttpError(400, "Destination is not a directory");
          const sources = Array.isArray(body.paths)
            ? body.paths.map(resolve)
            : [source];
          for (const current of sources) {
            if (current === root) throw new HttpError(403, "Cannot move root");
            if (path.dirname(current) === destDir) continue;
            const currentStat = await fs.promises.stat(current);
            if (
              currentStat.isDirectory() &&
              (destDir === current ||
                destDir.startsWith(`${current}${path.sep}`))
            ) {
              throw new HttpError(400, "Cannot move a folder into itself");
            }
            await fs.promises.rename(
              current,
              await uniqueTarget(path.join(destDir, path.basename(current))),
            );
          }
          break;
        }
        case "copy": {
          const destDir = resolve(body.destination || "");
          const destinationStat = await fs.promises.stat(destDir);
          if (!destinationStat.isDirectory())
            throw new HttpError(400, "Destination is not a directory");
          const sources = Array.isArray(body.paths)
            ? body.paths.map(resolve)
            : [source];
          for (const current of sources) {
            if (current === root) throw new HttpError(403, "Cannot copy root");
            const currentStat = await fs.promises.stat(current);
            if (
              currentStat.isDirectory() &&
              (destDir === current ||
                destDir.startsWith(`${current}${path.sep}`))
            ) {
              throw new HttpError(400, "Cannot copy a folder into itself");
            }
            const destination = await uniqueTarget(
              path.join(destDir, path.basename(current)),
            );
            await fs.promises.cp(current, destination, {
              recursive: currentStat.isDirectory(),
              errorOnExist: true,
              force: false,
            });
          }
          break;
        }
        case "delete": {
          const paths = Array.isArray(body.paths) ? body.paths : [body.path];
          for (const value of paths) {
            const target = resolve(value);
            if (target === root) throw new HttpError(403, "Cannot delete root");
            await fs.promises.rm(target, { recursive: true });
          }
          break;
        }
        default:
          throw new HttpError(400, "Unknown action");
      }
      return json(res, 200, { success: true });
    }
    return false;
  };
}

function writable(readonly) {
  if (readonly) throw new HttpError(403, "Read-only mode");
}
export function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
  return true;
}

async function sendRaw(req, res, target) {
  const s = await fs.promises.stat(target);
  if (!s.isFile()) throw new HttpError(400, "Not a file");
  const type = mime.lookup(target) || "application/octet-stream";
  res.setHeader("Content-Type", type);
  res.setHeader("Accept-Ranges", "bytes");
  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) throw new HttpError(416, "Invalid range");
    const start = match[1]
      ? Number(match[1])
      : Math.max(0, s.size - Number(match[2]));
    const end = match[2] && match[1] ? Number(match[2]) : s.size - 1;
    if (start > end || end >= s.size) {
      res.statusCode = 416;
      res.setHeader("Content-Range", `bytes */${s.size}`);
      return res.end();
    }
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${start}-${end}/${s.size}`);
    res.setHeader("Content-Length", end - start + 1);
    fs.createReadStream(target, { start, end }).pipe(res);
  } else {
    res.setHeader("Content-Length", s.size);
    fs.createReadStream(target).pipe(res);
  }
  return true;
}
