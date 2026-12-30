import type { EventEntry } from "@/api/services/event-service";

// An event's `data` is the number alone ("62"), the detail alone
// ("occlusion"), both as "value;detail" ("150;60"), or empty: the inverse of
// the app's EventSync.encodeData. Every type and what it carries is listed in
// the app's docs/EVENTS.md. Of a detail that carries facts only the slug is
// returned (see slugOf).
export function eventParts(entry: EventEntry): { value: number | null; detail: string | null } {
  if (!entry.data) {
    return { value: null, detail: null };
  }
  const split = entry.data.indexOf(";");
  if (split >= 0) {
    const value = Number(entry.data.slice(0, split));
    return { value: Number.isFinite(value) ? value : null, detail: slugOf(entry.data.slice(split + 1)) };
  }
  const number = Number(entry.data);
  return Number.isFinite(number) ? { value: number, detail: null } : { value: null, detail: slugOf(entry.data) };
}

// A detail may carry facts after its slug, the numbers the app decided on:
// "below_floor,glucose=96,trend=-0.4" (the app's EventFacts). A part with "="
// is a fact, the first part without one the slug. The facts stay in the raw
// `data`, which the export hands out as it is.
function slugOf(detail: string): string | null {
  return detail.split(",").find((part) => part !== "" && !part.includes("=")) ?? null;
}

// Event types whose value is a glucose in mg/dL.
export const GLUCOSE_VALUE_TYPES = new Set(["forecast_low", "forecast_high", "sensor_stuck"]);

const UNIT_TYPES = new Set([
  "bolus_failed",
  "bolus_unconfirmed",
  "pod_reservoir_low",
  "pre_bolus_offered",
  "pre_bolus_unmatched",
]);
const MINUTE_TYPES = new Set(["pod_expiry_soon", "pod_unreachable", "sensor_expiry_soon", "eat_wait"]);
const REASON_TYPES = new Set([
  "pod_alarm",
  "loop_stopped",
  "loop_blocked",
  "loop_mode",
  "split_bolus_stopped",
  "silent_mode",
  "eat_now",
  "eat_wait_skipped",
]);
const COMMAND_TYPES = new Set(["pump_command_failed", "pump_command_unconfirmed"]);

export interface EventDetail {
  key: string;
  params: Record<string, string>;
}

// A translation key plus its parameters for the detail line of a non-glucose
// event, or null when it carries nothing to show. Units arrive in hundredths.
export function eventDetail(entry: EventEntry, formatUnits: (units: number) => string): EventDetail | null {
  const { value, detail } = eventParts(entry);
  if (UNIT_TYPES.has(entry.type) && value != null) {
    return { key: "events.detail_units", params: { units: formatUnits(value / 100) } };
  }
  if (MINUTE_TYPES.has(entry.type) && value != null) {
    return { key: "events.detail_minutes", params: { minutes: String(value) } };
  }
  if (REASON_TYPES.has(entry.type) && detail != null) {
    return { key: `events.reason.${entry.type}.${snakeCase(detail)}`, params: {} };
  }
  if (COMMAND_TYPES.has(entry.type) && detail != null) {
    return { key: `events.type_${detail}`, params: {} };
  }
  return pairedDetail(entry.type, value, detail, formatUnits);
}

// The types whose line takes both the number and the detail.
function pairedDetail(
  type: string,
  value: number | null,
  detail: string | null,
  formatUnits: (units: number) => string,
): EventDetail | null {
  if (value == null) {
    return null;
  }
  switch (type) {
    case "temp_basal_set":
      return { key: "events.detail_rate", params: { rate: formatUnits(value / 100), minutes: detail ?? "" } };
    case "meal_bolus_missing":
      return { key: "events.detail_meal", params: { carbs: detail ?? "", units: formatUnits(value / 100) } };
    case "eat_wait_ended":
      return { key: `events.reason.eat_wait_ended.${detail}`, params: { minutes: String(value) } };
    case "band_battery_low":
      return { key: "events.detail_percent", params: { percent: String(value) } };
    case "sensor_state":
      return { key: "events.detail_state", params: { code: `0x${value.toString(16)}` } };
    default:
      return null;
  }
}

// The app names pod alarm kinds in camelCase (emptyReservoir); locale keys
// are snake_case.
function snakeCase(slug: string): string {
  return slug.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
