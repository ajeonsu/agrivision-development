import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  fetchReportModuleData,
  resolveReportPeriod,
} from "@/lib/reports/fetch-module-data";
import { buildReportPdf, pdfFilename } from "@/lib/reports/generate-pdf";
import { isReportModule } from "@/lib/reports/types";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Restrict staff from accessing reports
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role === "staff") {
    return NextResponse.json({ error: "Forbidden — Reports are restricted to Owners and Admins." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const moduleParam = searchParams.get("module") ?? "overall";
  if (!isReportModule(moduleParam)) {
    return NextResponse.json({ error: "Invalid report module." }, { status: 400 });
  }

  const year = Number(searchParams.get("year") ?? new Date().getFullYear());
  const monthParam = searchParams.get("month");
  const month = monthParam ? Number(monthParam) : null;

  if (!Number.isFinite(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ error: "Invalid year." }, { status: 400 });
  }
  if (month != null && (month < 1 || month > 12)) {
    return NextResponse.json({ error: "Invalid month." }, { status: 400 });
  }

  const period = resolveReportPeriod(year, month);
  const data = await fetchReportModuleData(supabase, moduleParam, period);
  const pdfBuffer = buildReportPdf(moduleParam, period, data);
  const filename = pdfFilename(moduleParam, period);

  const disposition = searchParams.get("disposition");
  const inline = disposition === "inline";

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": inline
        ? `inline; filename="${filename}"`
        : `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
