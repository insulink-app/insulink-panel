// Self-check for reading the bolus factor schedules the way the app does — run
// with `npx tsx src/lib/factor-schedule.check.ts`.
import assert from "node:assert/strict";
import { CARB_KEYS, decodeSchedule, factorAt, flatEntries, resolveSchedule } from "./factor-schedule";

const morning = Array.from({ length: 24 }, (_, hour) => (hour >= 6 && hour < 11 ? 8 : 15));

// A single value with no schedule is that value all day (the migration).
assert.deepEqual(resolveSchedule({ bolus_carb_factor: 12 }, CARB_KEYS, 15), Array(24).fill(12));
// Nothing stored is the default.
assert.equal(factorAt({}, CARB_KEYS, 15), 15);
// A schedule wins over the average under the single key.
const shaped = { bolus_carb_factor: 14, bolus_carb_schedule: JSON.stringify(morning) };
assert.equal(factorAt(shaped, CARB_KEYS, 15, new Date(2026, 0, 1, 7)), 8);
assert.equal(factorAt(shaped, CARB_KEYS, 15, new Date(2026, 0, 1, 19)), 15);
// A flat schedule takes a newer single value written by an older client.
const stale = { ...flatEntries(CARB_KEYS, 15), bolus_carb_factor: 12 };
assert.equal(factorAt(stale, CARB_KEYS, 15), 12);
// Broken or partial schedules are refused.
assert.equal(decodeSchedule("[1,2]"), undefined);
assert.equal(decodeSchedule("nope"), undefined);
// The flat entries round-trip.
assert.deepEqual(resolveSchedule(flatEntries(CARB_KEYS, 9), CARB_KEYS, 15), Array(24).fill(9));

console.log("factor-schedule: ok");
