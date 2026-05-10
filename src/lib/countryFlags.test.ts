import { describe, it, expect } from "vitest";
import { getCountryCode, getFlagUrl } from "./countryFlags";

describe("getCountryCode", () => {
  it("returns null for empty string", () => {
    expect(getCountryCode("")).toBeNull();
  });

  it("matches a Portuguese full name", () => {
    expect(getCountryCode("Brasil")).toBe("br");
  });

  it("matches an English full name", () => {
    expect(getCountryCode("Germany")).toBe("de");
  });

  it("matches an ISO-3 code (uppercase)", () => {
    expect(getCountryCode("ARG")).toBe("ar");
  });

  it("matches ISO-3 case-insensitively via uppercase normalization", () => {
    expect(getCountryCode("bra")).toBe("br");
  });

  it("returns ISO-2 unchanged when supplied directly", () => {
    expect(getCountryCode("fr")).toBe("fr");
  });

  it("supports UK home nation codes (gb-eng)", () => {
    expect(getCountryCode("Inglaterra")).toBe("gb-eng");
    expect(getCountryCode("ENG")).toBe("gb-eng");
  });

  it("falls back to case-insensitive name search", () => {
    expect(getCountryCode("brasil")).toBe("br");
  });

  it("returns null for completely unknown name", () => {
    expect(getCountryCode("Atlantis")).toBeNull();
  });

  it("trims whitespace", () => {
    expect(getCountryCode("  Brasil  ")).toBe("br");
  });
});

describe("getFlagUrl", () => {
  it("returns null for unknown team", () => {
    expect(getFlagUrl("Atlantis")).toBeNull();
  });

  it("returns a flagcdn URL for known team at default size", () => {
    expect(getFlagUrl("Brasil")).toBe("https://flagcdn.com/w80/br.png");
  });

  it("snaps requested size to nearest supported width", () => {
    expect(getFlagUrl("Brasil", 25)).toBe("https://flagcdn.com/w20/br.png");
    expect(getFlagUrl("Brasil", 50)).toBe("https://flagcdn.com/w40/br.png");
    expect(getFlagUrl("Brasil", 200)).toBe("https://flagcdn.com/w160/br.png");
    expect(getFlagUrl("Brasil", 1000)).toBe("https://flagcdn.com/w320/br.png");
  });
});
