import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchText } from "@/lib/jobs/http";

const REQUEST_TIMEOUT_MS = 20_000;
const ALL_ATTEMPTS_MS = 3 * REQUEST_TIMEOUT_MS + 10_000;

const answer = () => Promise.resolve(new Response("page"));
const neverAnswers = () => new Promise<Response>(() => {});
const stallsWhileSendingThePage = () => Promise.resolve(new Response(new ReadableStream({ start: (stream) => stream.enqueue(new Uint8Array([1])) })));

function boardThat(respond: () => Promise<Response>) {
  const fetchMock = vi.fn((url: string) => (url.endsWith("/robots.txt") ? answer() : respond()));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const pageOf = (host: string, signal?: AbortSignal) => fetchText(`https://${host}/jobs`, { signal, cacheTtlMs: 0 });
const outcome = (request: Promise<unknown>) => request.then(() => "answered", (err: Error) => err.name);

describe("requests to a board that hangs", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ["never answers", "silent.example", neverAnswers],
    ["stalls halfway through the page", "stalled.example", stallsWhileSendingThePage],
  ])("lets the next search through after a cancelled one when the board %s", async (_, host, hang) => {
    boardThat(hang);
    const search = new AbortController();
    const cancelled = Promise.all(Array.from({ length: 6 }, () => outcome(pageOf(host, search.signal))));
    await vi.advanceTimersByTimeAsync(1_000);
    search.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(await cancelled).toEqual(Array(6).fill("AbortError"));

    boardThat(answer);
    const next = outcome(pageOf(host));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await next).toBe("answered");
  });

  it("gives up on an unanswered request and frees its place", async () => {
    const fetchMock = boardThat(neverAnswers);
    const unanswered = Promise.all([outcome(pageOf("slow.example")), outcome(pageOf("slow.example"))]);
    await vi.advanceTimersByTimeAsync(ALL_ATTEMPTS_MS);
    expect(await unanswered).toEqual(["TimeoutError", "TimeoutError"]);
    expect(fetchMock).toHaveBeenCalledTimes(7);

    boardThat(answer);
    const next = outcome(pageOf("slow.example"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await next).toBe("answered");
  });

  it("does not wait forever for robots.txt", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string) => (url.endsWith("/robots.txt") ? neverAnswers() : answer())));
    const page = outcome(pageOf("norobots.example"));
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1_000);
    expect(await page).toBe("answered");
  });

  it("retries a throttled request but not a missing page", async () => {
    const throttled = boardThat(() => Promise.resolve(new Response("", { status: 429 })));
    const busy = outcome(pageOf("busy.example"));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await busy).toBe("HttpError");
    expect(throttled).toHaveBeenCalledTimes(4);

    const missing = boardThat(() => Promise.resolve(new Response("", { status: 404 })));
    const gone = outcome(pageOf("busy.example"));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await gone).toBe("HttpError");
    expect(missing).toHaveBeenCalledTimes(1);
  });
});
