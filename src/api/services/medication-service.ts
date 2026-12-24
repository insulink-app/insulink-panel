import client from "../client";

export interface MedicationIntake {
  medication_id: string;
  // The planned dose: its day (yyyy-MM-dd) and minute of that day, wall clock.
  day: string;
  minute: number;
  // When it was noted, epoch ms.
  at: number;
  skipped: boolean;
}

// /medication/find/ -> { success, medications: [...], intakes: [...] }. The
// app's medication plan and what was noted for each planned dose. Only the
// export reads it, so a medication is passed through untyped.
const find = () =>
  client.get<{
    success: boolean;
    medications?: Record<string, unknown>[];
    intakes?: MedicationIntake[];
  }>({ url: "/medication/find/" });

export default { find };
