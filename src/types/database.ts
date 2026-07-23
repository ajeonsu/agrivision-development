export type UserRole = "super_admin" | "staff" | "business_management";

export type DryingMethod = "mechanical" | "solar";

export type DryingStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "cancelled";

export type BatchStatus =
  | "procurement"
  | "drying"
  | "storage"
  | "selling"
  | "sold";

export type CostCategory =
  | "labor"
  | "diesel"
  | "maintenance"
  | "transportation"
  | "electric";

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
};

export type PalayBatch = {
  id: string;
  batch_code: string;
  season: string | null;
  variety: string | null;
  status: BatchStatus;
  notes: string | null;
  created_at: string;
};

export type Procurement = {
  id: string;
  batch_id: string | null;
  farmer_name: string;
  farmer_contact: string | null;
  agent_name: string | null;
  variety: string;
  weight_kg: number;
  moisture_percent: number | null;
  price_per_kg: number;
  total_amount: number;
  season: string | null;
  procured_at: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type DryingSchedule = {
  id: string;
  batch_id: string | null;
  scheduled_date: string;
  time_slot_start: string;
  time_slot_end: string;
  drying_method: DryingMethod;
  dryer_unit: string;
  status: DryingStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type Transaction = {
  id: string;
  batch_id: string | null;
  transaction_type: "drying" | "sale" | "haul";
  drying_method: DryingMethod | null;
  bags: number | null;
  weight_kg: number | null;
  moisture_before: number | null;
  moisture_after: number | null;
  drying_cost: number | null;
  buyer_name: string | null;
  buyer_contact: string | null;
  unit_price: number | null;
  sale_amount: number | null;
  haul_route: string | null;
  haul_cost: number | null;
  season: string | null;
  transaction_date: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type OperationalCost = {
  id: string;
  category: CostCategory;
  amount: number;
  description: string | null;
  cost_date: string;
  batch_id: string | null;
  worker_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type Worker = {
  id: string;
  full_name: string;
  contact: string | null;
  job_title: string | null;
  is_active: boolean;
  created_at: string;
};
