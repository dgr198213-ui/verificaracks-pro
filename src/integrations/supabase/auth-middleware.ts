import { createServerClient } from "@supabase/ssr";
import { createMiddleware } from "@tanstack/react-start";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import type { Database } from "./types";

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const supabaseUrl = process.env["SUPABASE_URL"];
    const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];

    if (!supabaseUrl || !publishableKey) {
      const missing = [
        ...(!supabaseUrl ? ["SUPABASE_URL"] : []),
        ...(!publishableKey ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
      ];
      throw new Error(`Missing Supabase environment variable(s): ${missing.join(", ")}.`);
    }

    const supabase = createServerClient<Database>(supabaseUrl, publishableKey, {
      cookies: {
        getAll() {
          return Object.entries(getCookies()).map(([name, value]) => ({ name, value }));
        },
        setAll(cookies, headers) {
          cookies.forEach(({ name, value, options }) => setCookie(name, value, options));
          Object.entries(headers).forEach(([name, value]) => setResponseHeader(name, value));
        },
      },
    });

    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims?.sub) {
      throw new Error("Unauthorized: sesión no válida o caducada.");
    }

    return next({
      context: {
        supabase,
        userId: claims.sub,
        claims,
      },
    });
  },
);
