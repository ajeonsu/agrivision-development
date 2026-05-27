import type { ReactNode } from "react";
import { Wheat } from "lucide-react";
import type { EnrichedBatch } from "@/lib/batches/enrich";
import { cardClass } from "@/components/ui/classes";
import { BatchStatusPill } from "@/components/batches/BatchStatusPill";
import { BatchLifecycle } from "@/components/batches/BatchLifecycle";

function fmtKg(n: number) {
  return `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg`;
}

export function BatchCard({
  batch,
  adminSlot,
}: {
  batch: EnrichedBatch;
  adminSlot?: ReactNode;
}) {
  return (
    <article className={`${cardClass} flex flex-col`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <Wheat className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{batch.batchCode}</p>
            <p className="truncate text-sm text-slate-500">{batch.farmerName}</p>
          </div>
        </div>
        <BatchStatusPill label={batch.displayStatus} statusKey={batch.status} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-xs text-slate-400">Date received</dt>
          <dd className="font-medium text-slate-800">{batch.dateReceived ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Drying method</dt>
          <dd className="font-medium text-slate-800">{batch.dryingMethodLabel}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Weight in</dt>
          <dd className="font-medium text-slate-800">
            {batch.weightInKg > 0 ? fmtKg(batch.weightInKg) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Weight out</dt>
          <dd className="font-medium text-slate-800">
            {batch.weightOutKg != null ? fmtKg(batch.weightOutKg) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Moisture</dt>
          <dd className="font-medium text-slate-800">
            {batch.moisturePercent != null ? `${batch.moisturePercent}%` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Weight loss</dt>
          <dd className="font-medium text-slate-800">
            {batch.weightLossKg != null && batch.weightLossPercent != null
              ? `${fmtKg(batch.weightLossKg)} (${batch.weightLossPercent}%)`
              : "—"}
          </dd>
        </div>
      </dl>

      {batch.status === "drying" && batch.dryingProgress != null ? (
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Drying progress</span>
            <span className="font-semibold text-amber-700">{batch.dryingProgress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
              style={{ width: `${batch.dryingProgress}%` }}
            />
          </div>
        </div>
      ) : (
        <BatchLifecycle activeStep={batch.lifecycleStep} />
      )}

      {adminSlot ? <div className="mt-4 border-t border-slate-100 pt-4">{adminSlot}</div> : null}
    </article>
  );
}
