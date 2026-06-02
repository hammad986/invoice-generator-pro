import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/invoices/$id")({
  component: () => <Outlet />,
});
