export type UserRole = "super_admin" | "staff" | "business_management";

export type DryingMethod = "mechanical" | "solar";

export type SolarSlot = "full" | "half_a" | "half_b";

export type MechanicalDryerUnit =
  | "Mechanical Dryer #1"
  | "Mechanical Dryer #2"
  | "Mechanical Dryer #3"
  | "Mechanical Dryer #4";

export type SolarDryerUnit =
  | "Solar Dryer — Full (5,000 bags)"
  | "Solar Dryer — Half A (2,500 bags)"
  | "Solar Dryer — Half B (2,500 bags)";

export type DryerUnit = MechanicalDryerUnit | SolarDryerUnit | string;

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

export type TruckType = "elf" | "forward" | "ten_wheeler" | "custom";

export type ResourceStatus = "active" | "under_maintenance" | "inactive" | "on_leave";

export type MaintenanceResourceType = "machine" | "worker" | "truck";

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
  truck_plate: string | null;
  bags: number | null;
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
  is_sold?: boolean;
};

export type DryingSchedule = {
  id: string;
  batch_id: string | null;
  scheduled_date: string;
  time_slot_start: string;
  time_slot_end: string;
  drying_method: DryingMethod;
  dryer_unit: DryerUnit;
  renter_name: string | null;
  solar_slot: SolarSlot | null;
  moisture_before: number | null;
  moisture_after: number | null;
  status: DryingStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type DryingLog = {
  id: string;
  dryer_unit: string;
  drying_method: DryingMethod;
  renter_name: string;
  solar_slot: SolarSlot | null;
  bags_count: number | null;
  moisture_before: number;
  moisture_after: number | null;
  time_start: string;
  time_end: string | null;
  log_date: string;
  actual_hours: number | null;
  status: DryingStatus;
  notes: string | null;
  schedule_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type BusinessTruck = {
  id: string;
  plate_number: string;
  truck_name: string;
  truck_type: TruckType;
  capacity_bags: number | null;
  is_active: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type MaintenanceLog = {
  id: string;
  resource_type: MaintenanceResourceType;
  resource_ref: string;
  resource_name: string;
  maintenance_date: string;
  description: string;
  cost: number;
  status_before: ResourceStatus | null;
  status_after: ResourceStatus | null;
  performed_by: string | null;
  cost_entry_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type ProcessExpenses = {
  move_ng_tao: number;
  drying_fee: number;
  food_expense: number;
  trucking_expense: number;
  diesel_expense: number;
  driver_fee: number;
  other_expenses: number;
};

export type Transaction = {
  id: string;
  batch_id: string | null;
  buying_id: string | null;
  truck_plate: string | null;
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
  // Process expenses breakdown
  move_ng_tao?: number | null;
  drying_fee?: number | null;
  food_expense?: number | null;
  trucking_expense?: number | null;
  diesel_expense?: number | null;
  driver_fee?: number | null;
  other_expenses?: number | null;
  total_expenses?: number | null;
  net_profit?: number | null;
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
  status: ResourceStatus;
  created_at: string;
};
