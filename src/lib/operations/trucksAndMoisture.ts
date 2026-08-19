export type TruckPreset = {
  id: string;
  name: string;
  minBags: number;
  maxBags: number;
  description: string;
};

export const TRUCK_PRESETS: Record<string, TruckPreset> = {
  elf: {
    id: "elf",
    name: "Elf Truck",
    minBags: 120,
    maxBags: 150,
    description: "Capacity: 120 – 150 bags",
  },
  forward: {
    id: "forward",
    name: "Forward Truck",
    minBags: 250,
    maxBags: 250,
    description: "Capacity: ~250 bags",
  },
  ten_wheeler: {
    id: "ten_wheeler",
    name: "10-Wheeler Truck",
    minBags: 500,
    maxBags: 500,
    description: "Capacity: ~500 bags",
  },
};

/**
 * DRYER UNITS
 *
 * Mechanical Dryers: #1–#4 (separate machines)
 *
 * Solar Dryer: ONE physical pavement, 5,000 bags total capacity.
 * The pavement can be rented as:
 *   - Full    → single renter takes the whole 5,000-bag pavement
 *   - Half A  → renter takes the left half (2,500 bags)
 *   - Half B  → renter takes the right half (2,500 bags)
 *   Both Half A and Half B can be rented simultaneously by two different renters.
 */
export const DRYER_UNITS = {
  mechanical: [
    "Mechanical Dryer #1",
    "Mechanical Dryer #2",
    "Mechanical Dryer #3",
    "Mechanical Dryer #4",
  ],
  solar: [
    "Solar Dryer — Full (5,000 bags)",
    "Solar Dryer — Half A (2,500 bags)",
    "Solar Dryer — Half B (2,500 bags)",
  ],
} as const;

export const SOLAR_CAPACITY: Record<string, number> = {
  "Solar Dryer — Full (5,000 bags)":    5000,
  "Solar Dryer — Half A (2,500 bags)":  2500,
  "Solar Dryer — Half B (2,500 bags)":  2500,
};

/**
 * Calculates estimated drying duration based on a LEARNED rate from historical data.
 *
 * @param initialMC     - Moisture content before drying (%)
 * @param targetMC      - Target moisture content after drying (default 14%)
 * @param method        - "mechanical" | "solar"
 * @param learnedRate   - Moisture reduction per hour from historical data.
 *                        If null/0, we use conservative defaults ONLY as a fallback
 *                        and display a warning that data is insufficient.
 */
export function calculateDryingTimeEstimate(
  initialMC: number,
  targetMC: number = 14,
  method: "mechanical" | "solar" = "mechanical",
  learnedRate?: number | null
): {
  hoursNeeded: number;
  formattedText: string;
  moistureToDrop: number;
  isDataDriven: boolean;
  rateUsed: number;
} {
  const moistureToDrop = Math.max(0, initialMC - targetMC);

  if (moistureToDrop <= 0) {
    return {
      hoursNeeded: 0,
      formattedText: "Already dry (≤ 14% MC)",
      moistureToDrop: 0,
      isDataDriven: false,
      rateUsed: 0,
    };
  }

  // Determine whether we have enough historical data
  const isDataDriven = learnedRate != null && learnedRate > 0;

  // Conservative fallback defaults (only used when no historical data exists)
  const fallbackRate = method === "mechanical" ? 1.25 : 0.8;
  const rateUsed = isDataDriven ? learnedRate! : fallbackRate;

  const hoursNeeded = Math.round((moistureToDrop / rateUsed) * 10) / 10;
  const wholeHours = Math.floor(hoursNeeded);
  const minutes = Math.round((hoursNeeded - wholeHours) * 60);

  let timeText = `${hoursNeeded} hrs`;
  if (wholeHours > 0 && minutes > 0) {
    timeText = `${wholeHours} hr ${minutes} min`;
  } else if (wholeHours === 0 && minutes > 0) {
    timeText = `${minutes} min`;
  } else if (wholeHours > 0 && minutes === 0) {
    timeText = `${wholeHours} hr`;
  }

  const formattedText = isDataDriven
    ? `~${timeText} (based on ${method} history)`
    : `~${timeText} (estimated — not enough data yet)`;

  return {
    hoursNeeded,
    formattedText,
    moistureToDrop,
    isDataDriven,
    rateUsed,
  };
}

/**
 * Computes the learned moisture reduction rate per hour
 * from an array of completed drying logs.
 *
 * Logic:
 *   For each completed log that has: moisture_before, moisture_after, actual_hours
 *   rate = (moisture_before - moisture_after) / actual_hours
 *   Return the average rate across all valid logs.
 *
 * Returns null if there is insufficient data (< 3 records).
 */
export function computeLearnedDryingRate(
  logs: Array<{
    moisture_before: number;
    moisture_after: number | null;
    actual_hours: number | null;
    drying_method: "mechanical" | "solar";
  }>,
  method: "mechanical" | "solar"
): number | null {
  const validLogs = logs.filter(
    (l) =>
      l.drying_method === method &&
      l.moisture_after != null &&
      l.actual_hours != null &&
      l.actual_hours > 0 &&
      l.moisture_before > l.moisture_after!
  );

  if (validLogs.length < 3) return null; // need at least 3 data points

  const rates = validLogs.map(
    (l) => (l.moisture_before - l.moisture_after!) / l.actual_hours!
  );

  const average = rates.reduce((sum, r) => sum + r, 0) / rates.length;
  return Math.round(average * 1000) / 1000; // 3 decimal places
}
