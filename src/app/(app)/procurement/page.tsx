import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { PageTitle } from "@/components/PageTitle";
import { ProcurementClientView } from "@/components/forms/ProcurementClientView";

export const revalidate = 0;

export default async function ProcurementPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const session = await getSessionProfile();
  const supabase = await createClient();

  const isOwner = session?.profile?.role === "super_admin";

  const { data: records, error } = await supabase
    .from("procurement")
    .select("*, palay_batches(id, status)")
    .order("procured_at", { ascending: false });

  if (error) {
    console.error("Failed to load procurement records:", error.message);
  }

  const procurementList = (records ?? []) as (any & {
    palay_batches?: { id: string; status: string } | null;
  })[];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <PageTitle
        title="Palay Buying"
        description="Record and track raw palay purchases from local farmers."
        reportModule="procurement"
      />
      <ProcurementClientView
        records={procurementList}
        isOwner={isOwner}
        defaultTab={(tab === "transactions" ? "transactions" : "form") as "form" | "transactions"}
      />
    </div>
  );
}
