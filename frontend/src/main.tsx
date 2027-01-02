import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/libre-franklin";
import "@fontsource-variable/stix-two-text";
import "@fontsource-variable/stix-two-text/wght-italic.css";
// Only the alphabet of the name: the rest would be published for nothing.
import "@fontsource/gloock/latin.css";
import App from "./App";
import "./fonts.css";
import "./tokens.css";
import "./index.css";
import "./frontPage.css";
import "./indicatorPage.css";
import "./situationPage.css";
import "./radiographyPage.css";
import "./faceToFace.css";

const rootElement = document.getElementById("root");
if (rootElement === null) {
  throw new Error("Root element #root not found in index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
