import { describe, it, expect } from "vitest";
import {
  ALL_OPTION,
  distinctSources,
  matchesPosting,
  postingFilterParams,
  readPostingFilters,
  type PostingFilters,
} from "@/lib/jobs/postingFilters";

const NO_FILTERS: PostingFilters = { source: ALL_OPTION, position: "", hasSalary: false };
const PAID = { title: "React Developer", company: "Dateio", source: "JOBSCZ", salary: "od 60 000 Kč" };
const UNPAID = { title: "Tester", company: "Integra", source: "COCUMA", salary: null };

describe("matchesPosting", () => {
  it("keeps everything without filters", () => {
    expect([PAID, UNPAID].filter((job) => matchesPosting(job, NO_FILTERS))).toEqual([PAID, UNPAID]);
  });

  it.each([null, undefined, ""])("treats salary %j as missing", (salary) => {
    expect(matchesPosting({ ...PAID, salary }, { ...NO_FILTERS, hasSalary: true })).toBe(false);
  });

  it("combines salary, board and text filters", () => {
    expect(matchesPosting(PAID, { source: "JOBSCZ", position: " react ", hasSalary: true })).toBe(true);
    expect(matchesPosting(PAID, { source: "JOBSCZ", position: "DATEIO", hasSalary: true })).toBe(true);
    expect(matchesPosting(PAID, { source: "COCUMA", position: "", hasSalary: true })).toBe(false);
    expect(matchesPosting(PAID, { ...NO_FILTERS, position: "java" })).toBe(false);
  });
});

describe("filters in the URL", () => {
  it("round-trips through the query string", () => {
    const filters = { source: "JOBSCZ", position: "C++ & Qt", hasSalary: true };
    expect(readPostingFilters(new URLSearchParams(postingFilterParams(filters).toString()))).toEqual(filters);
  });

  it("leaves the URL bare without filters", () => {
    expect(postingFilterParams(NO_FILTERS).toString()).toBe("");
    expect(readPostingFilters(new URLSearchParams())).toEqual(NO_FILTERS);
  });
});

describe("distinctSources", () => {
  it("lists each board once, sorted", () => {
    expect(distinctSources([PAID, UNPAID, PAID])).toEqual(["COCUMA", "JOBSCZ"]);
  });
});
