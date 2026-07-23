/** Static machines & vehicles; utilization/last activity filled from schedule data. */
export const MACHINE_CATALOG = [
  {
    code: "R-001",
    matchKey: "dryer-1",
    name: "Mechanical Dryer #1",
    details: "Capacity: 5,000 kg | Fuel: Diesel",
  },
  {
    code: "R-002",
    matchKey: "dryer-2",
    name: "Mechanical Dryer #2",
    details: "Capacity: 4,500 kg | Fuel: Diesel",
  },
  {
    code: "R-003",
    matchKey: "solar-pad-1",
    name: "Solar Drying Area A",
    details: "Capacity: 8,000 kg | Type: Solar",
  },
  {
    code: "R-004",
    matchKey: "solar-pad-2",
    name: "Solar Drying Area B",
    details: "Capacity: 6,500 kg | Type: Solar",
  },
  {
    code: "R-005",
    matchKey: "moisture-tester",
    name: "Moisture Tester",
    details: "Portable grain moisture meter",
  },
  {
    code: "R-006",
    matchKey: "weigh-scale-lg",
    name: "Weighing Scale (Large)",
    details: "Capacity: 10,000 kg | Platform scale",
  },
] as const;

export const VEHICLE_CATALOG = [
  {
    code: "R-007",
    matchKey: "truck-1",
    name: "Truck #1 (Isuzu Elf)",
    details: "Capacity: 6,000 kg | Plate: ABC-1234",
  },
  {
    code: "R-008",
    matchKey: "truck-2",
    name: "Truck #2 (Mitsubishi Canter)",
    details: "Capacity: 5,500 kg | Plate: DEF-5678",
  },
  {
    code: "R-009",
    matchKey: "multicab",
    name: "Multicab (Suzuki)",
    details: "Capacity: 1,200 kg | Plate: GHI-9012",
    defaultStatus: "maintenance" as const,
    defaultLast: "Engine repair — since Apr 10",
    defaultUtil: 35,
  },
] as const;
