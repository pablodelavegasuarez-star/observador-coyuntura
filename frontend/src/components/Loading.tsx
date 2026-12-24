import { useEffect, useState, type JSX } from "react";

export const SLOW_NOTICE_MS = 5_000;

export default function Loading(): JSX.Element {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSlow(true);
    }, SLOW_NOTICE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <section className="card" role="status">
      <p>Cargando los datos…</p>
      {slow && (
        <p>
          El servidor se apaga cuando nadie lo usa y puede tardar alrededor de
          un minuto en arrancar. No hace falta que recargues la página.
        </p>
      )}
    </section>
  );
}
