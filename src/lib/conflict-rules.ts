type Payload = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Reglas de una contradicción entre fuentes. Devuelve el mensaje de error o null si el registro es coherente.
 * Una contradicción necesita dos fuentes distintas y dos valores realmente distintos, y para darla por
 * resuelta hay que dejar escrito quién la resolvió, cuándo y con qué criterio.
 */
export function validateConflict(payload: Payload): string | null {
  const sourceA = text(payload["source_a_id"]);
  const sourceB = text(payload["source_b_id"]);
  if (sourceA && sourceA === sourceB)
    return "Las dos fuentes de una contradicción deben ser distintas.";

  const valueA = text(payload["value_a"]).toLowerCase();
  const valueB = text(payload["value_b"]).toLowerCase();
  if (valueA && valueA === valueB)
    return "Los dos valores coinciden: no hay contradicción que registrar.";

  if (payload["conflict_status"] === "resuelta") {
    if (!text(payload["resolution"]) || !text(payload["resolved_by"]) || !payload["resolved_at"]) {
      return "Una contradicción resuelta necesita resolución, responsable y fecha.";
    }
  }
  return null;
}
