import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ReportModuleData } from "@/lib/reports/fetch-module-data";
import {
  REPORT_MODULE_LABELS,
  type ReportModule,
  type ReportPeriod,
} from "@/lib/reports/types";

function peso(n: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(n);
}

function fmtTime(t: string | null | undefined) {
  if (!t) return "—";
  return t.slice(0, 5);
}

function addHeader(doc: jsPDF, title: string, period: ReportPeriod) {
  doc.setFontSize(16);
  doc.setTextColor(6, 95, 70);
  doc.text("AgriVision", 14, 18);
  doc.setFontSize(12);
  doc.setTextColor(40, 40, 40);
  doc.text(title, 14, 28);
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text(`Period: ${period.label} (${period.start} to ${period.end})`, 14, 35);
  doc.text(`Generated: ${new Date().toLocaleString("en-PH")}`, 14, 41);
  doc.setDrawColor(6, 95, 70);
  doc.line(14, 44, 196, 44);
}

export function buildReportPdf(
  module: ReportModule,
  period: ReportPeriod,
  data: ReportModuleData
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const title = REPORT_MODULE_LABELS[module];
  addHeader(doc, title, period);

  let startY = 50;

  if (data.kind === "overall") {
    const s = data.summary;
    autoTable(doc, {
      startY,
      head: [["Metric", "Value"]],
      body: [
        ["Palay Buying records", String(s.procurement.count)],
        ["Palay Buying volume (kg)", s.procurement.total_kg.toLocaleString()],
        ["Palay Buying spend", peso(s.procurement.total_spend)],
        ["Drying transactions", String(s.drying.count)],
        ["Drying costs", peso(s.drying.total_drying_cost)],
        ["Palay Selling transactions", String(s.sales.count)],
        ["Palay Selling revenue", peso(s.sales.total_revenue)],
        ["Operational costs", peso(s.operational_costs.total)],
        ["Net estimate", peso(s.net_estimate)],
      ],
      theme: "grid",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 9 },
    });
    startY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? startY;
    startY += 10;

    const categories = Object.entries(s.operational_costs.by_category);
    if (categories.length) {
      doc.setFontSize(11);
      doc.text("Operational costs by category", 14, startY);
      autoTable(doc, {
        startY: startY + 4,
        head: [["Category", "Amount"]],
        body: categories.map(([cat, amt]) => [cat, peso(amt)]),
        theme: "striped",
        headStyles: { fillColor: [6, 95, 70] },
        styles: { fontSize: 9 },
      });
    }
  } else if (data.kind === "procurement") {
    autoTable(doc, {
      startY,
      head: [
        ["Date", "Farmer", "Variety", "Plate", "Bags", "Weight (kg)", "Moisture %", "Price/kg", "Total", "Season"],
      ],
      body: (data.rows as any[]).map((r) => [
        r.procured_at,
        r.farmer_name,
        r.variety,
        r.truck_plate ?? "—",
        r.bags != null ? Number(r.bags).toLocaleString() : "—",
        Number(r.weight_kg).toLocaleString(),
        r.moisture_percent != null ? String(r.moisture_percent) : "—",
        peso(Number(r.price_per_kg)),
        peso(Number(r.total_amount)),
        r.season ?? "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 7 },
    });
  } else if (data.kind === "drying_schedules") {
    autoTable(doc, {
      startY,
      head: [["Date", "Start", "End", "Method", "Dryer unit", "Status"]],
      body: data.rows.map((r) => [
        r.scheduled_date,
        fmtTime(r.time_slot_start),
        fmtTime(r.time_slot_end),
        r.drying_method,
        r.dryer_unit,
        r.status,
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  } else if (data.kind === "drying_transactions") {
    autoTable(doc, {
      startY,
      head: [
        ["Date", "Method", "Bags", "Kg", "Moisture before", "Moisture after", "Cost"],
      ],
      body: data.rows.map((r) => [
        r.transaction_date,
        r.drying_method ?? "—",
        r.bags != null ? String(r.bags) : "—",
        r.weight_kg != null ? String(r.weight_kg) : "—",
        r.moisture_before != null ? String(r.moisture_before) : "—",
        r.moisture_after != null ? String(r.moisture_after) : "—",
        r.drying_cost != null ? peso(Number(r.drying_cost)) : "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  } else if (data.kind === "batches") {
    autoTable(doc, {
      startY,
      head: [["Batch code", "Season", "Variety", "Status", "Created"]],
      body: data.rows.map((r) => [
        r.batch_code,
        r.season ?? "—",
        r.variety ?? "—",
        r.status,
        r.created_at?.slice(0, 10) ?? "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  } else if (data.kind === "operational_costs") {
    const total = data.rows.reduce((a, r) => a + Number(r.amount), 0);
    doc.setFontSize(10);
    doc.text(`Total: ${peso(total)}`, 14, startY);
    startY += 6;
    autoTable(doc, {
      startY,
      head: [["Date", "Category", "Amount", "Description"]],
      body: data.rows.map((r) => [
        r.cost_date,
        r.category,
        peso(Number(r.amount)),
        r.description ?? "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  } else if (data.kind === "workers") {
    doc.setFontSize(9);
    doc.text("Worker roster (all registered workers)", 14, startY);
    startY += 6;
    autoTable(doc, {
      startY,
      head: [["Name", "Contact", "Job title", "Active", "Registered"]],
      body: data.rows.map((r) => [
        r.full_name,
        r.contact ?? "—",
        r.job_title ?? "—",
        r.is_active ? "Yes" : "No",
        r.created_at?.slice(0, 10) ?? "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  } else if (data.kind === "hauling") {
    autoTable(doc, {
      startY,
      head: [["Date", "Start", "End", "Vehicle", "Pickup", "Delivery", "Status"]],
      body: data.rows.map((r) => [
        r.scheduled_date,
        fmtTime(r.time_slot_start),
        fmtTime(r.time_slot_end),
        r.vehicle_unit,
        r.pickup_location ?? "—",
        r.delivery_location ?? "—",
        r.status,
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 7 },
    });
  } else if (data.kind === "sales") {
    const total = (data.rows as any[]).reduce((a, r) => a + Number(r.sale_amount ?? 0), 0);
    doc.setFontSize(10);
    doc.text(`Total sales: ${peso(total)}`, 14, startY);
    startY += 6;
    autoTable(doc, {
      startY,
      head: [["Date", "Buyer", "Plate", "Bags", "Weight (kg)", "Unit price", "Amount", "Season"]],
      body: (data.rows as any[]).map((r) => [
        r.transaction_date,
        r.buyer_name ?? "—",
        r.truck_plate ?? "—",
        r.bags != null ? Number(r.bags).toLocaleString() : "—",
        r.weight_kg != null ? Number(r.weight_kg).toLocaleString() : "—",
        r.unit_price != null ? peso(Number(r.unit_price)) : "—",
        r.sale_amount != null ? peso(Number(r.sale_amount)) : "—",
        r.season ?? "—",
      ]),
      theme: "striped",
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8 },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `AgriVision — Palay Trading Operations — Page ${i} of ${pageCount}`,
      14,
      290
    );
  }

  return Buffer.from(doc.output("arraybuffer"));
}

export function pdfFilename(module: ReportModule, period: ReportPeriod) {
  const slug = module.replace(/_/g, "-");
  const range = period.month
    ? `${period.year}-${String(period.month).padStart(2, "0")}`
    : String(period.year);
  return `agrivision-${slug}-report-${range}.pdf`;
}
