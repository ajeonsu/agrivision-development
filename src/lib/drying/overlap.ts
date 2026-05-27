export type TimeSlot = {
  scheduled_date: string;
  time_slot_start: string;
  time_slot_end: string;
  dryer_unit: string;
};

function toMinutes(time: string): number {
  const [h, m] = time.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

export function slotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  if (a.scheduled_date !== b.scheduled_date) return false;
  if (a.dryer_unit !== b.dryer_unit) return false;

  const aStart = toMinutes(a.time_slot_start);
  const aEnd = toMinutes(a.time_slot_end);
  const bStart = toMinutes(b.time_slot_start);
  const bEnd = toMinutes(b.time_slot_end);

  return aStart < bEnd && bStart < aEnd;
}

export function findScheduleConflict(
  incoming: TimeSlot,
  existing: TimeSlot[],
  excludeId?: string
): TimeSlot | null {
  for (const row of existing) {
    if (excludeId && "id" in row && (row as TimeSlot & { id: string }).id === excludeId) {
      continue;
    }
    if (slotsOverlap(incoming, row)) return row;
  }
  return null;
}
