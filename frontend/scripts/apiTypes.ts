// Turns the models of the OpenAPI document into TypeScript types (ADR-016).
// Pure: it neither reads nor writes files. See generateApiTypes.ts.
import { compile } from "json-schema-to-typescript";

const OPENAPI_PREFIX = "#/components/schemas/";
const JSON_SCHEMA_PREFIX = "#/definitions/";

const BANNER = `// Generated from docs/api/openapi.json with "npm run api-types" (ADR-016).
// Do not edit it by hand: the CI fails if it does not match.`;

type JsonObject = Record<string, unknown>;
type Definitions = Parameters<typeof compile>[0]["definitions"];

function isObject(data: unknown): data is JsonObject {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}

function toDefinition(reference: unknown): string {
  if (typeof reference !== "string" || !reference.startsWith(OPENAPI_PREFIX)) {
    throw new Error(`Reference not supported: ${String(reference)}`);
  }
  return JSON_SCHEMA_PREFIX + reference.slice(OPENAPI_PREFIX.length);
}

/** Convert every schema of a map whose keys are names, not keywords. */
function convertNamed(schemas: JsonObject): JsonObject {
  return Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [name, convert(schema)]),
  );
}

/**
 * Point the references to "#/definitions/" and drop the titles: Pydantic
 * writes one per field, and each would become a type (Unit1, Unit2...).
 */
function convert(schema: unknown): unknown {
  if (Array.isArray(schema)) {
    return schema.map(convert);
  }
  if (!isObject(schema)) {
    return schema;
  }
  return Object.fromEntries(
    Object.entries(schema)
      .filter(([keyword]) => keyword !== "title")
      .map(([keyword, value]) => {
        if (keyword === "$ref") {
          return [keyword, toDefinition(value)];
        }
        // A field could be called "title" or "$ref": these keys are names.
        if (keyword === "properties" && isObject(value)) {
          return [keyword, convertNamed(value)];
        }
        return [keyword, convert(value)];
      }),
  );
}

/** One type per model, plus ApiSchemas, which lists them all by name. */
export async function generateApiTypes(openapi: unknown): Promise<string> {
  const components = isObject(openapi) ? openapi.components : undefined;
  const schemas = isObject(components) ? components.schemas : undefined;
  if (!isObject(schemas) || Object.keys(schemas).length === 0) {
    throw new Error("The OpenAPI document has no components.schemas.");
  }
  const names = Object.keys(schemas);
  return compile(
    {
      type: "object",
      properties: Object.fromEntries(
        names.map((name) => [name, { $ref: JSON_SCHEMA_PREFIX + name }]),
      ),
      required: names,
      // Not checked field by field: they come from our own API.
      definitions: convertNamed(schemas) as Definitions,
    },
    "ApiSchemas",
    {
      // Without this, a model that accepts extra fields would also accept any
      // field name in TypeScript, and a renamed field would go unnoticed.
      additionalProperties: false,
      bannerComment: BANNER,
      unknownAny: true,
    },
  );
}
