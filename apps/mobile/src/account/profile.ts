/** Same rule as the server: trimmed, single-spaced, no control characters, 1-80 characters. */
export function normalizeDisplayName(value: string): string | null {
  const name = value.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  return name && name.length <= 80 ? name : null;
}
