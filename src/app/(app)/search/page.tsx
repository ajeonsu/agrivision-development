import { PageHeader } from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/server";
import { cardClass, inputClass, labelClass, buttonPrimary } from "@/components/ui/classes";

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
    <div>
      <PageHeader
        title="Search & filter"
        description="Search procurement and drying records by date, season, and method."
      />
      <form className={`${cardClass} mb-8 grid gap-4 md:grid-cols-3`}>
        <div>
          <label className={labelClass}>Search</label>
          <input name="q" defaultValue={params.q} className={inputClass} placeholder="Farmer or variety" />
        </div>
        <div>
          <label className={labelClass}>Season</label>
          <input name="season" defaultValue={params.season} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Drying method</label>
          <select name="method" defaultValue={params.method ?? ""} className={inputClass}>
            <option value="">Any</option>
            <option value="mechanical">Mechanical</option>
            <option value="solar">Solar</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>From</label>
          <input name="from" type="date" defaultValue={params.from} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>To</label>
          <input name="to" type="date" defaultValue={params.to} className={inputClass} />
        </div>
        <div className="flex items-end">
          <button type="submit" className={buttonPrimary}>
            Apply filters
          </button>
        </div>
      </form>
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase text-stone-500">Palay Buying</h2>
          <ul className="space-y-2 text-sm">
            {(procurement ?? []).map((row) => (
              <li key={row.id} className="rounded-lg border border-stone-200 bg-white px-3 py-2">
                {row.procured_at} — {row.farmer_name} ({row.variety}) — {row.weight_kg} kg
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase text-stone-500">Drying</h2>
          <ul className="space-y-2 text-sm">
            {(drying ?? []).map((row) => (
              <li key={row.id} className="rounded-lg border border-stone-200 bg-white px-3 py-2">
                {row.transaction_date} — {row.drying_method} — {row.weight_kg} kg
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
