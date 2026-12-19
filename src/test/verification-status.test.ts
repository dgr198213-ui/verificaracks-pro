import { describe, expect, it } from "vitest";
import {
  ENTITY_CONFIG,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_VALUES,
  isVerifiedStatus,
  verificationStatusLabel,
} from "../lib/domain";

describe("vocabulario de estados de fiabilidad", () => {
  it("incluye los seis estados definidos por GSA y la revisión en curso", () => {
    expect(VERIFICATION_STATUS_VALUES).toEqual(
      expect.arrayContaining([
        "pendiente",
        "en_revision",
        "documentado_no_validado",
        "verificado",
        "contradictorio",
        "estimado",
        "rechazado",
      ]),
    );
    expect(new Set(VERIFICATION_STATUS_VALUES).size).toBe(VERIFICATION_STATUSES.length);
  });

  it("solo «verificado» cuenta como dato verificado", () => {
    expect(isVerifiedStatus("verificado")).toBe(true);
    for (const status of VERIFICATION_STATUS_VALUES.filter((value) => value !== "verificado")) {
      expect(isVerifiedStatus(status)).toBe(false);
    }
    expect(isVerifiedStatus(undefined)).toBe(false);
  });

  it("los formularios de documentos, evidencias, componentes y cargas ofrecen todos los estados", () => {
    for (const entity of [
      "technical_documents",
      "evidence_sources",
      "components",
      "load_tables",
    ] as const) {
      const field = ENTITY_CONFIG[entity].fields.find((item) => item.key === "verification_status");
      expect(field?.options).toEqual([...VERIFICATION_STATUS_VALUES]);
    }
  });

  it("muestra una etiqueta legible y conserva valores desconocidos", () => {
    expect(verificationStatusLabel("documentado_no_validado")).toBe("Documentado, no validado");
    expect(verificationStatusLabel("valor_antiguo")).toBe("valor antiguo");
  });
});
