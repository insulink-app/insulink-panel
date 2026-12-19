import { useTranslation } from "react-i18next";
import { CheckIcon } from "@/components/icons";
import { DATASET_IDS, type DatasetId } from "@/lib/export-datasets";
import { cn } from "@/lib/utils";

/**
 * The areas to export, one chip per dataset in the registry, under a "select
 * all" chip that fills or clears the whole selection. Each chip is a native
 * checkbox, so it tabs, toggles with space and announces its state.
 */
export function DatasetPicker({ selected, onChange }: { selected: DatasetId[]; onChange: (selected: DatasetId[]) => void }) {
  const { t } = useTranslation();
  const allSelected = selected.length === DATASET_IDS.length;
  const toggle = (id: DatasetId) => onChange(selected.includes(id) ? selected.filter((entry) => entry !== id) : [...selected, id]);

  return (
    <fieldset>
      <legend className="sr-only">{t("export.data")}</legend>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Chip checked={allSelected} label={t("export.select_all")} onToggle={() => onChange(allSelected ? [] : DATASET_IDS)} bare />
        <span className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
          {t("export.selected_count", { n: selected.length, total: DATASET_IDS.length })}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {DATASET_IDS.map((id) => (
          <Chip key={id} checked={selected.includes(id)} label={t("export.data_" + id)} onToggle={() => toggle(id)} />
        ))}
      </div>
    </fieldset>
  );
}

/**
 * A checkbox drawn as a pill: tinted in the brand colour with a filled tick
 * when on, sunken and muted when off. `bare` drops the pill for the "select
 * all" control, so it reads as the list's header rather than one more area.
 */
function Chip({ checked, label, onToggle, bare }: { checked: boolean; label: string; onToggle: () => void; bare?: boolean }) {
  return (
    <label
      className={cn(
        "inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-full text-sm font-bold transition-colors select-none",
        "has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
        bare && "-ml-1 px-1 text-foreground",
        !bare && "border-[1.5px] pr-4 pl-3",
        !bare && checked && "border-brand/35 bg-brand/10 text-brand-text",
        !bare && !checked && "border-transparent bg-ground text-muted-foreground hover:text-foreground",
      )}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={onToggle} />
      <span
        aria-hidden
        className={cn(
          "grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]",
          checked ? "border-brand bg-brand text-primary-foreground" : "border-muted-foreground/45",
        )}
      >
        {checked && <CheckIcon className="size-3" weight="bold" />}
      </span>
      {label}
    </label>
  );
}
