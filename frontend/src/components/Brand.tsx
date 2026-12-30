import type { JSX } from "react";
import { Link } from "wouter";
import { useBrandFont } from "../brandFont";
import { FRONT_PATH } from "../pages";

/** Name of the site, on its own band of colour. The orange dot inside the O
    means the same as in the charts: today. A screen reader only hears the
    name. */
export default function Brand(): JSX.Element {
  // Its place is that of the O of Gloock: in another font it can touch it.
  const hasFont = useBrandFont();
  return (
    <div className="brand-strip">
      <Link className="brand" href={FRONT_PATH}>
        {hasFont && <span className="today-dot brand-dot" aria-hidden="true" />}
        Observador <span className="brand-end">de coyuntura</span>
      </Link>
    </div>
  );
}
