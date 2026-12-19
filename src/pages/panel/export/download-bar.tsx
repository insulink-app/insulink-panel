import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download } from "@/components/icons";
import { Spinner } from "@/components/ui/spinner";
import { fetchDataset, type DatasetId } from "@/lib/export-datasets";
import { isRangeValid, type ExportRange } from "@/lib/export-range";
import { formatNumber } from "@/lib/format";
import { NothingToExport, exportBytes, runExport, type FormatId } from "./run-export";

/** Bytes as KB or MB. */
function fileSize(bytes: number) {
  return bytes >= 1_000_000 ? `${formatNumber(bytes / 1_000_000, 1)} MB` : `${formatNumber(Math.max(1, Math.round(bytes / 1000)))} KB`;
}

/**
 * The card's last row: about how much the download will hold, in one line, and
 * the download button. The line turns into the reason when there is nothing to
 * download yet.
 */
export function DownloadBar({ formatId, ids, range }: { formatId: FormatId; ids: DatasetId[]; range: ExportRange }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const rangeValid = isRangeValid(range);
  const previews = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["export-preview", id, range.from, range.to],
      queryFn: () => fetchDataset(id, range),
      enabled: rangeValid,
    })),
  });
  const failed = previews.some((query) => query.isError);
  const loaded = previews.every((query) => query.data !== undefined);
  const rowsById = Object.fromEntries(ids.map((id, index) => [id, previews[index]?.data ?? []])) as Partial<Record<DatasetId, object[]>>;
  const entries = Object.values(rowsById).reduce((sum, list) => sum + (list?.length ?? 0), 0);

  const download = async () => {
    setBusy(true);
    try {
      await runExport(formatId, ids, range);
      toast.success(t("export.done"));
    } catch (error) {
      const nothing = error instanceof NothingToExport;
      toast[nothing ? "info" : "error"](t(nothing ? "export.empty" : "export.failed"));
    } finally {
      setBusy(false);
    }
  };

  const estimate = () => {
    if (ids.length === 0) {
      return t("export.none_selected");
    }
    if (!rangeValid || failed) {
      return null;
    }
    if (!loaded) {
      return (
        <>
          <Spinner className="size-4" />
          {t("export.estimating")}
        </>
      );
    }
    return t("export.estimate", { entries: formatNumber(entries), size: fileSize(exportBytes(formatId, rowsById)) });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-6">
      <p className="flex min-h-5 items-center gap-2 text-sm text-muted-foreground tabular-nums" aria-live="polite">
        {estimate()}
      </p>
      <button
        type="button"
        onClick={download}
        disabled={busy || ids.length === 0 || !rangeValid}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 text-[15px] font-extrabold text-primary-foreground transition-opacity outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 sm:w-auto"
      >
        {busy ? <Spinner className="size-4" /> : <Download className="size-4" aria-hidden />}
        {busy ? t("export.working") : t("export.download")}
      </button>
    </div>
  );
}
