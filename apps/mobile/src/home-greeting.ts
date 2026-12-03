/**
 * Personal home greeting: the time of day and place come from the visitor's own device
 * (its clock and time zone), and the name from the signed-in account. No location permission is used.
 */
export type DayPart = "morning" | "afternoon" | "evening";

export function dayPartFor(date: Date): DayPart {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  return "evening";
}

/** "LIBIN" / "libin" → "Libin": first letter capital, the rest small. */
export function capitalizeName(value: string): string {
  const lower = value.toLocaleLowerCase();
  return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
}

/** First name from the display name, else from the email name, else null; always first-letter capital. */
export function firstNameFor(user: { displayName: string | null; email: string | null } | null): string | null {
  const fromName = user?.displayName?.trim().split(/\s+/)[0];
  if (fromName) return capitalizeName(fromName);
  const fromEmail = user?.email?.split("@")[0]?.split(/[._\-+0-9]+/).find(Boolean);
  return fromEmail ? capitalizeName(fromEmail) : null;
}

/** Browsers still report some zones under older city names. */
const CURRENT_CITY_NAMES: Record<string, string> = {
  Calcutta: "Kolkata", Saigon: "Ho Chi Minh City", Katmandu: "Kathmandu", Rangoon: "Yangon",
  Kiev: "Kyiv", "Ulan Bator": "Ulaanbaatar", Godthab: "Nuuk", Thimbu: "Thimphu", Dacca: "Dhaka",
};

/** "Asia/Dubai" → "Dubai", "America/Argentina/Buenos_Aires" → "Buenos Aires"; UTC-style zones → null. */
export function placeForTimeZone(timeZone: string | undefined): string | null {
  if (!timeZone || !timeZone.includes("/") || /^(Etc|UTC|GMT)\b/i.test(timeZone)) return null;
  const city = timeZone.split("/").at(-1)?.replace(/_/g, " ").trim();
  return city ? (CURRENT_CITY_NAMES[city] ?? city) : null;
}

export function greetingTitle(date: Date, name: string | null): string {
  const greeting = `Good ${dayPartFor(date)}`;
  return name ? `${greeting}, ${name}.` : `${greeting}.`;
}

/** e.g. "Thursday, 3 December · 3:15 PM · Dubai" in the visitor's own language and time zone. */
export function localMomentLabel(date: Date, timeZone?: string, locale?: string): string {
  const day = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone }).format(date);
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(date);
  const place = placeForTimeZone(timeZone);
  return [day, time, place].filter(Boolean).join(" · ");
}
