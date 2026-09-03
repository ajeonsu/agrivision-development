import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { buildResourceList, resourceSummary } from "@/lib/resources/build";
import {
  costSummary,
  monthlyCostStacks,
  prepareCostRecords,
} from "@/lib/costs/aggregate";
import { ResourcesCostsView } from "@/components/resources/ResourcesCostsView";

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);
  const year = new Date().getFullYear();
  const today = new Date().toISOString().slice(0, 10);

  const [
    { data: workers },
    { data: drying },
    { data: haul },
    { data: costsRaw },
  ] = await Promise.all([
    supabase.from("workers").select("*").order("full_name"),
    supabase
      .from("drying_schedules")
      .select("dryer_unit, scheduled_date, status, notes, palay_batches(batch_code)")
      .order("scheduled_date", { ascending: false })
      .limit(300),
    supabase
      .from("haul_schedules")
      .select(
        "vehicle_unit, scheduled_date, status, pickup_location, delivery_location, notes"
      )
      .order("scheduled_date", { ascending: false })
      .limit(300),
    supabase
      .from("operational_costs")
      .select("id, cost_date, category, description, amount")
      .order("cost_date", { ascending: false }),
  ]);

  const items = buildResourceList(drying ?? [], haul ?? [], workers ?? []);
  const summary = resourceSummary(items);

  const costRecords = prepareCostRecords(
    (costsRaw ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
  );
  const costSummaryData = costSummary(costRecords);
  const monthlyCosts = monthlyCostStacks(costRecords, year, 6);

  return (
    <div>
      <PageTitle
        title="Resources & Costs"
        description="Manage machines, workers, and vehicles — and track operational expenses."
        reportModule="operational_costs"
      />
      <ResourcesCostsView
        items={items}
        summary={summary}
        costRecords={costRecords}
        costSummary={costSummaryData}
        monthlyCosts={monthlyCosts}
        canEdit={!!canEdit}
        today={today}
        defaultTab={(tab === "costs" ? "costs" : "assets") as "assets" | "costs"}
      />
    </div>
  );
}
