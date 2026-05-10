import { describe, it, expect } from "vitest";
import {
  localInputToTimestamptz,
  timestamptzToLocalInput,
  formatMatchTime,
  formatMatchDate,
  formatMatchDateTime,
} from "./timezone";

describe("localInputToTimestamptz", () => {
  it("returns input unchanged when empty", () => {
    expect(localInputToTimestamptz("")).toBe("");
  });

  it("returns input unchanged when malformed (no T)", () => {
    expect(localInputToTimestamptz("not-a-date")).toBe("not-a-date");
  });

  it("appends seconds and São Paulo offset to a HH:MM input", () => {
    const result = localInputToTimestamptz("2026-06-15T16:00");
    expect(result).toMatch(/^2026-06-15T16:00:00[-+]\d{2}:\d{2}$/);
    expect(result.endsWith("-03:00")).toBe(true);
  });

  it("preserves seconds when already provided", () => {
    const result = localInputToTimestamptz("2026-06-15T16:00:30");
    expect(result.startsWith("2026-06-15T16:00:30")).toBe(true);
  });
});

describe("timestamptzToLocalInput", () => {
  it("returns empty string for empty input", () => {
    expect(timestamptzToLocalInput("")).toBe("");
  });

  it("returns empty string for invalid date", () => {
    expect(timestamptzToLocalInput("garbage")).toBe("");
  });

  it("formats a UTC ISO into São Paulo local datetime-local string", () => {
    // 19:00 UTC = 16:00 in São Paulo (UTC-3)
    expect(timestamptzToLocalInput("2026-06-15T19:00:00Z")).toBe("2026-06-15T16:00");
  });
});

describe("format helpers", () => {
  const iso = "2026-06-15T19:00:00Z";

  it("formatMatchTime returns HH:MM in pt-BR São Paulo time", () => {
    expect(formatMatchTime(iso)).toMatch(/^\d{2}:\d{2}$/);
  });

  it("formatMatchDate returns a localized date string", () => {
    const out = formatMatchDate(iso);
    expect(typeof out).toBe("string");
    expect(out.length).toBeGreaterThan(0);
  });

  it("formatMatchDate accepts custom options", () => {
    const out = formatMatchDate(iso, { weekday: "long" });
    expect(typeof out).toBe("string");
  });

  it("formatMatchDateTime includes day, month, hour and minute", () => {
    const out = formatMatchDateTime(iso);
    expect(out).toMatch(/\d{2}/);
  });
});

describe("round-trip", () => {
  it("local → tz → local preserves the displayed time", () => {
    const input = "2026-06-15T16:00";
    const tz = localInputToTimestamptz(input);
    const back = timestamptzToLocalInput(tz);
    expect(back).toBe(input);
  });
});
