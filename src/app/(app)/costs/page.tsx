import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import {
  costSummary,
  monthlyCostStacks,
  prepareCostRecords,
} from "@/lib/costs/aggregate";
import { OperationalCostsView } from "@/components/costs/OperationalCostsView";

export default async function CostsPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const year = new Date().getFullYear();
  const today = new Date().toISOString().slice(0, 10);

  const { data } = await supabase
    .from("operational_costs")
    .select("id, cost_date, category, description, amount")
    .order("cost_date", { ascending: false });

  const records = prepareCostRecords(
    (data ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount),
    }))
  );
  const summary = costSummary(records);
  const monthly = monthlyCostStacks(records, year, 6);

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <OperationalCostsView
      records={records}
      summary={summary}
      monthly={monthly}
      canEdit={!!canEdit}
      today={today}
    />
  );
}
