// @vitest-environment node
import { expect, test } from "vitest";
import { generateApiTypes } from "./apiTypes.ts";

function documentWith(schemas: Record<string, unknown>): unknown {
  return { openapi: "3.1.0", components: { schemas } };
}

const text = { type: "string", title: "Text" };

test("writes one type per model and follows the references", async () => {
  const types = await generateApiTypes(
    documentWith({
      Point: {
        type: "object",
        title: "Point",
        properties: { period: text },
        required: ["period"],
      },
      Answer: {
        type: "object",
        title: "Answer",
        properties: {
          latest: {
            anyOf: [{ $ref: "#/components/schemas/Point" }, { type: "null" }],
          },
          series: {
            type: "array",
            items: { $ref: "#/components/schemas/Point" },
          },
        },
        required: ["latest", "series"],
      },
    }),
  );
  expect(types).toContain("export interface Point {\n  period: string;\n}");
  expect(types).toContain(
    "export interface Answer {\n  latest: Point | null;\n  series: Point[];\n}",
  );
  // The titles of the fields do not become types.
  expect(types).not.toContain("Text");
});

test("keeps a field that is called title", async () => {
  const types = await generateApiTypes(
    documentWith({
      Page: {
        type: "object",
        properties: { title: text },
        required: ["title"],
      },
    }),
  );
  expect(types).toContain("export interface Page {\n  title: string;\n}");
});

test("never accepts any field name, so a renamed field is noticed", async () => {
  const types = await generateApiTypes(
    documentWith({
      Open: { type: "object", properties: { unit: text }, required: ["unit"] },
    }),
  );
  expect(types).not.toContain("[k: string]");
});

test("rejects a reference to something that is not a model", async () => {
  const reference = { $ref: "#/components/responses/Error" };
  await expect(
    generateApiTypes(documentWith({ Wrong: reference })),
  ).rejects.toThrow("Reference not supported: #/components/responses/Error");
});

test.each([null, {}, { components: {} }, documentWith({})])(
  "rejects a document without models: %j",
  async (document) => {
    await expect(generateApiTypes(document)).rejects.toThrow(
      "no components.schemas",
    );
  },
);
