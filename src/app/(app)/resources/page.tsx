import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { buildResourceList, resourceSummary } from "@/lib/resources/build";
import { ResourceManagementView } from "@/components/resources/ResourceManagementView";

export default async function ResourcesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);

  const [{ data: workers }, { data: drying }, { data: haul }] = await Promise.all([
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
  ]);

  const items = buildResourceList(drying ?? [], haul ?? [], workers ?? []);
  const summary = resourceSummary(items);

  return (
    <div>
      <PageTitle
        title="Resource Management"
        description="Track and manage key business assets — machines, workers, and vehicles."
        reportModule="workers"
      />
      <ResourceManagementView items={items} summary={summary} canEdit={!!canEdit} />
    </div>
  );
}
