import { describe, expect, it } from "vitest";
import {
  APR_FORM_STEPS,
  firstAprStepWithErrors,
  readAprForm,
  validateAprForm,
} from "../lib/apr-form";

function formWith(values: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

describe("formulario APR progresivo", () => {
  it("señala los campos obligatorios de identificación al continuar", () => {
    const result = validateAprForm(formWith({}), APR_FORM_STEPS[0]?.fields);

    expect(result.data).toBeNull();
    expect(result.errors["configurationName"]).toBe("Escribe un nombre de al menos 3 caracteres.");
    expect(result.errors["runBy"]).toBe("Indica la persona responsable de la ejecución.");
    expect(firstAprStepWithErrors(result.errors)).toBe(0);
  });

  it("rechaza niveles no enteros y localiza el paso de geometría", () => {
    const form = formWith({
      configurationName: "Configuración válida",
      runBy: "Responsable",
      levels: "1.5",
    });
    const result = validateAprForm(form, APR_FORM_STEPS[1]?.fields);

    expect(result.errors["levels"]).toBe("Introduce un número entero mayor que cero.");
    expect(firstAprStepWithErrors(result.errors)).toBe(1);
  });

  it("limita los errores al paso actual sin borrar el resto de entradas", () => {
    const form = formWith({
      configurationName: "Configuración válida",
      runBy: "Responsable",
      levels: "1.5",
    });
    const result = validateAprForm(form, APR_FORM_STEPS[0]?.fields);

    expect(result.errors).toEqual({});
    expect(readAprForm(form).levels).toBe(1.5);
  });

  it("mantiene como ausentes los campos numéricos vacíos", () => {
    const input = readAprForm(
      formWith({ configurationName: "Configuración válida", runBy: "Responsable" }),
    );

    expect(input.spanMm).toBeNull();
    expect(input.palletMassKg).toBeNull();
    expect(input.beamComponentId).toBeNull();
    expect(input.connectionDataVerified).toBe(false);
  });
});
