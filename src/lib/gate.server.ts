import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "@tanstack/react-router";
// useSession es una utilidad de servidor de TanStack Start, no un hook de React: el alias evita el falso positivo de react-hooks/rules-of-hooks.
import { useSession as openServerSession } from "@tanstack/react-start/server";

type GateSession = { unlocked?: boolean };

function sessionConfig() {
  const password = process.env["SESSION_SECRET"];
  if (!password) throw new Error("La sesión cifrada del acceso interno no está configurada.");
  return {
    password,
    name: "verificaracks-access",
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      httpOnly: true,
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export function passwordMatches(input: string, expected: string): boolean {
  const inputHash = createHash("sha256").update(input, "utf8").digest();
  const expectedHash = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(inputHash, expectedHash);
}

export async function getGateSession() {
  return openServerSession<GateSession>(sessionConfig());
}

export async function requireUnlocked() {
  const session = await getGateSession();
  if (!process.env["SITE_PASSWORD"] || !session.data.unlocked) throw redirect({ to: "/unlock" });
  return session;
}
