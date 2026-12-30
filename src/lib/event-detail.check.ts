import assert from "node:assert/strict";
import { eventDetail, eventParts } from "./event-detail";

const at = 0;
const units = (value: number) => value.toFixed(2);

assert.deepEqual(eventParts({ type: "glucose_low", data: "62", time: at }), { value: 62, detail: null });
assert.deepEqual(eventParts({ type: "pod_alarm", data: "occlusion", time: at }), { value: null, detail: "occlusion" });
assert.deepEqual(eventParts({ type: "temp_basal_set", data: "150;60", time: at }), { value: 150, detail: "60" });
assert.deepEqual(eventParts({ type: "signal_loss", data: "", time: at }), { value: null, detail: null });

assert.deepEqual(eventDetail({ type: "bolus_failed", data: "235", time: at }, units), {
  key: "events.detail_units",
  params: { units: "2.35" },
});
assert.deepEqual(eventDetail({ type: "temp_basal_set", data: "150;60", time: at }, units), {
  key: "events.detail_rate",
  params: { rate: "1.50", minutes: "60" },
});
assert.equal(eventDetail({ type: "pod_alarm", data: "emptyReservoir", time: at }, units)?.key, "events.reason.pod_alarm.empty_reservoir");
assert.equal(eventDetail({ type: "pump_command_failed", data: "delivery_suspended", time: at }, units)?.key, "events.type_delivery_suspended");
assert.equal(eventDetail({ type: "new_sensor", data: "", time: at }, units), null);

// A detail with facts shows by its slug, and one that is facts only shows none.
assert.deepEqual(eventParts({ type: "eat_now", data: "4;early,glucose=96,trend=-1.4,meal=7", time: at }), {
  value: 4,
  detail: "early",
});
assert.deepEqual(eventParts({ type: "eat_wait", data: "9;glucose=120,trend=0.0,meal=7", time: at }), {
  value: 9,
  detail: null,
});
assert.equal(
  eventDetail({ type: "eat_wait_skipped", data: "below_floor,glucose=90,carbs=50", time: at }, units)?.key,
  "events.reason.eat_wait_skipped.below_floor",
);
assert.deepEqual(eventDetail({ type: "eat_wait_ended", data: "12;eating,meal=7", time: at }, units), {
  key: "events.reason.eat_wait_ended.eating",
  params: { minutes: "12" },
});
assert.deepEqual(eventDetail({ type: "eat_wait", data: "9;glucose=120,meal=7", time: at }, units), {
  key: "events.detail_minutes",
  params: { minutes: "9" },
});

console.log("event detail: ok");
