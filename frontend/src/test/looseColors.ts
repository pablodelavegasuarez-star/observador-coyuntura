// Finds colours written by hand instead of taken from tokens.css.
import ts from "typescript";

const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const FUNCTION =
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/gi;

// https://www.w3.org/TR/css-color-4/#named-colors
const NAMES = `aliceblue antiquewhite aqua aquamarine azure beige bisque black
  blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate
  coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod
  darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray
  darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey
  dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold
  goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory
  khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral
  lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
  lightsalmon lightseagreen lightskyblue lightslategray lightslategrey
  lightsteelblue lightyellow lime limegreen linen magenta maroon
  mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
  mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue
  mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange
  orangered orchid palegoldenrod palegreen paleturquoise palevioletred
  papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red
  rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna
  silver skyblue slateblue slategray slategrey snow springgreen steelblue tan
  teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen`.split(/\s+/);

// Whole words only: "white" but not "white-space" nor "--color-white".
const NAME = new RegExp(`(?<![\\w-])(?:${NAMES.join("|")})(?![\\w-])`, "gi");

function findInValue(value: string): string[] {
  return [HEX, FUNCTION, NAME].flatMap((format) => value.match(format) ?? []);
}

/** Colours in the values of a style sheet; selectors and comments are not. */
export function findInCss(css: string): string[] {
  const values = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/:([^:;{}]+)(?=[;}])/g);
  return [...values].flatMap(([, value]) => findInValue(value ?? ""));
}

/** Colours in the texts of the code; comments and visible text are not. */
export function findInCode(code: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      found.push(...findInValue(node.text));
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      "code.tsx",
      code,
      ts.ScriptTarget.Latest,
      false,
      ts.ScriptKind.TSX,
    ),
  );
  return found;
}
