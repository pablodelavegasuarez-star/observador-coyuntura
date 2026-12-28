import type { JSX, ReactNode } from "react";

interface Props {
  /** What goes on the coloured header, under the name of the product. */
  readonly header?: ReactNode;
  /** The rest of the page, on white. */
  readonly children: ReactNode;
}

export default function PageLayout({ header, children }: Props): JSX.Element {
  return (
    <main>
      <div className="page-header">
        <div className="content">
          <h1>Observador de coyuntura</h1>
          {header}
        </div>
      </div>
      <div className="content">{children}</div>
    </main>
  );
}
