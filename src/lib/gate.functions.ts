import { z } from "zod";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { getGateSession, passwordMatches } from "./gate.server";

export const getSiteAccess = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const configured = Boolean(process.env["SITE_PASSWORD"]);
  if (!configured) return { configured: false, unlocked: false };
  const session = await getGateSession();
  return { configured: true, unlocked: session.data.unlocked === true };
});

export const unlockSite = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    const expected = process.env["SITE_PASSWORD"];
    if (!expected) return { ok: false as const, configured: false as const };
    if (!passwordMatches(data.password, expected)) return { ok: false as const, configured: true as const };
    const session = await getGateSession();
    await session.update({ unlocked: true });
    return { ok: true as const, configured: true as const };
  });

export const lockSite = createServerFn({ method: "POST" }).handler(async () => {
  const session = await getGateSession();
  await session.clear();
  return { ok: true as const };
});