import { useCallback, useMemo, useState } from "preact/hooks";
import { api } from "../api.js";

export function useFileSystem({ onError, onUnauthorized }) {
  const [path, setPath] = useState("");
  const [items, setItems] = useState([]);
  const [readonly, setReadonly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(() => new Set());

  const load = useCallback(
    async (nextPath = path) => {
      setLoading(true);
      try {
        const result = await api(
          `/api/v1/fs/list?path=${encodeURIComponent(nextPath)}`,
        );
        setPath(result.path);
        setItems(result.items);
        setReadonly(result.readonly);
        setSelected(new Set());
      } catch (error) {
        if (error.status === 401) onUnauthorized();
        else onError(error.message);
      } finally {
        setLoading(false);
      }
    },
    [path, onError, onUnauthorized],
  );

  const mutate = useCallback(
    async (payload) => {
      await api("/api/v1/fs/action", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await load();
    },
    [load],
  );

  const toggle = useCallback((itemPath) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(itemPath)) next.delete(itemPath);
      else next.add(itemPath);
      return next;
    });
  }, []);

  const media = useMemo(
    () =>
      items.filter(
        (item) =>
          /^(image|video|audio)\//.test(item.mime || "") ||
          item.mime === "application/pdf",
      ),
    [items],
  );

  return {
    path,
    items,
    media,
    readonly,
    loading,
    selected,
    setSelected,
    load,
    mutate,
    toggle,
  };
}
