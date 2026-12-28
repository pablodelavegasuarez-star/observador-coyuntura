import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/libre-franklin";
import "@fontsource-variable/stix-two-text";
import App from "./App";
import "./fonts.css";
import "./tokens.css";
import "./index.css";
import "./frontPage.css";
import "./indicatorPage.css";

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root not found in index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
