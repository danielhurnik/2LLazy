import type { CalendarEntry } from "@/types";
import { isRecord } from "@/lib/guards";
import { MS_PER_DAY, MS_PER_MINUTE } from "@/lib/time";

export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
export const GOOGLE_ENTRY_ID_PREFIX = "google:";
export const UPCOMING_GOOGLE_EVENTS_DAYS = 60;

const MINUTES_PER_DAY = 24 * 60;
const CANCELLED_STATUS = "cancelled";
const UNTITLED_EVENT = "(No title)";
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const JWT_PAYLOAD_INDEX = 1;

interface GoogleEventTime {
  dateTime?: string;
  date?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start: GoogleEventTime;
  end?: GoogleEventTime;
}

export interface TimeWindow {
  from: Date;
  to: Date;
}

export interface DateRange {
  gte: Date;
  lt: Date;
}

const optionalString = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

function toEventTime(value: unknown): GoogleEventTime | null {
  if (!isRecord(value)) return null;
  return { dateTime: optionalString(value.dateTime), date: optionalString(value.date) };
}

function toGoogleEvent(value: unknown): GoogleCalendarEvent | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const start = toEventTime(value.start);
  if (!start) return null;
  return {
    id: value.id,
    status: optionalString(value.status),
    summary: optionalString(value.summary),
    description: optionalString(value.description),
    location: optionalString(value.location),
    htmlLink: optionalString(value.htmlLink),
    start,
    end: toEventTime(value.end) ?? undefined,
  };
}

export function parseGoogleEvents(payload: unknown): GoogleCalendarEvent[] {
  if (!isRecord(payload) || !Array.isArray(payload.items)) return [];
  return payload.items
    .map(toGoogleEvent)
    .filter((event): event is GoogleCalendarEvent => event !== null && event.status !== CANCELLED_STATUS);
}

function localMidnight(dateOnly: string): Date | null {
  const match = DATE_ONLY.exec(dateOnly);
  if (!match) return null;
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

function wholeDaysBetween(startDate: string, endDate: string | undefined): number {
  const start = localMidnight(startDate);
  const end = endDate ? localMidnight(endDate) : null;
  if (!start || !end) return 1;
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_PER_DAY));
}

function timedEventSchedule(start: string, end: string | undefined) {
  const scheduledAt = new Date(start);
  if (Number.isNaN(scheduledAt.getTime())) return null;
  const endsAt = end ? new Date(end) : scheduledAt;
  const elapsedMs = Number.isNaN(endsAt.getTime()) ? 0 : endsAt.getTime() - scheduledAt.getTime();
  return { scheduledAt, durationMinutes: Math.max(0, Math.round(elapsedMs / MS_PER_MINUTE)), allDay: false };
}

function allDayEventSchedule(startDate: string, endDate: string | undefined) {
  const scheduledAt = localMidnight(startDate);
  if (!scheduledAt) return null;
  return { scheduledAt, durationMinutes: wholeDaysBetween(startDate, endDate) * MINUTES_PER_DAY, allDay: true };
}

function eventSchedule(event: GoogleCalendarEvent) {
  if (event.start.dateTime) return timedEventSchedule(event.start.dateTime, event.end?.dateTime);
  if (event.start.date) return allDayEventSchedule(event.start.date, event.end?.date);
  return null;
}

export function toGoogleEntry(event: GoogleCalendarEvent): CalendarEntry | null {
  const schedule = eventSchedule(event);
  if (!schedule) return null;
  return {
    id: `${GOOGLE_ENTRY_ID_PREFIX}${event.id}`,
    type: "event",
    source: "google",
    readOnly: true,
    ...(schedule.allDay ? { allDay: true } : {}),
    ...(event.htmlLink ? { externalUrl: event.htmlLink } : {}),
    title: event.summary?.trim() || UNTITLED_EVENT,
    ...(event.location?.trim() ? { subtitle: event.location.trim() } : {}),
    scheduledAt: schedule.scheduledAt.toISOString(),
    durationMinutes: schedule.durationMinutes,
    notes: event.description?.trim() || null,
  };
}

export function upcomingWindow(now: Date, range: DateRange): TimeWindow | null {
  const horizon = new Date(now.getTime() + UPCOMING_GOOGLE_EVENTS_DAYS * MS_PER_DAY);
  const from = new Date(Math.max(now.getTime(), range.gte.getTime()));
  const to = new Date(Math.min(horizon.getTime(), range.lt.getTime()));
  return from < to ? { from, to } : null;
}

const byScheduledAt = (a: CalendarEntry, b: CalendarEntry) =>
  new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();

export function mergeCalendarEntries(
  localEntries: CalendarEntry[],
  googleEvents: GoogleCalendarEvent[],
  mirroredGoogleEventIds: Iterable<string | null | undefined>,
): CalendarEntry[] {
  const mirrored = new Set(mirroredGoogleEventIds);
  const googleEntries = googleEvents
    .filter((event) => !mirrored.has(event.id))
    .map(toGoogleEntry)
    .filter((entry): entry is CalendarEntry => entry !== null);
  return [...localEntries, ...googleEntries].sort(byScheduledAt);
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function googleIdTokenEmail(idToken: string | null | undefined): string | null {
  const payload = idToken?.split(".")[JWT_PAYLOAD_INDEX];
  if (!payload) return null;
  try {
    const claims: unknown = JSON.parse(decodeBase64Url(payload));
    return isRecord(claims) && typeof claims.email === "string" ? claims.email : null;
  } catch {
    return null;
  }
}
