import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import polka from "polka";
import mime from "mime-types";
import { fsRoutes, json } from "./routes/fs.js";
import { uploadRoute } from "./routes/upload.js";
import { zipRoute } from "./routes/zip.js";
import { createPinGuard, HttpError, timingSafeEqual } from "./security.js";
import { readJson } from "./utils.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, "../../dist");

export function createServer(options) {
  const guard = options.pin ? createPinGuard(options.pin) : null;
  const routeFs = fsRoutes(options);
  const app = polka();
  app.use(async (req, res, next) => {
    const started = Date.now();
    if (options.logging !== false) {
      res.once("finish", () =>
        console.log(
          `${new Date().toLocaleTimeString()} ${req.method.padEnd(6)} ${res.statusCode} ${req.url} ${Date.now() - started}ms`,
        ),
      );
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    try {
      const url = new URL(req.url, "http://dirbeam.local");
      const pathname = url.pathname;
      if (options.auth && !basicAuthorized(req, options.auth)) {
        res.statusCode = 401;
        res.setHeader("WWW-Authenticate", 'Basic realm="DirBeam"');
        return res.end("Authentication required");
      }
      if (pathname === "/api/v1/auth/status")
        return json(res, 200, {
          required: !!guard,
          authorized: !guard || guard.authorized(req),
        });
      if (pathname === "/api/v1/auth/pin" && req.method === "POST") {
        const { pin } = await readJson(req, 1024);
        res.setHeader(
          "Set-Cookie",
          guard.validate(req.socket.remoteAddress || "unknown", pin),
        );
        return json(res, 200, { success: true });
      }
      if (guard && pathname.startsWith("/api/") && !guard.authorized(req))
        throw new HttpError(401, "PIN required");
      if (pathname === "/api/v1/fs/upload" && req.method === "POST")
        return await uploadRoute(req, res, options);
      if (pathname === "/api/v1/fs/zip" && req.method === "POST")
        return await zipRoute(req, res, options);
      if (pathname.startsWith("/api/v1/fs/")) {
        const handled = await routeFs(req, res, pathname, url.searchParams);
        if (handled !== false) return;
      }
      if (pathname.startsWith("/api/"))
        throw new HttpError(404, "API endpoint not found");
      return serveSpa(req, res, pathname);
    } catch (error) {
      if (res.headersSent) return res.destroy(error);
      const status = error.status || statusForFileError(error);
      json(res, status, {
        error: status === 500 ? "Internal server error" : error.message,
      });
      if (status === 500) console.error(error);
    }
  });
  return app;
}

function statusForFileError(error) {
  if (error.code === "ENOENT") return 404;
  if (error.code === "EEXIST") return 409;
  if (error.code === "EACCES" || error.code === "EPERM") return 403;
  if (["EISDIR", "ENOTDIR", "EINVAL", "ENOTEMPTY"].includes(error.code))
    return 400;
  return 500;
}

function basicAuthorized(req, auth) {
  const raw = req.headers.authorization;
  if (!raw?.startsWith("Basic ")) return false;
  let decoded = "";
  try {
    decoded = Buffer.from(raw.slice(6), "base64").toString();
  } catch {
    return false;
  }
  return timingSafeEqual(decoded, auth);
}
async function serveSpa(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD")
    throw new HttpError(405, "Method not allowed");
  let target =
    pathname === "/"
      ? path.join(dist, "index.html")
      : path.join(dist, pathname.replace(/^\//, ""));
  try {
    const s = await fs.promises.stat(target);
    if (!s.isFile()) throw new Error();
  } catch {
    target = path.join(dist, "index.html");
  }
  res.setHeader(
    "Content-Type",
    mime.lookup(target) || "application/octet-stream",
  );
  fs.createReadStream(target).pipe(res);
  return true;
}
