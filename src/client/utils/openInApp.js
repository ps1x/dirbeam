import { rawUrl } from "../api.js";

export function externalMediaUrl(item) {
  return new URL(rawUrl(item.path), window.location.origin).href;
}

export async function openInApp(item, notify = () => {}) {
  const url = externalMediaUrl(item);

  if (/Android/i.test(navigator.userAgent)) {
    const target = new URL(url);
    const scheme = target.protocol.slice(0, -1);
    const mime = item.mime || "application/octet-stream";
    const fallback = encodeURIComponent(url);
    window.location.href = `intent://${target.host}${target.pathname}${target.search}#Intent;scheme=${scheme};type=${mime};action=android.intent.action.VIEW;S.browser_fallback_url=${fallback};end`;
    return;
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: item.name, text: item.name, url });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }

  window.open(url, "_blank", "noopener,noreferrer");
  try {
    await navigator.clipboard.writeText(url);
    notify("Stream URL copied for your media app");
  } catch {
    notify("Opened media URL in a new tab");
  }
}
