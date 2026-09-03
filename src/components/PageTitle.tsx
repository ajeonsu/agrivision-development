import type { ReactNode } from "react";
import { ReportToolbar } from "@/components/ReportToolbar";
import type { ReportModule } from "@/lib/reports/types";

export function PageTitle({
  title,
  description,
  reportModule,
  action,
}: {
  title: string;
  description?: string;
  reportModule?: ReportModule | "overall";
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {reportModule ? <ReportToolbar module={reportModule} /> : null}
        {action}
      </div>
    </div>
  );
}
