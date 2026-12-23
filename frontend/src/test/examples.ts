// Fictitious data of the API contract. Only tests may import this file.
import complete from "../../../docs/api/examples/unemployment-rate.fictitious.json";
import noData from "../../../docs/api/examples/unemployment-rate-no-data.fictitious.json";
import type { UnemploymentRate } from "../api/unemploymentRate";

// The import types text fields as plain strings; the contract check in
// unemploymentRate.test.ts proves that both examples have this shape.
export const completeExample = complete as UnemploymentRate;
export const noDataExample = noData as UnemploymentRate;

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}
