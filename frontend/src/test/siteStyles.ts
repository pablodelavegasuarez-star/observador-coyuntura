// The real style sheets of the site, for the tests about how something looks.
// jsdom does not load the ones of index.html.
import faceToFace from "../faceToFace.css?raw";
import frontPage from "../frontPage.css?raw";
import common from "../index.css?raw";
import sheet from "../indicatorPage.css?raw";
import radiography from "../radiographyPage.css?raw";
import situation from "../situationPage.css?raw";
import tokens from "../tokens.css?raw";

/** Adds them to the document, and gives back how to take them away. */
export function addSiteStyles(): () => void {
  const element = document.createElement("style");
  element.textContent =
    tokens + common + frontPage + sheet + situation + radiography + faceToFace;
  document.head.append(element);
  return () => {
    element.remove();
  };
}
