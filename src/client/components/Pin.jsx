import { useRef, useState } from "preact/hooks";
import { api } from "../api.js";
import { LockKeyhole } from "lucide-preact";
export function Pin({ onSuccess }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef();
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/v1/auth/pin", {
        method: "POST",
        body: JSON.stringify({ pin: ref.current.value }),
      });
      onSuccess();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main class="grid min-h-screen place-items-center bg-slate-50 p-5 text-slate-900 dark:bg-slate-950 dark:text-white">
      <form
        class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onSubmit={submit}
      >
        <div class="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-700 text-white shadow-lg shadow-violet-500/25">
          <LockKeyhole class="size-6" />
        </div>
        <h1 class="mt-5 text-xl font-bold">Welcome to DirBeam</h1>
        <p class="mt-2 text-sm leading-6 text-slate-500">
          Enter the 4-digit PIN shown in the terminal.
        </p>
        <input
          class="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-3xl tracking-[.5em] outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-slate-700 dark:bg-slate-800"
          ref={ref}
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength="4"
          autoFocus
          aria-label="PIN"
        />
        <button
          class="mt-3 min-h-11 w-full rounded-xl bg-violet-600 px-4 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          disabled={busy}
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
        {error && (
          <div class="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}
      </form>
    </main>
  );
}
