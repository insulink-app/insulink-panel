import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { CardHeading } from "@/components/card-heading";
import { Stepper } from "@/components/stepper";
import { CARB_KEYS, CORRECTION_KEYS, type FactorKeys, factorAt, flatEntries, isFlat, resolveSchedule } from "@/lib/factor-schedule";
import { formatNumber } from "@/lib/format";
import { BasalStepChart } from "./basal/basal-step-chart";
import { SettingRow } from "./setting-row";
import type { SettingsFormApi } from "./use-settings-form";

const EXAMPLE_CARBS = 60;
const EXAMPLE_GLUCOSE = 220;

function factors(api: SettingsFormApi) {
  return {
    correction: factorAt(api.form, CORRECTION_KEYS, 35),
    carbs: factorAt(api.form, CARB_KEYS, 15),
    target: Math.round((api.number("glucose_target_low", 70) + api.number("glucose_target_high", 180)) / 2),
  };
}

interface FactorSpec {
  keys: FactorKeys;
  fallback: number;
  label: string;
  hint: string;
  min: number;
  max: number;
  unit: string;
}

/**
 * One bolus factor. The app keeps it as a time-of-day schedule; while that is
 * one value all day it is edited here like before (both stored keys move
 * together), and once it changes over the day it is shown read-only, because
 * the hourly editor lives in the app. The value in force now leads, with the
 * current hour marked on the day's curve, because that is the number a bolus
 * would be calculated with.
 */
function FactorRow({ api, spec }: { api: SettingsFormApi; spec: FactorSpec }) {
  const { t } = useTranslation();
  const schedule = resolveSchedule(api.form, spec.keys, spec.fallback);
  const nowHour = new Date().getHours();
  if (!isFlat(schedule)) {
    return (
      <SettingRow label={spec.label} hint={t("settings.factor_by_time", { low: Math.min(...schedule), high: Math.max(...schedule), unit: spec.unit })}>
        <div className="flex w-44 flex-col items-end gap-1">
          <b className="text-[15px] font-bold tabular-nums">
            {t("settings.factor_now", { value: schedule[nowHour], unit: spec.unit })}
          </b>
          <div className="w-full">
            <BasalStepChart rates={schedule} height={36} max={spec.max} selectedHour={nowHour} />
          </div>
        </div>
      </SettingRow>
    );
  }
  const setAllDay = (next: number) => {
    for (const [key, value] of Object.entries(flatEntries(spec.keys, next))) {
      api.set(key, value);
    }
  };
  return (
    <SettingRow label={spec.label} hint={spec.hint}>
      <Stepper value={schedule[0]} onChange={setAllDay} step={1} min={spec.min} max={spec.max} unit={spec.unit} label={spec.label} />
    </SettingRow>
  );
}

/**
 * The two factors the bolus calculator divides by, held to the app's own
 * editor bounds (`ProfileBolusState`): the app clamps anything outside them
 * when it reads the value, so a wider range here would only show a number the
 * phone never uses.
 */
export function BolusForm({ api }: { api: SettingsFormApi }) {
  const { t } = useTranslation();
  return (
    <>
      <FactorRow
        api={api}
        spec={{ keys: CORRECTION_KEYS, fallback: 35, label: t("settings.correction_factor"), hint: t("settings.correction_hint"), min: 10, max: 100, unit: "mg/dL" }}
      />
      <FactorRow
        api={api}
        spec={{ keys: CARB_KEYS, fallback: 15, label: t("settings.carb_factor"), hint: t("settings.carb_hint"), min: 5, max: 30, unit: t("settings.units.g") }}
      />
    </>
  );
}

/**
 * A worked example with the factors being edited: a 60 g meal and a correction
 * from 220 mg/dL down to the middle of the target range, which is where the
 * app's calculator aims.
 */
export function BolusExample({ api }: { api: SettingsFormApi }) {
  const { t } = useTranslation();
  const values = factors(api);
  const insulin = t("settings.units.insulin");
  const meal = EXAMPLE_CARBS / values.carbs;
  const correction = Math.max(0, EXAMPLE_GLUCOSE - values.target) / values.correction;
  const rows = [
    {
      label: t("settings.example_meal", { carbs: EXAMPLE_CARBS }),
      formula: `${EXAMPLE_CARBS} g ÷ ${values.carbs}`,
      units: meal,
    },
    {
      label: t("settings.example_correction", { from: EXAMPLE_GLUCOSE, to: values.target }),
      formula: `${EXAMPLE_GLUCOSE - values.target} ÷ ${values.correction}`,
      units: correction,
    },
    { label: t("settings.example_total"), units: meal + correction },
  ];
  return (
    <Card className="gap-0 p-6">
      <CardHeading title={t("settings.example")} />
      <p className="mt-1 text-sm text-muted-foreground">{t("settings.example_intro")}</p>
      <div className="mt-3 divide-y divide-divider border-t border-divider">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-4 py-4">
            <span className="flex-1 text-[15px]">{row.label}</span>
            {row.formula && <span className="text-[13px] whitespace-nowrap text-muted-foreground">{row.formula}</span>}
            <b className="w-[72px] text-right text-lg font-extrabold whitespace-nowrap text-teal">
              {formatNumber(row.units, 1)} {insulin}
            </b>
          </div>
        ))}
      </div>
      <p className="mt-auto rounded-2xl bg-ground px-4 py-3.5 text-[13px] text-muted-foreground">{t("settings.example_note")}</p>
    </Card>
  );
}
