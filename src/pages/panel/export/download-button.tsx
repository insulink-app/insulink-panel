import { useTranslation } from "react-i18next";
import { CheckIcon, Download } from "@/components/icons";
import { cn } from "@/lib/utils";

export type DownloadPhase =
  | { name: "idle" }
  | { name: "working"; done: number; total: number }
  | { name: "done" };

/**
 * The download button, which is also where the export reports back: while it
 * collects, the button fills from the left by the areas that have arrived and
 * counts them; once the file is handed to the browser the fill is complete and
 * a check stands in for the arrow. No toast for success, the answer is on the
 * control that was pressed.
 */
export function DownloadButton({ phase, disabled, onClick }: { phase: DownloadPhase; disabled: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  const working = phase.name === "working";
  const share = working ? Math.max(0.06, phase.done / Math.max(1, phase.total)) : phase.name === "done" ? 1 : 0;
  const label = working
    ? t("export.progress", { done: phase.done, total: phase.total })
    : t(phase.name === "done" ? "export.done" : "export.download");
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || phase.name !== "idle"}
      aria-busy={working}
      className={cn(
        "relative mt-auto h-14 w-full overflow-hidden rounded-full bg-primary text-base font-extrabold text-primary-foreground transition-opacity",
        disabled && phase.name === "idle" && "opacity-50",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-full origin-left bg-primary-foreground/20 transition-transform duration-500 ease-out motion-reduce:transition-none",
          phase.name === "idle" && "duration-0",
        )}
        style={{ transform: `scaleX(${share})` }}
      />
      <span aria-live="polite" className="relative inline-flex items-center justify-center gap-2 tabular-nums">
        {phase.name === "done" ? (
          <CheckIcon className="size-4 animate-in zoom-in-50 duration-300 motion-reduce:animate-none" aria-hidden />
        ) : (
          <Download className={cn("size-4", working && "animate-bounce motion-reduce:animate-none")} aria-hidden />
        )}
        {label}
      </span>
    </button>
  );
}
