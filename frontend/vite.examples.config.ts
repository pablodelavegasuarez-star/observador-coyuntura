// Shows the screen in local with the fictitious examples of the API contract,
// without the backend. `npm run build` does not use this file, so the
// fictitious data cannot reach the published site.
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import complete from "../docs/api/examples/unemployment-rate.fictitious.json";
import noData from "../docs/api/examples/unemployment-rate-no-data.fictitious.json";

const EXAMPLES = {
  complete: { body: complete, port: 5174 },
  "no-data": { body: noData, port: 5175 },
};

function exampleApi(body: unknown): Plugin {
  return {
    name: "example-api",
    configureServer(server) {
      server.middlewares.use(
        "/indicators/unemployment-rate",
        (_request, response) => {
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify(body));
        },
      );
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
  const { body, port } = EXAMPLES[mode];
  return {
    plugins: [react(), exampleApi(body)],
    define: {
      "import.meta.env.VITE_API_BASE_URL": JSON.stringify(
        `http://localhost:${String(port)}`,
      ),
    },
    server: { port, strictPort: true },
  };
});
