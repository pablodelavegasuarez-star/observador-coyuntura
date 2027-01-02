import { useEffect, type JSX } from "react";

interface Props {
  readonly children: string;
  /** Only for a screen reader: the front page opens with its headline. */
  readonly isHidden?: boolean;
  /** Of the browser tab, if it is not the heading. */
  readonly tabTitle?: string;
}

/** Heading of the page and title of the browser tab. App moves the focus here
    when the page changes, so that a screen reader reads it. */
export default function PageHeading({
  children,
  isHidden = false,
  tabTitle = children,
}: Props): JSX.Element {
  useEffect(() => {
    document.title = `${tabTitle} · Observador de coyuntura`;
  }, [tabTitle]);
  return (
    <h1 tabIndex={-1} className={isHidden ? "visually-hidden" : undefined}>
      {children}
    </h1>
  );
}
