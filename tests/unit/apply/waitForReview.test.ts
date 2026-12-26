import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Page } from "playwright";
import type { PageScan } from "@/lib/apply/fieldScanner";
import type { FieldDescriptor } from "@/lib/apply/fieldMatcher";
import type { ApplyContext, ApplyEvent } from "@/lib/apply/types";

vi.mock("@/lib/prisma", () => ({ prisma: { applyObstacle: { create: vi.fn().mockResolvedValue({}) }, application: { count: vi.fn().mockResolvedValue(0) } } }));
vi.mock("@/lib/apply/fieldScanner", () => ({ scanPage: vi.fn() }));
vi.mock("@/lib/apply/notify", () => ({ notifyNeedsYou: vi.fn().mockResolvedValue(undefined) }));
vi.mock("fs/promises", () => ({ default: { writeFile: vi.fn().mockResolvedValue(undefined), rm: vi.fn().mockResolvedValue(undefined) } }));

import { scanPage } from "@/lib/apply/fieldScanner";
import { requestFocus, requestOutcome, waitForReview, waitingReason } from "@/lib/apply/humanWait";
import { ApplyAbort } from "@/lib/apply/types";

const APPLICATION_ID = "creviewtest00001";
const POLL_MS = 2_000;
const REVIEW_LIMIT_MS = 60 * 60_000;
const FORM_URL = "https://www.skilleto.cz/jobs/react";
const MESSAGE_SELECTOR = "textarea[name=\"message\"]";

const MESSAGE_FIELD: FieldDescriptor = {
  frameIndex: 0,
  selector: MESSAGE_SELECTOR,
  tag: "textarea",
  type: "textarea",
  name: "message",
  id: "",
  label: "Zpráva",
  placeholder: "",
  ariaLabel: "",
  autocomplete: "",
  accept: "",
  required: false,
  visible: true,
  checked: false,
  value: "Dobrý den,\n\ndraft text\n\nDaniel",
  options: [],
};

function formScan(parts: { message?: string; url?: string; bodyText?: string; formVisible?: boolean }): PageScan {
  const visible = parts.formVisible ?? true;
  return {
    frames: [],
    fields: [{ ...MESSAGE_FIELD, visible, value: parts.message ?? MESSAGE_FIELD.value }],
    buttons: [{ frameIndex: 0, selector: "button", text: "Odeslat", kind: "submit", href: "", visible: true }],
    signals: { url: parts.url ?? FORM_URL, title: "", captcha: null, loginWall: false, stepHints: [], bodyText: parts.bodyText ?? "Mám zájem o tuto pozici", errors: [] },
  };
}

function emptyScan(): PageScan {
  return { frames: [], fields: [], buttons: [], signals: { url: FORM_URL, title: "", captcha: null, loginWall: false, stepHints: [], bodyText: "", errors: [] } };
}

function fakeContext() {
  const events: ApplyEvent[] = [];
  const lock = { release: vi.fn(), acquire: vi.fn().mockResolvedValue(undefined) };
  let closed = false;
  let url = FORM_URL;
  const page = {
    isClosed: () => closed,
    close: () => {
      closed = true;
    },
    setUrl: (next: string) => {
      url = next;
    },
    url: () => url,
    frames: () => [],
    context: () => ({ pages: () => [page] }),
    bringToFront: vi.fn().mockResolvedValue(undefined),
    evaluate: vi.fn().mockResolvedValue(false),
    waitForLoadState: vi.fn().mockResolvedValue(undefined),
    waitForTimeout: vi.fn().mockResolvedValue(undefined),
  } as unknown as Page & { close: () => void; setUrl: (next: string) => void };
  const ctx = {
    applicationId: APPLICATION_ID,
    page,
    profile: {},
    job: { id: "job1", company: "Integra" },
    evidence: { dir: "C:/evidence", screenshot: vi.fn().mockResolvedValue("03-ready-for-you.png"), log: vi.fn(), urlFor: (f: string) => `/e/${f}` },
    emit: (event: ApplyEvent) => events.push(event),
    setWaiting: vi.fn().mockResolvedValue(undefined),
    lock,
    pages: new Set<Page>(),
    autoSubmit: false,
    dryRun: false,
  } as unknown as ApplyContext;
  return { ctx, lock, events, page };
}

function reviewInput(before: PageScan) {
  return { draft: MESSAGE_FIELD.value, lang: "cs" as const, messageField: MESSAGE_FIELD, filledSelectors: new Set([`0:${MESSAGE_SELECTOR}`]), before };
}

