// npm run api-types: write src/api/schema.ts from docs/api/openapi.json.
// npm run api-types:check: write nothing, and fail if they do not match.
import { readFile, writeFile } from "node:fs/promises";
import { generateApiTypes } from "./apiTypes.ts";

const OPENAPI = new URL("../../docs/api/openapi.json", import.meta.url);
const TYPES = new URL("../src/api/schema.ts", import.meta.url);

const openapi: unknown = JSON.parse(await readFile(OPENAPI, "utf8"));
const types = await generateApiTypes(openapi);

if (!process.argv.includes("--check")) {
  await writeFile(TYPES, types, "utf8");
} else if ((await readFile(TYPES, "utf8")) !== types) {
  process.stderr.write(
    'src/api/schema.ts does not match docs/api/openapi.json. Run "npm run api-types".\n',
  );
  process.exitCode = 1;
}
