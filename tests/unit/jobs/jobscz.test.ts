import { describe, it, expect } from "vitest";
import { parseCzechDate, searchUrl } from "@/lib/jobs/sources/jobscz";

describe("parseCzechDate", () => {
  const now = new Date(2026, 9, 13);

  it("parses day + Czech month name in the current year", () => {
    expect(parseCzechDate("22. září", now)).toEqual(new Date(2026, 8, 22));
    expect(parseCzechDate(" 1. října ", now)).toEqual(new Date(2026, 9, 1));
  });

  it("rolls future dates back a year", () => {
    expect(parseCzechDate("5. prosince", now)).toEqual(new Date(2025, 11, 5));
  });

  it("returns undefined for status words", () => {
    expect(parseCzechDate("Nové")).toBeUndefined();
    expect(parseCzechDate("")).toBeUndefined();
  });
});

describe("jobs.cz searchUrl", () => {
  it.each([
    ["Prague", "/prace/praha/"],
    ["Pilsen", "/prace/plzen/"],
    ["Plzeň", "/prace/plzen/"],
    ["České Budějovice", "/prace/ceske-budejovice/"],
    ["Praha 4", "/prace/praha-4/"],
    ["Kutná Hora", "/prace/kutna-hora/"],
    ["", "/prace/"],
  ])("turns the typed city %j into %s", (city, path) => {
    const url = new URL(searchUrl("react", city, 1));
    expect(url.pathname).toBe(path);
    expect(url.searchParams.get("q[]")).toBe("react");
  });
});