describe("waitForReview", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(scanPage).mockResolvedValue(formScan({}));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces the review with the draft, honours focus, and ends APPLIED on Sent with the final text", async () => {
    const { ctx, lock, events, page } = fakeContext();
    const pending = waitForReview(ctx, reviewInput(formScan({})));
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    expect(events[0]).toMatchObject({ type: "waiting", reason: "review", draft: MESSAGE_FIELD.value, url: "/e/03-ready-for-you.png" });
    expect(waitingReason(APPLICATION_ID)).toBe("review");
    expect(lock.release).toHaveBeenCalledTimes(1);
    expect(requestFocus(APPLICATION_ID)).toBe(true);
    vi.mocked(scanPage).mockResolvedValue(formScan({ message: "Dobrý den,\n\nmy own words here\n\nDaniel" }));
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    expect(page.bringToFront).toHaveBeenCalledTimes(2);
    expect(requestOutcome(APPLICATION_ID, "SENT")).toBe(true);
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    const result = await pending;
    expect(result.outcome).toBe("sent");
    expect(result.finalMessage).toBe("Dobrý den,\n\nmy own words here\n\nDaniel");
    expect(lock.acquire).toHaveBeenCalledTimes(1);
    expect(events.map((e) => e.type)).toEqual(["waiting", "resumed"]);
    expect(waitingReason(APPLICATION_ID)).toBeNull();
  });

  it("returns the application to PENDING on Discard", async () => {
    const { ctx, lock } = fakeContext();
    const outcome = waitForReview(ctx, reviewInput(formScan({}))).then(
      () => null,
      (err: unknown) => err,
    );
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    requestOutcome(APPLICATION_ID, "DISCARDED");
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    const err = (await outcome) as ApplyAbort;
    expect(err).toBeInstanceOf(ApplyAbort);
    expect(err.status).toBe("PENDING");
    expect(err.message).toMatch(/^Discarded by you \d{4}-\d{2}-\d{2}$/);
    expect(lock.acquire).toHaveBeenCalledTimes(1);
  });

  it("confirms only after two stable scans with the form gone and new thank-you text, never from text already there", async () => {
    const { ctx } = fakeContext();
    const before = formScan({ bodyText: "Mám zájem o tuto pozici. Děkujeme za váš zájem (footer)" });
    const pending = waitForReview(ctx, reviewInput(before));
    vi.mocked(scanPage).mockResolvedValue(formScan({ formVisible: false, bodyText: "Děkujeme za váš zájem (footer)" }));
    await vi.advanceTimersByTimeAsync(POLL_MS * 3);
    expect(waitingReason(APPLICATION_ID)).toBe("review");
    vi.mocked(scanPage).mockResolvedValue(formScan({ formVisible: false, bodyText: "Děkujeme za vaši reakci, ozveme se." }));
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    expect(waitingReason(APPLICATION_ID)).toBe("review");
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    const result = await pending;
    expect(result.outcome).toBe("confirmed");
  });

  it("skips empty scans during navigation instead of confirming", async () => {
    const { ctx } = fakeContext();
    const pending = waitForReview(ctx, reviewInput(formScan({})));
    vi.mocked(scanPage).mockResolvedValue(emptyScan());
    await vi.advanceTimersByTimeAsync(POLL_MS * 4);
    expect(waitingReason(APPLICATION_ID)).toBe("review");
    requestOutcome(APPLICATION_ID, "SENT");
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    await expect(pending).resolves.toMatchObject({ outcome: "sent" });
  });

  it("ends NEEDS_MANUAL when the window is closed before sending", async () => {
    const { ctx, page } = fakeContext();
    const outcome = waitForReview(ctx, reviewInput(formScan({}))).then(
      () => null,
      (err: unknown) => err,
    );
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    page.close();
    await vi.advanceTimersByTimeAsync(POLL_MS + 100);
    const err = (await outcome) as ApplyAbort;
    expect(err.status).toBe("NEEDS_MANUAL");
    expect(err.message).toMatch(/closed before sending/);
  });

  it("times out into NEEDS_MANUAL after the review limit", async () => {
    const { ctx, lock } = fakeContext();
    const outcome = waitForReview(ctx, reviewInput(formScan({}))).then(
      () => null,
      (err: unknown) => err,
    );
    await vi.advanceTimersByTimeAsync(REVIEW_LIMIT_MS + POLL_MS * 2);
    const err = (await outcome) as ApplyAbort;
    expect(err.status).toBe("NEEDS_MANUAL");
    expect(err.message).toMatch(/did not send it within/);
    expect(lock.acquire).toHaveBeenCalledTimes(1);
    expect(waitingReason(APPLICATION_ID)).toBeNull();
  });
});
