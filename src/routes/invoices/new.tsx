import { useEffect, useRef } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useInvoiceStore, blankInvoice } from "@/lib/store";

export const Route = createFileRoute("/invoices/new")({
  head: () => ({ meta: [{ title: "New Invoice — Invoice Generator Pro" }] }),
  component: NewInvoice,
});

function NewInvoice() {
  const navigate = useNavigate();
  const hydrated = useInvoiceStore((s) => s.hydrated);
  const invoices = useInvoiceStore((s) => s.invoices);
  const createInvoice = useInvoiceStore((s) => s.createInvoice);
  const created = useRef(false);

  useEffect(() => {
    if (!hydrated || created.current) return;
    created.current = true;
    const inv = createInvoice(blankInvoice("invoice", invoices));
    navigate({ to: "/invoices/$id", params: { id: inv.id }, replace: true });
  }, [hydrated, invoices, createInvoice, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
      Preparing a fresh invoice…
    </div>
  );
}
