/**
 * Season utility for AgriVision
 * 
 * Philippine palay farming season logic:
 *   Wet Season  (Tag-ulan):  June  – November  (months 6–11)
 *   Dry Season  (Tag-araw):  December – May    (months 12–5)
 */

export type SeasonName = "Wet Season" | "Dry Season";

export interface Season {
  label: string;       // e.g. "2026 Wet Season"
  value: string;       // same — used as form value
  name: SeasonName;
  year: number;
}

/**
 * Returns the season for a given month (1-indexed) and year.
 * December is treated as the START of the next year's dry season
 * (e.g. December 2026 → "2026 Dry Season").
 */
export function getSeasonForDate(date: Date = new Date()): Season {
  const month = date.getMonth() + 1; // 1-based
  const year = date.getFullYear();

  const isWet = month >= 6 && month <= 11;
  const name: SeasonName = isWet ? "Wet Season" : "Dry Season";

  return {
    label: `${year} ${name}`,
    value: `${year} ${name}`,
    name,
    year,
  };
}

/**
 * Returns an ordered list of season options for the dropdown.
 * Includes: previous season, current season, next season.
 * This lets users log late entries or upcoming season records.
 */
export function getSeasonOptions(referenceDate: Date = new Date()): Season[] {
  const current = getSeasonForDate(referenceDate);

  // Calculate previous season
  const prevDate = new Date(referenceDate);
  prevDate.setMonth(prevDate.getMonth() - 6);
  const prev = getSeasonForDate(prevDate);

  // Calculate next season
  const nextDate = new Date(referenceDate);
  nextDate.setMonth(nextDate.getMonth() + 6);
  const next = getSeasonForDate(nextDate);

  // Deduplicate (avoid duplicates if same season appears in rolling window)
  const seen = new Set<string>();
  return [prev, current, next].filter((s) => {
    if (seen.has(s.value)) return false;
    seen.add(s.value);
    return true;
  });
}

/**
 * Returns the current season label (e.g. "2026 Wet Season").
 * Use as the default value for season form fields.
 */
export function getCurrentSeasonLabel(): string {
  return getSeasonForDate().label;
}

// src/lib/season.ts

/**
 * Auto-detects the season based on the month:
 * June - November = Wet Season
 * December - May = Dry Season
 */
export function getCurrentSeason(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed (0 = Jan, 5 = June, 10 = Nov, 11 = Dec)

  // Months 5 to 10 are June to November
  if (month >= 5 && month <= 10) {
    return `${year} Wet Season`;
  } else {
    // If month is December (11), it belongs to the upcoming year's Dry Season cycle
    const displayYear = month === 11 ? year + 1 : year;
    return `${displayYear} Dry Season`;
  }
}

export const SEASON_OPTIONS = [
  `${new Date().getFullYear()} Wet Season`,
  `${new Date().getFullYear()} Dry Season`,
  `${new Date().getFullYear() - 1} Wet Season`,
  `${new Date().getFullYear() - 1} Dry Season`,
];