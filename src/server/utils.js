import os from "node:os";
import fs from "node:fs";

export function localAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((x) => x && x.family === "IPv4" && !x.internal)
    .map((x) => x.address);
}

export async function readJson(req, limit = 2 * 1024 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit)
      throw Object.assign(new Error("Request too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString() || "{}");
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

export async function unusedPort(host, preferred) {
  const net = await import("node:net");
  for (let port = preferred; port < preferred + 100; port++) {
    const free = await new Promise((resolve) => {
      const s = net
        .createServer()
        .once("error", () => resolve(false))
        .once("listening", () => s.close(() => resolve(true)))
        .listen(port, host);
    });
    if (free) return port;
  }
  throw new Error("No free port found");
}

export async function exists(target) {
  try {
    await fs.promises.access(target);
    return true;
  } catch {
    return false;
  }
}
