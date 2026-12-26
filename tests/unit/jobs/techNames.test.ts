import { describe, it, expect } from "vitest";
import { lookupIntent } from "@/lib/queryIntent";
import { extractSkills, normalizeJob } from "@/lib/jobs/normalize";
import { scoreJob } from "@/lib/jobs/score";
import { mentionsQuery } from "@/lib/jobs/sources/ats";
import { titleMatches } from "@/lib/jobs/sources/match";
import type { SearchRequest } from "@/lib/jobs/sources/types";

const TITLES = [
  "React Developer", "C# Developer", "C Sharp Engineer", ".NET vývojář (C#)", "C++ Engineer", "Embedded C/C++ vývojář",
  "C Developer", "F# Developer", "ASP.NET Developer", "NET Developer", "Go Engineer", "Golang Developer",
  "Google Ads Specialist", "Accountant", "Java Developer", "JavaScript Developer",
];

const requestFor = (query: string) => ({ query, skillLevel: "Any", city: "", intent: lookupIntent(query) });

function scored(query: string, title: string, description = "We build things.") {
  const job = normalizeJob({ title, company: "Acme", location: "Praha", description, url: "https://example.com/1", source: "JOBSCZ" }, "CZ");
  return scoreJob(requestFor(query), job);
}

describe("searching for technologies whose names are symbols or single letters", () => {
  it.each([
    ["C#", ["C# Developer", "C Sharp Engineer", ".NET vývojář (C#)"]],
    ["c# developer", ["C# Developer", "C Sharp Engineer", ".NET vývojář (C#)"]],
    ["C++", ["C++ Engineer", "Embedded C/C++ vývojář"]],
    ["C", ["Embedded C/C++ vývojář", "C Developer"]],
    ["F#", ["F# Developer"]],
    [".NET developer", [".NET vývojář (C#)", "ASP.NET Developer", "NET Developer"]],
    ["Go", ["Go Engineer", "Golang Developer"]],
    ["Java", ["Java Developer"]],
    ["JavaScript", ["JavaScript Developer"]],
  ])("%j matches only its own titles", (query, expected) => {
    expect(TITLES.filter((title) => scored(query, title).features.title > 0)).toEqual(expected);
    expect(TITLES.filter((title) => titleMatches(title, requestFor(query)))).toEqual(expected);
  });

  it("ranks a C# job above a React job", () => {
    const csharp = scored("C#", "C# Developer", "C#, ASP.NET Core and SQL Server.");
    const react = scored("C#", "React Developer", "React and TypeScript.");
    expect(csharp.score).toBeGreaterThan(react.score);
    expect(react.features.title).toBe(0);
  });

  it("shows the real name in the reasons", () => {
    const reasons = scored("c# developer", ".NET vývojář (C#)").reasons.join(" | ");
    expect(reasons).toContain("Title mentions C#");
    expect(reasons).not.toMatch(/csharp/);
  });

  it("does not find C# in any description containing the letter c", () => {
    const request = requestFor("C#") as SearchRequest;
    expect(mentionsQuery({ description: "Accounting and reporting." }, request)).toBe(false);
    expect(mentionsQuery({ description: "Backend in C# and Azure." }, request)).toBe(true);
  });

  it("does not read a net salary as .NET", () => {
    expect(extractSkills("Salary 40 000 NET per month")).not.toContain(".NET");
  });
});
