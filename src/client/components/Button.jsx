export function Button({
  variant = "default",
  icon: Icon,
  class: className = "",
  children,
  ...props
}) {
  const variants = {
    default:
      "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
    primary: "bg-violet-600 text-white shadow-sm hover:bg-violet-700",
    danger:
      "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40",
    ghost:
      "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white",
  };

  return (
    <button
      class={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition disabled:pointer-events-none disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon class="size-[18px]" aria-hidden="true" />}
      {children}
    </button>
  );
}
