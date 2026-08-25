import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function safePath(root, input = "", { allowHidden = false } = {}) {
  if (typeof input !== "string" || input.includes("\0"))
    throw new HttpError(400, "Invalid path");
  const normalized = input.replaceAll("\\", "/").replace(/^\/+/, "");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.some((part) => part === ".."))
    throw new HttpError(403, "Path escapes shared directory");
  if (!allowHidden && parts.some((part) => part.startsWith(".")))
    throw new HttpError(403, "Hidden files are disabled");
  const resolved = path.resolve(root, ...parts);
  const relative = path.relative(root, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative))
    throw new HttpError(403, "Path escapes shared directory");
  let cursor = root;
  for (const part of parts) {
    cursor = path.join(cursor, part);
    try {
      if (fs.lstatSync(cursor).isSymbolicLink())
        throw new HttpError(403, "Symbolic links are not exposed");
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (error.code !== "ENOENT") throw error;
      break;
    }
  }
  return resolved;
}

export function timingSafeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

export function createPinGuard(pin) {
  const attempts = new Map();
  const sessions = new Map();
  const cookieName = "dirbeam_session";
  return {
    validate(ip, value) {
      const state = attempts.get(ip) || { count: 0, blockedUntil: 0 };
      if (Date.now() < state.blockedUntil)
        throw new HttpError(429, "Try again in 30 seconds");
      if (!timingSafeEqual(pin, value)) {
        state.count += 1;
        if (state.count >= 5) {
          state.count = 0;
          state.blockedUntil = Date.now() + 30_000;
        }
        attempts.set(ip, state);
        throw new HttpError(401, "Invalid PIN");
      }
      attempts.delete(ip);
      const token = crypto.randomBytes(32).toString("base64url");
      sessions.set(token, Date.now() + 86_400_000);
      return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400`;
    },
    authorized(req) {
      const cookie = req.headers.cookie || "";
      const token = cookie
        .split(";")
        .map((x) => x.trim().split("="))
        .find(([k]) => k === cookieName)?.[1];
      const expiry = token && sessions.get(token);
      if (!expiry || expiry < Date.now()) {
        if (token) sessions.delete(token);
        return false;
      }
      return true;
    },
  };
}
