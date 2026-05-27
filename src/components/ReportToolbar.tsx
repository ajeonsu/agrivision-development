"use client";

import { Eye, Download } from "lucide-react";
import { buttonOutline, buttonPrimary } from "@/components/ui/classes";
import type { ReportModule } from "@/lib/reports/types";

function buildUrl(module: ReportModule | "overall", preview: boolean) {
  const year = new Date().getFullYear();
  const params = new URLSearchParams({
    module,
    year: String(year),
  });
  if (preview) params.set("disposition", "inline");
  return `/api/reports/pdf?${params.toString()}`;
}

async function fetchPdf(module: ReportModule | "overall", preview: boolean) {
  const res = await fetch(buildUrl(module, preview));
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    alert(body.error ?? "Could not generate PDF.");
    return null;
  }
  return res.blob();
}

export function ReportToolbar({
  module = "overall",
}: {
  module?: ReportModule | "overall";
}) {
  async function preview() {
    const blob = await fetchPdf(module, true);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function download() {
    const blob = await fetchPdf(module, false);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agrivision-${module}-report.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <button type="button" onClick={preview} className={buttonOutline}>
        <Eye className="h-4 w-4" />
        Preview report
      </button>
      <button type="button" onClick={download} className={buttonPrimary}>
        <Download className="h-4 w-4" />
        Download PDF
      </button>
    </>
  );
}
