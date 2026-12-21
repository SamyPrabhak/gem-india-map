import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/magazine")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 302 });
  },
});
