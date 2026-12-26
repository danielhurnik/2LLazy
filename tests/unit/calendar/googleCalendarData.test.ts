import { describe, it, expect } from "vitest";
import {
  googleIdTokenEmail,
  mergeCalendarEntries,
  parseGoogleEvents,
  toGoogleEntry,
  upcomingWindow,
} from "@/lib/googleCalendarData";
import type { CalendarEntry } from "@/types";

const MINUTES_PER_DAY = 24 * 60;

const timedEvent = {
  id: "abc",
  summary: "Dentist",
  description: " Bring the card ",
  location: "Praha",
  htmlLink: "https://calendar.google.com/event?eid=abc",
  start: { dateTime: "2026-11-03T09:00:00+01:00" },
  end: { dateTime: "2026-11-03T09:45:00+01:00" },
};

const allDayEvent = {
  id: "day",
  summary: "",
  start: { date: "2026-11-05" },
  end: { date: "2026-11-07" },
};

const localEntry = (id: string, scheduledAt: string): CalendarEntry => ({
  id,
  type: "interview",
  title: "Acme",
  scheduledAt,
  durationMinutes: 60,
  notes: null,
});

describe("parseGoogleEvents", () => {
  it("keeps well-formed items and drops cancelled or malformed ones", () => {
    const events = parseGoogleEvents({
      items: [timedEvent, { ...allDayEvent, status: "cancelled" }, { id: 5, start: {} }, { id: "no-start" }, "junk"],
    });
    expect(events.map((event) => event.id)).toEqual(["abc"]);
  });

  it("returns nothing for a payload without items", () => {
    expect(parseGoogleEvents(null)).toEqual([]);
    expect(parseGoogleEvents({ error: { code: 403 } })).toEqual([]);
  });
});

describe("toGoogleEntry", () => {
  it("maps a timed event to a read-only Google entry", () => {
    expect(toGoogleEntry(timedEvent)).toEqual({
      id: "google:abc",
      type: "event",
      source: "google",
      readOnly: true,
      externalUrl: "https://calendar.google.com/event?eid=abc",
      title: "Dentist",
      subtitle: "Praha",
      scheduledAt: "2026-11-03T08:00:00.000Z",
      durationMinutes: 45,
      notes: "Bring the card",
    });
  });

  it("maps an all-day event to local midnight spanning whole days", () => {
    const entry = toGoogleEntry(allDayEvent);
    expect(entry?.allDay).toBe(true);
    expect(entry?.title).toBe("(No title)");
    expect(entry?.durationMinutes).toBe(2 * MINUTES_PER_DAY);
    expect(new Date(entry?.scheduledAt ?? "").getTime()).toBe(new Date(2026, 10, 5).getTime());
  });

  it("rejects an event without a usable start", () => {
    expect(toGoogleEntry({ id: "bad", start: { dateTime: "not a date" } })).toBeNull();
    expect(toGoogleEntry({ id: "bad", start: {} })).toBeNull();
  });
});

describe("mergeCalendarEntries", () => {
  it("drops events the app already mirrored and sorts everything by start", () => {
    const local = [localEntry("i1", "2026-11-04T10:00:00.000Z")];
    const merged = mergeCalendarEntries(local, [timedEvent, { ...timedEvent, id: "mirrored" }], ["mirrored", null, undefined]);
    expect(merged.map((entry) => entry.id)).toEqual(["google:abc", "i1"]);
  });
});

describe("upcomingWindow", () => {
  const now = new Date("2026-10-23T12:00:00.000Z");

  it("starts now inside the current month", () => {
    const range = { gte: new Date("2026-09-30T00:00:00.000Z"), lt: new Date("2026-11-02T00:00:00.000Z") };
    expect(upcomingWindow(now, range)).toEqual({ from: now, to: range.lt });
  });

  it("ends at the 60-day horizon for a later month", () => {
    const range = { gte: new Date("2026-11-30T00:00:00.000Z"), lt: new Date("2027-01-02T00:00:00.000Z") };
    expect(upcomingWindow(now, range)).toEqual({ from: range.gte, to: new Date("2026-12-22T12:00:00.000Z") });
  });

  it("is empty for past months and for months beyond the horizon", () => {
    expect(upcomingWindow(now, { gte: new Date("2026-08-31T00:00:00.000Z"), lt: new Date("2026-10-02T00:00:00.000Z") })).toBeNull();
    expect(upcomingWindow(now, { gte: new Date("2027-01-31T00:00:00.000Z"), lt: new Date("2027-03-02T00:00:00.000Z") })).toBeNull();
  });
});

describe("googleIdTokenEmail", () => {
  const payload = Buffer.from(JSON.stringify({ email: "daniel@example.com", name: "Hurník" })).toString("base64url");

  it("reads the email claim without verifying the signature", () => {
    expect(googleIdTokenEmail(`header.${payload}.signature`)).toBe("daniel@example.com");
  });

  it("returns null for missing or malformed tokens", () => {
    expect(googleIdTokenEmail(null)).toBeNull();
    expect(googleIdTokenEmail("nonsense")).toBeNull();
    expect(googleIdTokenEmail("a.b.c")).toBeNull();
  });
});
