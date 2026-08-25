export async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      message = (await response.json()).error || message;
    } catch {}
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return response.headers.get("content-type")?.includes("json")
    ? response.json()
    : response;
}
export const rawUrl = (path) =>
  `/api/v1/fs/raw?path=${encodeURIComponent(path)}`;
export const formatSize = (n) => {
  if (n === 0) return "0 B";
  if (!n) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), 4);
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
};
export const parentPath = (p) => p.split("/").slice(0, -1).join("/");
