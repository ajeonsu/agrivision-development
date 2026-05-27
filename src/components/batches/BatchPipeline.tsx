import { PIPELINE, pipelineCounts, type BatchRow } from "@/lib/batches/enrich";

export function BatchPipeline({ batches }: { batches: BatchRow[] }) {
  const counts = pipelineCounts(batches);

  return (
    <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {PIPELINE.map((stage) => (
        <div
          key={stage.key}
          className={`rounded-xl border px-4 py-4 text-center ${stage.card}`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{stage.label}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{counts[stage.key]}</p>
        </div>
      ))}
    </div>
  );
}
