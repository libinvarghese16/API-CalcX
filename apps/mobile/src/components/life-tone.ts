/**
 * Colour band for a remaining-life result: ≤ 5 yr red, > 5 to ≤ 10 yr orange.
 * Nothing is added for other values, open-ended life, or a 0 yr result that only
 * means no corrosion rate was found.
 */
export function lifeToneClass(years: number | null | undefined, corrosionRate?: number): string {
  if (typeof years !== "number" || !Number.isFinite(years)) return "";
  if (years === 0 && corrosionRate !== undefined && !(corrosionRate > 0)) return "";
  if (years <= 5) return " life-red";
  if (years <= 10) return " life-orange";
  return "";
}
