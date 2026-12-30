import type { JSX } from "react";
import { Link } from "wouter";
import { FRONT_PATH } from "../pages";

/** Drawing and name of the site, on its own band of colour. The orange dot
    means the same as in the charts: today. A screen reader only hears the
    name. */
export default function Brand(): JSX.Element {
  return (
    <div className="brand-strip">
      <Link className="brand" href={FRONT_PATH}>
        {/* The dot must not touch the two bands: over them its contrast falls
            from 3.02:1 to 2.41:1. PageLayout.test.tsx checks it. */}
        <svg viewBox="0 0 56 32" aria-hidden="true">
          <rect className="brand-band" x="13" y="1" width="7" height="30" />
          <rect className="brand-band" x="27" y="1" width="9" height="30" />
          <path
            className="brand-line"
            d="M1 24 L8 27 L14 21 L21 8 L30 4 L39 14 L45 19 L50 17"
          />
          <circle className="brand-today" cx="51" cy="17" r="5" />
        </svg>
        <span>
          Observador <span className="brand-end">de coyuntura</span>
        </span>
      </Link>
    </div>
  );
}
