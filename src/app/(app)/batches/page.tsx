import { PageTitle } from "@/components/PageTitle";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth/session";
import { canManageRecords } from "@/lib/auth/roles";
import { createBatch, updateBatchStatus } from "@/lib/actions/records";
import { BatchPipeline } from "@/components/batches/BatchPipeline";
import { BatchCard } from "@/components/batches/BatchCard";
import { enrichBatches } from "@/lib/batches/enrich";
import { cardClass, buttonPrimary, inputClass, labelClass } from "@/components/ui/classes";

const STATUS_OPTIONS = [
  { value: "procurement", label: "Received" },
  { value: "drying", label: "Drying" },
  { value: "selling", label: "Dried (ready to sell)" },
  { value: "storage", label: "Storage" },
  { value: "sold", label: "Sold" },
];

export default async function BatchesPage() {
  const session = await getSessionProfile();
  const supabase = await createClient();
  const { data: batches } = await supabase
    .from("palay_batches")
    .select("*")
    .order("created_at", { ascending: false });

  const list = batches ?? [];
  const ids = list.map((b) => b.id);

  const [{ data: procurement }, { data: schedules }, { data: dryingTx }] =
    ids.length > 0
      ? await Promise.all([
          supabase.from("procurement").select("*").in("batch_id", ids),
          supabase.from("drying_schedules").select("*").in("batch_id", ids),
          supabase
            .from("transactions")
            .select("*")
            .in("batch_id", ids)
            .eq("transaction_type", "drying"),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  const enriched = enrichBatches(list, procurement ?? [], schedules ?? [], dryingTx ?? []);

  const canEdit = session && canManageRecords(session.profile.role);

  return (
    <div>
      <PageTitle
        title="Batch Tracking"
        description="Monitor palay batches from procurement through drying, storage, and selling."
        reportModule="batches"
      />

      <BatchPipeline batches={list} />

      <div className="grid gap-5 md:grid-cols-2">
        {enriched.map((batch) => (
          <BatchCard
            key={batch.id}
            batch={batch}
            adminSlot={
              canEdit ? (
                <form action={updateBatchStatus} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={batch.id} />
                  <label className="sr-only" htmlFor={`status-${batch.id}`}>
                    Update status
                  </label>
                  <select
                    id={`status-${batch.id}`}
                    name="status"
                    defaultValue={batch.status}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="text-xs font-semibold text-green-700 hover:underline">
                    Update
                  </button>
                </form>
              ) : undefined
            }
          />
        ))}
      </div>

      {enriched.length === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-500">No batches yet.</p>
      ) : null}

      {canEdit ? (
        <details className={`${cardClass} mt-8`}>
          <summary className="cursor-pointer text-sm font-semibold text-slate-800">
            Create new batch
          </summary>
          <form action={createBatch} className="mt-4 grid gap-4 md:grid-cols-4">
            <div>
              <label className={labelClass}>Batch code</label>
              <input name="batch_code" required className={inputClass} placeholder="B-001" />
            </div>
            <div>
              <label className={labelClass}>Season</label>
              <input name="season" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Variety</label>
              <input name="variety" className={inputClass} />
            </div>
            <div className="flex items-end">
              <button type="submit" className={`${buttonPrimary} w-full`}>
                Create batch
              </button>
            </div>
          </form>
        </details>
      ) : null}
    </div>
  );
}
