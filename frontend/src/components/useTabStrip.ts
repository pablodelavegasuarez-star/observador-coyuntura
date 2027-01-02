import { useLayoutEffect, type FocusEvent, type RefObject } from "react";

/** Only the strip moves, never the page. */
function centre(strip: HTMLElement, tab: Element): void {
  const [outer, inner] = [strip, tab].map((item) =>
    item.getBoundingClientRect(),
  ) as [DOMRect, DOMRect];
  strip.scrollLeft +=
    inner.left + inner.width / 2 - (outer.left + outer.width / 2);
}

/** Says on which sides there are tabs out of sight: the style sheet fades those
    sides. The browser rounds the widths, so one pixel does not count. */
function markHidden(strip: HTMLElement): void {
  const rest = strip.scrollWidth - strip.clientWidth - strip.scrollLeft;
  strip.toggleAttribute("data-more-before", strip.scrollLeft > 1);
  strip.toggleAttribute("data-more-after", rest > 1);
}

/** Where the tabs do not fit, they move inside their strip: the current one, on
    arrival, and the one that gets the focus have to be read whole, away from the
    faded sides. */
export function useTabStrip(
  links: RefObject<HTMLElement | null>,
  currentPath: string | undefined,
): { readonly onFocus: (event: FocusEvent<HTMLElement>) => void } {
  useLayoutEffect(() => {
    const strip = links.current;
    if (strip === null) {
      return undefined;
    }
    const place = (): void => {
      const mark = strip.querySelector("[aria-current]");
      if (mark) {
        centre(strip, mark);
      }
      markHidden(strip);
    };
    const mark = (): void => {
      markHidden(strip);
    };
    place();
    // Also when the letters arrive, which change the width of the tabs.
    const observer = new ResizeObserver(place);
    for (const item of [strip, ...strip.children]) {
      observer.observe(item);
    }
    strip.addEventListener("scroll", mark, { passive: true });
    return () => {
      observer.disconnect();
      strip.removeEventListener("scroll", mark);
    };
  }, [links, currentPath]);

  return {
    onFocus: ({ currentTarget, target }) => {
      // Not with the mouse: the tab would move away from under the click.
      if (target.matches(":focus-visible")) {
        centre(currentTarget, target);
      }
    },
  };
}
