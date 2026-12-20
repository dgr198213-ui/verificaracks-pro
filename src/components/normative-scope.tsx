import { NORM_REFERENCES } from "../lib/norm-references";
import {
  ARTICLE_TITLE,
  VERIFICATION_SCOPE,
  type ScopeArea,
  type ScopeItem,
} from "../lib/verification-scope";
import { Notice, PageHeader, StatusBadge } from "./ui-kit";

const NOT_EVALUABLE_CODES = new Set(["APR-UPRIGHT", "APR-BASE"]);

function EngineCoverage({ item }: { item: ScopeItem }) {
  if (item.engineCode === null) {
    return <span className="status-badge bg-warning text-warning-foreground">No implementado</span>;
  }
  if (NOT_EVALUABLE_CODES.has(item.engineCode)) {
    return (
      <span className="status-badge bg-warning text-warning-foreground">
        Declarado no evaluable
      </span>
    );
  }
  return <span className="status-badge bg-info text-info-foreground">Preliminar, aislado</span>;
}

const AREAS: ScopeArea[] = [
  "Análisis global",
  "Elementos",
  "Acciones y combinaciones",
  "Tolerancias, uso y mantenimiento",
];

export function NormativeScope() {
  return (
    <div>
      <PageHeader
        eyebrow="Alcance normativo"
        title="Qué se comprueba y qué no"
        description="Cobertura del motor APR preliminar frente a las comprobaciones que describe la documentación aportada, y referencias normativas pendientes de contraste."
      />

      <Notice title="Fuente secundaria, sin contrastar con la norma" tone="warning">
        Las comprobaciones proceden de un artículo divulgativo («{ARTICLE_TITLE}») y de una
        investigación de herramientas, no de la norma original. Esta pantalla describe el alcance
        del motor y no acredita cumplimiento normativo. Mientras falten el análisis global y la
        verificación de bastidores, bases y anclajes, el sistema no emite capacidad admisible.
      </Notice>

      <section className="panel mt-5 overflow-x-auto">
        <div className="p-5 pb-3">
          <p className="eyebrow">Cobertura de comprobaciones</p>
          <h2 className="mt-1 text-base font-semibold">
            Motor APR preliminar frente al alcance descrito
          </h2>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Área</th>
              <th>Comprobación</th>
              <th>Fuente</th>
              <th>Motor</th>
              <th>Limitación</th>
            </tr>
          </thead>
          <tbody>
            {AREAS.flatMap((area) =>
              VERIFICATION_SCOPE.filter((item) => item.area === area).map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap text-muted-foreground">{item.area}</td>
                  <td>{item.name}</td>
                  <td className="mono-value whitespace-nowrap">{item.reference}</td>
                  <td>
                    <EngineCoverage item={item} />
                  </td>
                  <td className="text-muted-foreground">{item.gap}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </section>

      <section className="panel mt-5 overflow-x-auto">
        <div className="p-5 pb-3">
          <p className="eyebrow">Referencias normativas citadas</p>
          <h2 className="mt-1 text-base font-semibold">Pendientes de contraste con la norma</h2>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Norma</th>
              <th>Alcance según la fuente</th>
              <th>Ediciones citadas</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {NORM_REFERENCES.map((norm) => (
              <tr key={norm.code}>
                <td className="whitespace-nowrap font-medium">
                  {norm.code}
                  {norm.title ? (
                    <span className="mt-1 block max-w-64 whitespace-normal text-xs font-normal text-muted-foreground">
                      {norm.title}
                    </span>
                  ) : null}
                </td>
                <td>
                  {norm.scope}
                  {norm.note ? (
                    <span className="mt-1 block text-xs text-muted-foreground">{norm.note}</span>
                  ) : null}
                </td>
                <td className="text-muted-foreground">
                  {norm.editionsMentioned.length > 0
                    ? norm.editionsMentioned.join(" · ")
                    : "Sin indicar"}
                </td>
                <td>
                  <StatusBadge status={norm.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
