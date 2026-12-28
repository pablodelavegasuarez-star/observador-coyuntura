import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { jsonResponse } from "../test/api";
import { monthlyExample } from "../test/examples";
import { RETRY_PAUSE_MS, TIME_LIMIT_MS, loadAnswer } from "./loadAnswer";
import { isIndicator, type Indicator } from "./indicator";

const BASE_URL = "http://api.test";
const fetchMock = vi.fn<typeof fetch>();
const load = (
  baseUrl: string | undefined,
  signal: AbortSignal,
): Promise<Indicator | null> =>
  loadAnswer(baseUrl, "/indicators/unemployment-rate", isIndicator, signal);
const active = (): AbortSignal => new AbortController().signal;

// A server that never answers: it only ends when the request is aborted.
const neverAnswers: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => {
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("asks the address of the contract and returns the data", async () => {
  fetchMock.mockResolvedValue(jsonResponse(monthlyExample));
  await expect(load(BASE_URL, active())).resolves.toEqual(monthlyExample);
  expect(fetchMock.mock.calls[0]?.[0]).toBe(
    "http://api.test/indicators/unemployment-rate",
  );
});

test.each([404, 500, 503])("treats HTTP %i as final", async (status) => {
  fetchMock.mockResolvedValue(jsonResponse({ detail: "x" }, status));
  await expect(load(BASE_URL, active())).resolves.toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test.each(["<html>", "", "{}"])("rejects the body %j", async (body) => {
  fetchMock.mockResolvedValue(new Response(body));
  await expect(load(BASE_URL, active())).resolves.toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("does not ask anything without the address of the API", async () => {
  await expect(load(undefined, active())).resolves.toBeNull();
  await expect(load("", active())).resolves.toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("retries when the connection fails while the server wakes up", async () => {
  fetchMock
    .mockRejectedValueOnce(new TypeError("Failed to fetch"))
    .mockResolvedValueOnce(jsonResponse(monthlyExample));
  const result = load(BASE_URL, active());
  await vi.advanceTimersByTimeAsync(RETRY_PAUSE_MS);
  await expect(result).resolves.toEqual(monthlyExample);
});

test.each<[string, typeof fetch]>([
  ["never answers", neverAnswers],
  [
    "keeps failing to connect",
    () => Promise.reject(new TypeError("Failed to fetch")),
  ],
])("waits the whole limit if the server %s", async (_name, server) => {
  fetchMock.mockImplementation(server);
  const settled = vi.fn();
  void load(BASE_URL, active()).then(settled);
  await vi.advanceTimersByTimeAsync(TIME_LIMIT_MS - 1);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(settled).toHaveBeenCalledWith(null);
});

test("stops asking when the screen is closed", async () => {
  fetchMock.mockImplementation(neverAnswers);
  const screen = new AbortController();
  const result = load(BASE_URL, screen.signal);
  screen.abort();
  await expect(result).resolves.toBeNull();
  await vi.advanceTimersByTimeAsync(TIME_LIMIT_MS);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
