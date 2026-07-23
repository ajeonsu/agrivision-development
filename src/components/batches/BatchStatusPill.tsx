const styles: Record<string, string> = {
  received: "bg-sky-100 text-sky-800",
  procurement: "bg-sky-100 text-sky-800",
  drying: "bg-amber-100 text-amber-900",
  dried: "bg-fuchsia-100 text-fuchsia-900",
  selling: "bg-fuchsia-100 text-fuchsia-900",
  storage: "bg-indigo-100 text-indigo-900",
  sold: "bg-green-100 text-green-800",
};

export function BatchStatusPill({ label, statusKey }: { label: string; statusKey: string }) {
  const key = statusKey === "selling" ? "selling" : statusKey;
  const cls = styles[key] ?? styles[label.toLowerCase()] ?? "bg-slate-100 text-slate-700";
  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}
