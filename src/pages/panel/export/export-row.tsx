import type { ReactNode } from "react";

/**
 * One decision of the export card: its name in a left column (above on a
 * phone), its controls beside it, a hairline to the next row.
 */
export function ExportRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-6 gap-y-3 border-b border-divider py-6 sm:grid-cols-[132px_minmax(0,1fr)]">
      <h2 className="text-[15px] leading-9 font-extrabold">{label}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
