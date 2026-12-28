import type { JSX, ReactNode } from "react";
import { Link } from "wouter";
import { FRONT_PATH, INDEX_PATH } from "../pages";

interface Props {
  /** What goes on the coloured header, under the navigation. */
  readonly header: ReactNode;
  /** The rest of the page, on white. */
  readonly children?: ReactNode;
  /** How to read the page, on grey, at the end. */
  readonly context?: ReactNode;
}

/** The navigation only has what already has content. */
export default function PageLayout({
  header,
  children,
  context,
}: Props): JSX.Element {
  return (
    <main>
      <div className="page-header">
        <div className="content">
          <nav className="site" aria-label="Principal">
            <Link className="brand" href={FRONT_PATH}>
              Observador de coyuntura
            </Link>
            <span className="site-links">
              <Link href={FRONT_PATH}>Portada</Link>
              <Link href={INDEX_PATH}>Indicadores</Link>
            </span>
          </nav>
          {header}
        </div>
      </div>
      <div className="content">{children}</div>
      {context && (
        <div className="page-context">
          <div className="content">{context}</div>
        </div>
      )}
    </main>
  );
}
