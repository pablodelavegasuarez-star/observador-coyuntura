import type { JSX } from "react";
import { Link } from "wouter";
import { INDEX_PATH } from "../pages";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";

export default function NotFoundScreen(): JSX.Element {
  return (
    <PageLayout header={<PageHeading>Página no encontrada</PageHeading>}>
      <p>Esta dirección no existe. Puede que el enlace esté mal escrito.</p>
      <p>
        <Link href={INDEX_PATH}>Ver los indicadores</Link>
      </p>
    </PageLayout>
  );
}
