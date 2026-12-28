import type { JSX, ReactNode } from "react";
import { Link } from "wouter";
import { INDEX_PATH } from "../pages";

interface Props {
  /** What goes on the coloured header, under the navigation. */
  readonly header: ReactNode;
  /** The rest of the page, on white. */
  readonly children?: ReactNode;
}

/** The navigation only has what already has content. */
export default function PageLayout({ header, children }: Props): JSX.Element {
  return (
    <main>
      <div className="page-header">
        <div className="content">
          <nav className="site" aria-label="Principal">
            <Link className="brand" href="/">
              Observador de coyuntura
            </Link>
            <Link href={INDEX_PATH}>Indicadores</Link>
          </nav>
          {header}
        </div>
      </div>
      <div className="content">{children}</div>
    </main>
  );
}
