export type ResourceCategory = "machine" | "worker" | "vehicle";

export type ResourceStatus = "active" | "idle" | "maintenance" | "on_leave";

export type ResourceItem = {
  id: string;
  code: string;
  name: string;
  category: ResourceCategory;
  categoryLabel: string;
  status: ResourceStatus;
  statusLabel: string;
  details: string;
  utilization: number;
  lastActivity: string;
  matchKey?: string;
};
