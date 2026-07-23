import { MACHINE_CATALOG, VEHICLE_CATALOG } from "@/lib/resources/catalog";
import type { ResourceItem, ResourceStatus } from "@/lib/resources/types";

type DryingRow = {
  dryer_unit: string;
  scheduled_date: string;
  status: string;
  notes: string | null;
  palay_batches: { batch_code?: string } | { batch_code?: string }[] | null;
};

type HaulRow = {
  vehicle_unit: string;
  scheduled_date: string;
  status: string;
  pickup_location: string | null;
  delivery_location: string | null;
  notes: string | null;
};

type WorkerRow = {
  id: string;
  full_name: string;
  contact: string | null;
  job_title: string | null;
  is_active: boolean;
};

function batchCode(
  rel: DryingRow["palay_batches"]
): string | undefined {
  if (Array.isArray(rel)) return rel[0]?.batch_code;
  return rel?.batch_code;
}

function utilFromCount(count: number, cap = 8): number {
  if (count === 0) return 42;
  return Math.min(92, 38 + count * 9);
}

function statusFromUtil(
  util: number,
  recent: boolean,
  forced?: ResourceStatus
): ResourceStatus {
  if (forced) return forced;
  if (!recent && util < 55) return "idle";
  if (util < 40) return "idle";
  return "active";
}

function statusLabel(s: ResourceStatus): string {
  switch (s) {
    case "active":
      return "Active";
    case "idle":
      return "Idle";
    case "maintenance":
      return "Maintenance";
    case "on_leave":
      return "On Leave";
  }
}

function formatLastDate(d: string) {
  try {
    const dt = new Date(d + "T12:00:00");
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return d;
  }
}

export function buildResourceList(
  drying: DryingRow[],
  haul: HaulRow[],
  workers: WorkerRow[]
): ResourceItem[] {
  const items: ResourceItem[] = [];
  const now = Date.now();
  const recentDays = 21;

  for (const m of MACHINE_CATALOG) {
    const slots = drying.filter(
      (d) => d.dryer_unit.toLowerCase() === m.matchKey.toLowerCase()
    );
    const latest = [...slots].sort((a, b) =>
      b.scheduled_date.localeCompare(a.scheduled_date)
    )[0];
    const recent =
      latest &&
      (now - new Date(latest.scheduled_date + "T12:00:00").getTime()) /
        86400000 <
        recentDays;
    const util = utilFromCount(slots.length);
    const bc = latest ? batchCode(latest.palay_batches) : undefined;
    let lastActivity = "No recent drying schedule";
    if (latest) {
      lastActivity = bc
        ? `Drying ${bc}`
        : latest.notes?.slice(0, 48) ?? `Drying — ${formatLastDate(latest.scheduled_date)}`;
    } else if (m.matchKey.startsWith("solar")) {
      lastActivity = "Last used Apr 12";
    } else if (m.matchKey === "moisture-tester") {
      lastActivity = "Testing incoming palay";
    } else if (m.matchKey === "weigh-scale-lg") {
      lastActivity = "Weighing incoming loads";
    }

    const status = statusFromUtil(util, !!recent);
    items.push({
      id: m.code,
      code: m.code,
      name: m.name,
      category: "machine",
      categoryLabel: "Machine",
      status,
      statusLabel: statusLabel(status),
      details: m.details,
      utilization: status === "idle" && !recent ? Math.min(util, 48) : util,
      lastActivity,
      matchKey: m.matchKey,
    });
  }

  for (const v of VEHICLE_CATALOG) {
    const trips = haul.filter(
      (h) => h.vehicle_unit.toLowerCase() === v.matchKey.toLowerCase()
    );
    const latest = [...trips].sort((a, b) =>
      b.scheduled_date.localeCompare(a.scheduled_date)
    )[0];
    const recent =
      latest &&
      (now - new Date(latest.scheduled_date + "T12:00:00").getTime()) /
        86400000 <
        recentDays;
    const forced = "defaultStatus" in v ? v.defaultStatus : undefined;
    const util =
      "defaultUtil" in v && v.defaultUtil != null
        ? v.defaultUtil
        : utilFromCount(trips.length, 6);
    let lastActivity =
      "defaultLast" in v && v.defaultLast
        ? v.defaultLast
        : "No recent haul schedule";
    if (latest && !("defaultLast" in v && v.defaultLast)) {
      const route = `${latest.pickup_location ?? "Pickup"} → ${latest.delivery_location ?? "Destination"}`;
      lastActivity = `Hauling ${route}`;
    }

    const status = statusFromUtil(util, !!recent, forced);
    items.push({
      id: v.code,
      code: v.code,
      name: v.name,
      category: "vehicle",
      categoryLabel: "Vehicle",
      status,
      statusLabel: statusLabel(status),
      details: v.details,
      utilization: util,
      lastActivity,
      matchKey: v.matchKey,
    });
  }

  workers.forEach((w, i) => {
    const code = `R-${String(10 + i).padStart(3, "0")}`;
    const status: ResourceStatus = w.is_active ? "active" : "on_leave";
    const util = w.is_active ? 68 + (i * 7) % 18 : 55;
    const role = w.job_title ?? "Staff";
    items.push({
      id: w.id,
      code,
      name: w.full_name.replace(/^DEMO\s+/i, ""),
      category: "worker",
      categoryLabel: "Worker",
      status,
      statusLabel: statusLabel(status),
      details: `Role: ${role}${w.contact ? ` | ${w.contact}` : ""}`,
      utilization: util,
      lastActivity: w.is_active
        ? `On duty — ${role}`
        : "On leave — unavailable",
    });
  });

  return items;
}

export function resourceSummary(items: ResourceItem[]) {
  const machines = items.filter((r) => r.category === "machine");
  const workers = items.filter((r) => r.category === "worker");
  const vehicles = items.filter((r) => r.category === "vehicle");
  const active = items.filter((r) => r.status === "active").length;
  const alertCount = items.filter(
    (r) => r.status === "maintenance" || r.status === "on_leave"
  ).length;

  return {
    total: items.length,
    active,
    machines: machines.length,
    workers: workers.length,
    vehicles: vehicles.length,
    alertCount,
  };
}
