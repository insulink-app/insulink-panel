import { useState } from "react";
import { useTranslation } from "react-i18next";
import { format, subDays } from "date-fns";
import { Segmented } from "@/components/segmented";
import type { ExportRange } from "@/lib/export-range";

const ALL_TIME = 0;
const CUSTOM = -1;
const QUICK_DAYS = [ALL_TIME, 7, 30, 90, CUSTOM] as const;
type QuickDays = (typeof QUICK_DAYS)[number];

/** The range that ends today and holds `days` whole days. */
function lastDays(days: number): ExportRange {
  return { from: format(subDays(new Date(), days - 1), "yyyy-MM-dd") };
}

/**
 * The time range as quick picks. The two date fields only appear for "Custom",
 * and start from the range that was picked before, so narrowing a quick pick
 * does not mean typing it in again.
 */
export function RangePicker({ range, onChange }: { range: ExportRange; onChange: (range: ExportRange) => void }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<QuickDays>(ALL_TIME);
  const labelOf = (days: QuickDays) => {
    if (days === ALL_TIME) {
      return t("export.range_all");
    }
    return days === CUSTOM ? t("export.range_custom") : t("common.range_days", { n: days });
  };
  const pick = (days: QuickDays) => {
    setPicked(days);
    if (days === ALL_TIME) {
      onChange({});
    } else if (days !== CUSTOM) {
      onChange(lastDays(days));
    }
  };

  return (
    <>
      <Segmented
        label={t("export.range")}
        value={picked}
        onChange={pick}
        options={QUICK_DAYS.map((days) => ({ value: days, label: labelOf(days) }))}
      />
      {picked === CUSTOM && (
        <div className="mt-3 flex flex-wrap gap-3">
          <DateField label={t("export.range_from")} value={range.from} max={range.to} onChange={(from) => onChange({ ...range, from })} />
          <DateField label={t("export.range_to")} value={range.to} min={range.from} onChange={(to) => onChange({ ...range, to })} />
        </div>
      )}
    </>
  );
}

function DateField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value?: string;
  min?: string;
  max?: string;
  onChange: (value?: string) => void;
}) {
  return (
    <label className="min-w-[160px] flex-1 sm:max-w-[220px]">
      <span className="mb-1.5 block text-[13px] font-bold text-muted-foreground">{label}</span>
      <span className="flex h-11 items-center rounded-2xl border-[1.5px] border-transparent bg-ground px-4 focus-within:border-brand">
        <input
          type="date"
          value={value ?? ""}
          min={min}
          max={max}
          onChange={(event) => onChange(event.target.value || undefined)}
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] font-bold shadow-none outline-none focus:ring-0 dark:[color-scheme:dark]"
        />
      </span>
    </label>
  );
}
