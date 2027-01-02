import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
} from "react";
import { isPlaceable, type Standing } from "../api/situation";
import { placeOf } from "../format/drawing";
import { NAME_HEIGHT, placeNames, type Frame } from "../format/placeNames";
import { TREND_TEXTS, goodOrBad } from "../format/situationTexts";
import { useNameFont } from "../nameFont";
import { NameLink, type MomentProps } from "./SituationNames";

/** Height of the map and of the strips of its corners. The dots stay a little
    further in, so that none goes over the text of a corner. */
export const MAP_HEIGHT = 640;
export const STRIP = 40;
const INSET = 12;
/** From the sides to the first and the last dot, and to the names. */
const SIDE = 20;
const EDGE = 8;
/** How much wider a name can be in our font than in the system one. */
const LATE_ROOM = 1.08;

interface Sizes {
  readonly width: number;
  readonly names: Partial<Record<Standing["id"], number>>;
}

function px(value: number): string {
  return `${String(value)}px`;
}

/** Up, better than usual; to the right, better than a year before. The drawing
    is hidden from a screen reader: the names are the list that it reads, in the
    order of the API. */
export default function SituationMap({
  names,
  moment,
}: MomentProps): JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState<Sizes | null>(null);
  const font = useNameFont();
  const items = moment.indicators.filter(isPlaceable);
  const shown = items.map(({ id }) => id).join();

  // The names cannot be placed before knowing how long they are in their font.
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null || font === "waiting") {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      const measured: Partial<Record<string, number>> = {};
      for (const link of element.querySelectorAll<HTMLElement>("[data-id]")) {
        measured[link.dataset.id ?? ""] = Math.ceil(
          link.offsetWidth * (font === "late" ? LATE_ROOM : 1),
        );
      }
      setSizes({ width: element.clientWidth, names: measured });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [font, shown]);

  const frame: Frame = {
    width: sizes?.width ?? 0,
    height: MAP_HEIGHT,
    strip: STRIP,
    edge: EDGE,
  };
  const top = STRIP + INSET;
  // Scaling a drawing is not calculating (rule P1).
  const spots = items.map((item) => ({
    x:
      SIDE +
      placeOf(item.position_change, -100, 100) * (frame.width - 2 * SIDE),
    y: top + (1 - placeOf(item.position, 0, 100)) * (MAP_HEIGHT - 2 * top),
    width: sizes?.names[item.id] ?? 0,
  }));
  const places = sizes === null ? [] : placeNames(spots, frame);

  return (
    <div className="map">
      <div className="map-heights" aria-hidden="true">
        <span>↑ Mejor que de costumbre</span>
        <span>↓ Peor que de costumbre</span>
      </div>
      <div
        ref={box}
        className="map-box"
        style={{ "--map-height": px(MAP_HEIGHT) } as CSSProperties}
      >
        <div aria-hidden="true">
          <div
            className="map-same"
            style={{
              left: `calc(${px(SIDE)} + (100% - ${px(2 * SIDE)}) * 0.475)`,
              width: `calc((100% - ${px(2 * SIDE)}) * 0.05)`,
            }}
          />
          <span className="map-corner at-top at-left">Bien, pero a peor</span>
          <span className="map-corner at-top at-right">Bien y a mejor</span>
          <span className="map-corner at-bottom at-left">Mal y a peor</span>
          <span className="map-corner at-bottom at-right">
            Mal, pero a mejor
          </span>
          {sizes !== null && (
            <svg className="map-lines">
              {items.map(({ id, is_good }, index) => {
                const line = places[index]?.line;
                return (
                  line && (
                    <line
                      key={id}
                      className={is_good ? "good" : "bad"}
                      {...line}
                    />
                  )
                );
              })}
            </svg>
          )}
          {sizes !== null &&
            items.map(({ id, is_good }, index) => (
              <span
                key={id}
                className={`map-dot ${is_good ? "good" : "bad"}`}
                style={{
                  left: px(spots[index]?.x ?? 0),
                  top: px(spots[index]?.y ?? 0),
                }}
              />
            ))}
        </div>
        <ul aria-label="Indicadores">
          {items.map(({ id, is_good, trend }, index) => {
            const place = places[index];
            return (
              <li
                key={id}
                className={`name ${is_good ? "good" : "bad"}${place ? "" : " is-waiting"}`}
                style={
                  place
                    ? {
                        left: px(place.left),
                        top: px(place.top),
                        width: px(spots[index]?.width ?? 0),
                        height: px(NAME_HEIGHT),
                        textAlign: place.side,
                      }
                    : undefined
                }
              >
                <span data-id={id}>
                  <NameLink id={id} names={names} />
                </span>
                <span className="visually-hidden">
                  : {goodOrBad(is_good)}, {TREND_TEXTS[trend]}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="map-changes" aria-hidden="true">
        <span>← Ha ido a peor en un año</span>
        <span>Casi igual</span>
        <span>Ha ido a mejor en un año →</span>
      </div>
    </div>
  );
}
