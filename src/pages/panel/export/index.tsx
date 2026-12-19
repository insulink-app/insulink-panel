import { useState } from "react";
import { useTranslation } from "react-i18next";
import PanelPage from "@/layouts/panel";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { DATASET_IDS, TIMELESS_IDS, type DatasetId } from "@/lib/export-datasets";
import { isRangeValid, type ExportRange } from "@/lib/export-range";
import { CLARITY_IDS, FORMAT_IDS, type FormatId } from "./run-export";
import { DatasetPicker } from "./dataset-picker";
import { DownloadBar } from "./download-bar";
import { ExportRow } from "./export-row";
import { RangePicker } from "./range-picker";

/**
 * Export: one card that opens on a full backup (JSON, all time, every area) and
 * reads top to bottom as format, time range, data, download. Each row only
 * shows what its current choice needs.
 */
export default function ExportPage() {
  const { t } = useTranslation();
  const [formatId, setFormatId] = useState<FormatId>("json");
  const [selected, setSelected] = useState<DatasetId[]>(DATASET_IDS);
  const [range, setRange] = useState<ExportRange>({});
  const fixedAreas = formatId === "clarity";
  const ids = fixedAreas ? CLARITY_IDS : selected;
  const narrowed = Boolean(range.from || range.to);
  const timelessPicked = !fixedAreas && selected.some((id) => TIMELESS_IDS.includes(id));

  return (
    <PanelPage title={t("export.title")}>
      <PageHeader title={t("export.title")} />
      <Card className="max-w-[920px] gap-0 px-5 py-1 sm:px-7">
        <ExportRow label={t("export.format")}>
          <Segmented
            label={t("export.format")}
            value={formatId}
            onChange={setFormatId}
            options={FORMAT_IDS.map((id) => ({ value: id, label: t("export.format_" + id) }))}
          />
          <p className="mt-2.5 text-sm text-muted-foreground">{t("export.format_" + formatId + "_short")}</p>
        </ExportRow>

        <ExportRow label={t("export.range")}>
          <RangePicker range={range} onChange={setRange} />
          {!isRangeValid(range) && (
            <p role="alert" className="mt-2.5 text-sm text-destructive">
              {t("export.range_invalid")}
            </p>
          )}
          {narrowed && timelessPicked && <p className="mt-2.5 text-sm text-muted-foreground">{t("export.range_timeless")}</p>}
        </ExportRow>

        <ExportRow label={t("export.data")}>
          {fixedAreas ? (
            <p className="text-sm text-muted-foreground sm:pt-1">{t("export.clarity_reason")}</p>
          ) : (
            <DatasetPicker selected={selected} onChange={setSelected} />
          )}
        </ExportRow>

        <DownloadBar formatId={formatId} ids={ids} range={range} />
      </Card>
    </PanelPage>
  );
}
