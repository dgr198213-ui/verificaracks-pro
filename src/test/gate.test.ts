import { describe, expect, it } from "vitest";
import { passwordMatches } from "../lib/gate.server";

describe("comprobación de la contraseña compartida", () => {
  it("acepta únicamente la contraseña esperada", () => {
    expect(passwordMatches("contraseña de prueba", "contraseña de prueba")).toBe(true);
    expect(passwordMatches("otra contraseña", "contraseña de prueba")).toBe(false);
  });

  it("no falla cuando las longitudes son distintas", () => {
    expect(passwordMatches("corta", "una contraseña mucho más larga")).toBe(false);
    expect(passwordMatches("", "una contraseña mucho más larga")).toBe(false);
  });
});
