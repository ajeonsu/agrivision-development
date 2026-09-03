import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    season?: string;
    method?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  let procQuery = supabase.from("procurement").select("*").order("procured_at", { ascending: false }).limit(30);
  if (params.season) procQuery = procQuery.eq("season", params.season);
  if (params.from) procQuery = procQuery.gte("procured_at", params.from);
  if (params.to) procQuery = procQuery.lte("procured_at", params.to);
  if (params.q) procQuery = procQuery.or(`farmer_name.ilike.%${params.q}%,variety.ilike.%${params.q}%`);

  let dryQuery = supabase
    .from("transactions")
    .select("*")
    .eq("transaction_type", "drying")
    .order("transaction_date", { ascending: false })
    .limit(30);
  if (params.method) dryQuery = dryQuery.eq("drying_method", params.method);
  if (params.from) dryQuery = dryQuery.gte("transaction_date", params.from);
  if (params.to) dryQuery = dryQuery.lte("transaction_date", params.to);

  const [{ data: procurement }, { data: drying }] = await Promise.all([procQuery, dryQuery]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <PageTitle
        title="Search & Filter Records"
        description="Search procurement and drying records by farmer name, variety, date range, and season."
      />
      <form className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-6 grid gap-4 md:grid-cols-3">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">Search Keyword</label>
          <input name="q" defaultValue={params.q} className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white" placeholder="Farmer or variety" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">Season</label>
          <input name="season" defaultValue={params.season} className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white" placeholder="2026 Dry Season" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">Drying Method</label>
          <select name="method" defaultValue={params.method ?? ""} className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
            <option value="">Any</option>
            <option value="mechanical">Mechanical</option>
            <option value="solar">Solar</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">From Date</label>
          <input name="from" type="date" defaultValue={params.from} className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block mb-1">To Date</label>
          <input name="to" type="date" defaultValue={params.to} className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="w-full h-10 rounded-lg bg-[#009A44] hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider transition-colors">
            Apply Filters
          </button>
        </div>
      </form>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Palay Buying Results</h2>
          <ul className="space-y-2 text-xs">
            {(procurement ?? []).length === 0 ? (
              <li className="text-slate-500 py-4 text-center">No matching buying records found.</li>
            ) : (
              (procurement ?? []).map((row) => (
                <li key={row.id} className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 px-3 py-2 text-slate-800 dark:text-slate-200 font-medium">
                  {row.procured_at?.slice(0, 10)} — <span className="font-bold uppercase text-slate-900 dark:text-white">{row.farmer_name}</span> ({row.variety}) — {Number(row.weight_kg).toLocaleString()} kg @ ₱{Number(row.price_per_kg).toFixed(2)}
                </li>
              ))
            )}
          </ul>
        </section>
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Drying Results</h2>
          <ul className="space-y-2 text-xs">
            {(drying ?? []).length === 0 ? (
              <li className="text-slate-500 py-4 text-center">No matching drying records found.</li>
            ) : (
              (drying ?? []).map((row) => (
                <li key={row.id} className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 px-3 py-2 text-slate-800 dark:text-slate-200 font-medium">
                  {row.transaction_date?.slice(0, 10)} — <span className="font-bold uppercase text-slate-900 dark:text-white">{row.drying_method}</span> — {Number(row.weight_kg).toLocaleString()} kg
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
