import { useLayoutEffect, useRef, type JSX, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  FACE_PATH,
  FRONT_PATH,
  INDEX_PATH,
  SITUATION_NAME,
  SITUATION_PATH,
  findPage,
  type Page,
} from "../pages";
import Brand from "./Brand";

interface Props {
  /** What goes on the coloured header, under the navigation. */
  readonly header: ReactNode;
  /** The rest of the page, on its own colour. */
  readonly children?: ReactNode;
  /** A part of the page that stands out from the rest, before the context. */
  readonly tinted?: ReactNode;
  /** How to read the page, on the colour of the context, at the end. */
  readonly context?: ReactNode;
}

/** The section where the reader is. "page" is the page itself; "true", a page
    inside that section, like the one of an indicator. */
const CURRENT: Record<
  Page["kind"],
  { readonly path: string; readonly mark: "page" | "true" } | undefined
> = {
  front: { path: FRONT_PATH, mark: "page" },
  index: { path: INDEX_PATH, mark: "page" },
  indicator: { path: INDEX_PATH, mark: "true" },
  situation: { path: SITUATION_PATH, mark: "page" },
  "face-to-face": { path: FACE_PATH, mark: "page" },
  "not-found": undefined,
};

/** The navigation only has what already has content. */
const SECTIONS = [
  { path: FRONT_PATH, name: "Portada" },
  { path: INDEX_PATH, name: "Indicadores" },
  { path: SITUATION_PATH, name: SITUATION_NAME },
  { path: FACE_PATH, name: "Cara a cara" },
] as const;

export default function PageLayout({
  header,
  children,
  tinted,
  context,
}: Props): JSX.Element {
  const [address] = useLocation();
  const current = CURRENT[findPage(address).kind];
  const links = useRef<HTMLElement>(null);

  // Where they do not fit, they move inside their strip: the current one has to
  // be in sight. Only the strip moves, never the page.
  useLayoutEffect(() => {
    const strip = links.current;
    const mark = strip?.querySelector("[aria-current]");
    if (strip && mark) {
      const [outer, inner] = [strip, mark].map((item) =>
        item.getBoundingClientRect(),
      ) as [DOMRect, DOMRect];
      strip.scrollLeft +=
        inner.left + inner.width / 2 - (outer.left + outer.width / 2);
    }
  }, [current?.path]);

  return (
    <main>
      <Brand />
      <div className="page-header">
        <div className="site-bar">
          <nav ref={links} className="site-links" aria-label="Principal">
            {SECTIONS.map(({ path, name }) => (
              <Link
                key={path}
                href={path}
                aria-current={current?.path === path ? current.mark : undefined}
              >
                {name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="content">{header}</div>
      </div>
      <div className="content">{children}</div>
      {tinted && (
        <div className="page-tinted">
          <div className="content">{tinted}</div>
        </div>
      )}
      {context && (
        <div className="page-context">
          <div className="content">{context}</div>
        </div>
      )}
    </main>
  );
}
