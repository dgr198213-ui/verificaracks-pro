import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/fabricantes")({
  beforeLoad: () => {
    throw redirect({ to: "/biblioteca" });
  },
});
