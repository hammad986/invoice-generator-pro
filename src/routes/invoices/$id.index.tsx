import { createFileRoute, Link } from "@tanstack/react-router";
import { useInvoiceStore } from "@/lib/store";
import { InvoiceEditor } from "@/components/invoice/invoice-editor";

export const Route = createFileRoute("/invoices/$id/")({
  head: () => ({ meta: [{ title: "Edit Invoice — Invoice Generator Pro" }] }),
  component: EditInvoice,
});

function EditInvoice() {
  const { id } = Route.useParams();
  const hydrated = useInvoiceStore((s) => s.hydrated);
  const invoice = useInvoiceStore((s) => s.invoices.find((i) => i.id === id));

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <h1 className="text-lg font-semibold">Invoice not found</h1>
          <p className="text-sm text-muted-foreground mt-1">
            It may have been deleted or the link is invalid.
          </p>
          <Link
            to="/invoices"
            className="inline-flex mt-4 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm hover:bg-primary/90"
          >
            Back to Invoices
          </Link>
        </div>
      </div>
    );
  }
  return <InvoiceEditor invoice={invoice} />;
}
