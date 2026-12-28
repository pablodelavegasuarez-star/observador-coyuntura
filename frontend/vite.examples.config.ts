// Shows the site in local with the fictitious examples of the API contract,
// without the backend. `npm run build` does not use this file, so the
// fictitious data cannot reach the published site.
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import {
  homeSalesExample,
  listExample,
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "./src/test/examples";

const EXAMPLES = {
  complete: { unemployment: monthlyExample, port: 5174 },
  "no-data": { unemployment: noDataExample, port: 5175 },
};

/** The indicators without an example answer 404, as if they had failed. */
function exampleApi(unemployment: typeof monthlyExample): Plugin {
  const examples = [unemployment, quarterlyExample, homeSalesExample];
  return {
    name: "example-api",
    configureServer(server) {
      const answer = (path: string, body: unknown): void => {
        server.middlewares.use(path, (_request, response) => {
          response.statusCode = body === undefined ? 404 : 200;
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify(body ?? {}));
        });
      };
      for (const { id } of listExample.indicators) {
        answer(
          `/indicators/${id}`,
          examples.find((example) => example.id === id),
        );
      }
      answer("/indicators", listExample);
    },
    transformIndexHtml: () => [
      {
        tag: "p",
        attrs: { style: "margin:0;padding:.5rem 1rem;background:#ffe9a8" },
        children: "Ejemplo en local con datos ficticios",
        injectTo: "body-prepend",
      },
    ],
  };
}

export default defineConfig(({ command, mode }) => {
  if (command !== "serve") {
    throw new Error("The fictitious examples are only for the local server.");
  }
  if (mode !== "complete" && mode !== "no-data") {
    throw new Error("Unknown example: use --mode complete or --mode no-data.");
  }
  const { unemployment, port } = EXAMPLES[mode];
  return {
    plugins: [react(), exampleApi(unemployment)],
    define: {
      "import.meta.env.VITE_API_BASE_URL": JSON.stringify(
        `http://localhost:${String(port)}`,
      ),
    },
    server: { port, strictPort: true },
  };
});
