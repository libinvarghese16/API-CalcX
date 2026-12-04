import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import type { UnitSystem } from "@api-calc-pro/calc-engine";

/** Names of the calculator Excel definitions exported by excel-download.ts. */
export type ExcelSpecName =
  | "tubeSpec" | "headerSpec" | "pressureDesignSpec" | "valveFittingsSpec" | "hydroTestSpec"
  | "flangeHydroTestSpec" | "pneumaticTestSpec" | "filletWeldSpec" | "tensionTestSpec" | "soilResistivitySpec"
  | `api510:${"cylindrical" | "spherical" | "ellipsoidal" | "torispherical" | "hemispherical" | "conical" | "flat-circular"}`
  | `api653:${"shell-course" | "nozzle" | "roof-plate" | "bottom-plate" | "annular-plate" | "other-4-3-2"}`;

interface RecordInfo { assetTag?: string; assetName?: string; title?: string }

/** "Download Excel" for the calculation on screen. The Excel code loads only when pressed. */
export function ExcelDownloadButton({ spec, label, snapshot, result, unitSystem, record, asOf, notify }: {
  spec: ExcelSpecName;
  /** Used in the file name, e.g. "API 570 Tube". */
  label: string;
  snapshot: unknown;
  result: unknown;
  unitSystem: UnitSystem;
  record?: RecordInfo | null;
  /** The date the app used for years in service (defaults to this month). */
  asOf?: { year: number; month: number };
  notify: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const module = await import("./excel-download.ts");
      const now = new Date();
      const equipment = [record?.assetTag, record?.assetName].filter(Boolean).join(" · ");
      const definition = spec.startsWith("api510:")
        ? module.API510_SPECS[spec.slice("api510:".length) as keyof typeof module.API510_SPECS]
        : spec.startsWith("api653:")
          ? module.API653_SPECS[spec.slice("api653:".length) as keyof typeof module.API653_SPECS]
          : module[spec as Exclude<ExcelSpecName, `api510:${string}` | `api653:${string}`>];
      await module.downloadSpecExcel(definition as Parameters<typeof module.downloadSpecExcel>[0], [{
        equipment,
        component: record?.title ?? "",
        date: now,
        asOf: asOf ?? { year: now.getFullYear(), month: now.getMonth() + 1 },
        snapshot,
        result,
      }], unitSystem, record?.title ? `Calculation: ${record.title}` : "Single calculation", `ApicalCX ${label} ${equipment || now.toISOString().slice(0, 10)}`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "The Excel file could not be created.");
    } finally {
      setBusy(false);
    }
  };
  return <button className="secondary-button" disabled={busy} onClick={() => void download()}><FileSpreadsheet size={16} /> {busy ? "Preparing…" : "Download Excel"}</button>;
}
