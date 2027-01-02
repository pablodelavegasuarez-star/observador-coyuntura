// Shows the site in local with the fictitious examples of the API contract,
// without the backend. `npm run build` does not use this file, so the
// fictitious data cannot reach the published site.
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import {
  exampleOf,
  frontPageExample,
  listExample,
  mainSeriesOf,
  momentsOf,
  monthlyExample,
  monthlyMoments,
  monthlySeries,
  noDataExample,
  noDataMoments,
  situationExample,
  noDataSeries,
} from "./src/test/examples";

const EXAMPLES = {
  complete: {
    unemployment: monthlyExample,
    moments: monthlyMoments,
    mainSeries: monthlySeries,
    port: 5174,
  },
  "no-data": {
    unemployment: noDataExample,
    moments: noDataMoments,
    mainSeries: noDataSeries,
    port: 5175,
  },
};

/** Those without an example of their own repeat the figures of another one. */
function exampleApi(
  unemployment: typeof monthlyExample,
  moments: typeof monthlyMoments,
  mainSeries: typeof monthlySeries,
): Plugin {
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
        // Before the indicator, whose address is the start of these two.
        answer(
          `/indicators/${id}/moments`,
          id === moments.id ? moments : momentsOf(id),
        );
        answer(
          `/indicators/${id}/main-series`,
          id === mainSeries.id ? mainSeries : mainSeriesOf(id),
        );
        answer(
          `/indicators/${id}`,
          id === unemployment.id ? unemployment : exampleOf(id),
        );
      }
      answer("/indicators", listExample);
      answer("/front-page", frontPageExample);
      answer("/situation", situationExample);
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
  const { unemployment, moments, mainSeries, port } = EXAMPLES[mode];
  return {
    plugins: [react(), exampleApi(unemployment, moments, mainSeries)],
    define: {
      "import.meta.env.VITE_API_BASE_URL": JSON.stringify(
        `http://localhost:${String(port)}`,
      ),
    },
    server: { port, strictPort: true },
  };
});
