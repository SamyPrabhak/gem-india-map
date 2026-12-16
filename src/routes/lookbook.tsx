import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/lookbook")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/magazine", statusCode: 301 });
  },
});
