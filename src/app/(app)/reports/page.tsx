import { redirect } from "next/navigation";
import { PageTitle } from "@/components/PageTitle";
import { ReportDownloads } from "@/components/ReportDownloads";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { aggregatePeriod, monthRange } from "@/lib/reports/aggregate";
import { cardClass } from "@/components/ui/classes";
import { peso } from "@/lib/format";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const session = await getSessionProfile();
  if (!session || session.profile.role === "staff") {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const year = Number(params.year ?? new Date().getFullYear());
  const month = params.month ? Number(params.month) : null;
  const supabase = await createClient();

  const report = month
    ? await aggregatePeriod(
        supabase,
        ...Object.values(monthRange(year, month)) as [string, string]
      )
    : await aggregatePeriod(supabase, `${year}-01-01`, `${year}-12-31`);

  const title = month
    ? `Monthly summary — ${year}-${String(month).padStart(2, "0")}`
    : `Annual summary — ${year}`;

  return (
    <div>
      <PageTitle
        title="Reports"
        description="Preview or download PDF reports for overall operations and each module."
        reportModule="overall"
      />
      <form className={`${cardClass} mb-6 flex flex-wrap items-end gap-4`}>
        <div>
          <label className="text-sm font-medium text-slate-700">Year</label>
          <input
            name="year"
            type="number"
            defaultValue={year}
            className="mt-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700">Month (optional)</label>
          <input
            name="month"
            type="number"
            min={1}
            max={12}
            defaultValue={month ?? ""}
            className="mt-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">
          Apply period
        </button>
      </form>
      <div className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs uppercase text-slate-500">Palay Buying spend</dt>
            <dd className="text-lg font-semibold">{peso(report.procurement.total_spend)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Palay Selling revenue</dt>
            <dd className="text-lg font-semibold">{peso(report.sales.total_revenue)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Net estimate</dt>
            <dd className="text-lg font-semibold text-green-700">{peso(report.net_estimate)}</dd>
          </div>
        </dl>
      </div>
      <ReportDownloads year={year} month={month} />
    </div>
  );
}
