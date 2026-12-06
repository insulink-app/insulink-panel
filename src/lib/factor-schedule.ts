// The bolus factors as time-of-day schedules: the panel-side port of the app's
// factor_schedule.dart / factor_schedule_setting.dart (see the app's
// docs/FACTOR_SCHEDULE.md). Each factor is stored twice in the settings blob:
// the hourly schedule under `*_schedule` as a JSON *string* of 24 integers
// (index = hour of day), and the single value older readers know under the old
// key, as the rounded daily average.

const HOURS = 24;

export interface FactorKeys {
  single: "bolus_correction_factor" | "bolus_carb_factor";
  schedule: "bolus_correction_schedule" | "bolus_carb_schedule";
}

export const CORRECTION_KEYS: FactorKeys = {
  single: "bolus_correction_factor",
  schedule: "bolus_correction_schedule",
};

export const CARB_KEYS: FactorKeys = {
  single: "bolus_carb_factor",
  schedule: "bolus_carb_schedule",
};

/** The stored schedule, or undefined when it is missing or not 24 numbers. */
export function decodeSchedule(raw: unknown): number[] | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== HOURS || parsed.some((value) => typeof value !== "number")) {
      return undefined;
    }
    return parsed.map((value: number) => Math.round(value));
  } catch {
    return undefined;
  }
}

export function isFlat(schedule: number[]): boolean {
  return schedule.every((value) => value === schedule[0]);
}

/**
 * The schedule the app runs, read the way the app reads it: a missing schedule
 * is the single value all day, and a flat schedule whose single value differs
 * takes the single value (an older client edited only that).
 */
export function resolveSchedule(settings: Record<string, unknown>, keys: FactorKeys, fallback: number): number[] {
  const single = typeof settings[keys.single] === "number" ? (settings[keys.single] as number) : undefined;
  const schedule = decodeSchedule(settings[keys.schedule]);
  if (!schedule || (single !== undefined && isFlat(schedule) && schedule[0] !== single)) {
    return new Array<number>(HOURS).fill(single ?? fallback);
  }
  return schedule;
}

/** The factor in force at `moment`'s local hour. */
export function factorAt(settings: Record<string, unknown>, keys: FactorKeys, fallback: number, moment = new Date()): number {
  return resolveSchedule(settings, keys, fallback)[moment.getHours()];
}

/** Both keys for one value all day, as the app would store them. */
export function flatEntries(keys: FactorKeys, value: number): Record<string, unknown> {
  return {
    [keys.single]: value,
    [keys.schedule]: JSON.stringify(new Array<number>(HOURS).fill(value)),
  };
}
