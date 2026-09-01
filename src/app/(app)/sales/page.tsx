import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { SalesClientView } from "@/components/forms/SalesClientView";
import type { Procurement } from "@/types/database";

export const revalidate = 0;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getSessionProfile();
  const resolvedParams = await searchParams;
  const prefillProcurementId =
    typeof resolvedParams.prefill_procurement_id === "string"
      ? resolvedParams.prefill_procurement_id
      : undefined;
  const tab =
    typeof resolvedParams.tab === "string" ? resolvedParams.tab : undefined;

  const supabase = await createClient();
  const canEdit = session && canManageRecords(session.profile.role);
  const isOwner = session?.profile?.role === "super_admin";

  const [{ data: procurementData }, { data: salesData }] = await Promise.all([
    supabase
      .from("procurement")
      .select("*, palay_batches(id, status)")
      .eq("is_sold", false)
      .order("procured_at", { ascending: false })
      .limit(50),
    supabase
      .from("transactions")
      .select(`
        *,
        procurement:buying_id (
          farmer_name,
          truck_plate
        )
      `)
      .eq("transaction_type", "sale")
      .order("transaction_date", { ascending: false }),
  ]);

  const procurementList: Procurement[] = procurementData ?? [];
  const salesList = salesData ?? [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <PageTitle
        title="Palay Selling"
        description="Record sales receipts linked to buying costs & processing expenses with profit/loss indicators."
        reportModule="sales"
      />
      <SalesClientView
        procurementList={procurementList}
        salesList={salesList}
        prefillProcurementId={prefillProcurementId}
        canEdit={!!canEdit}
        isOwner={isOwner}
        defaultTab={(tab === "transactions" ? "transactions" : "form") as "form" | "transactions"}
      />
    </div>
  );
}
