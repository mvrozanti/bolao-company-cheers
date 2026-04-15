/**
 * Timezone utilities for consistent date handling across the app.
 * All match times are in America/Sao_Paulo timezone.
 */

const TZ = "America/Sao_Paulo";

/**
 * Convert a datetime-local input value (e.g. "2026-06-15T16:00")
 * to an ISO string that preserves the intended São Paulo time.
 * We format it with the correct offset so Supabase stores it accurately.
 */
export function localInputToTimestamptz(datetimeLocalValue: string): string {
  if (!datetimeLocalValue) return datetimeLocalValue;

  // Create a date object interpreting the input as São Paulo time
  // by using Intl to find the offset for that moment
  const parts = datetimeLocalValue.split("T");
  if (parts.length !== 2) return datetimeLocalValue;

  const [datePart, timePart] = parts;
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);

  // Create a temp date to determine the São Paulo offset at that moment
  // We use UTC to avoid browser timezone interference
  const tempUtc = new Date(Date.UTC(year, month - 1, day, hour, minute));

  // Get São Paulo formatted parts to determine offset
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "shortOffset",
  });

  const formatted = formatter.format(tempUtc);
  // Extract offset like "GMT-3" or "GMT-03:00"
  const offsetMatch = formatted.match(/GMT([+-]\d{1,2}(?::\d{2})?)/);

  let offsetStr = "-03:00"; // default São Paulo offset
  if (offsetMatch) {
    let raw = offsetMatch[1];
    // Normalize to ±HH:MM
    if (!raw.includes(":")) {
      const sign = raw[0];
      const hrs = raw.slice(1).padStart(2, "0");
      offsetStr = `${sign}${hrs}:00`;
    } else {
      const sign = raw[0];
      const [h, m] = raw.slice(1).split(":");
      offsetStr = `${sign}${h.padStart(2, "0")}:${m}`;
    }
  }

  // Return ISO-like string with the correct offset
  return `${datePart}T${timePart.length === 5 ? timePart + ":00" : timePart}${offsetStr}`;
}

/**
 * Convert a timestamptz string from the database to a datetime-local value
 * displayed in São Paulo time, for use in <input type="datetime-local">.
 */
export function timestamptzToLocalInput(isoString: string): string {
  if (!isoString) return "";

  const date = new Date(isoString);
  if (isNaN(date.getTime())) return "";

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  // en-CA gives YYYY-MM-DD format
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";

  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/**
 * Format a date for display, always in São Paulo timezone.
 */
export function formatMatchTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });
}

export function formatMatchDate(isoString: string, options?: Intl.DateTimeFormatOptions): string {
  return new Date(isoString).toLocaleDateString("pt-BR", {
    timeZone: TZ,
    ...options,
  });
}

export function formatMatchDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });
}
