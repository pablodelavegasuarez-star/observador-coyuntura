import { useEffect, type JSX } from "react";

interface Props {
  readonly children: string;
}

/** Heading of the page and title of the browser tab. App moves the focus here
    when the page changes, so that a screen reader reads it. */
export default function PageHeading({ children }: Props): JSX.Element {
  useEffect(() => {
    document.title = `${children} · Observador de coyuntura`;
  }, [children]);
  return <h1 tabIndex={-1}>{children}</h1>;
}
