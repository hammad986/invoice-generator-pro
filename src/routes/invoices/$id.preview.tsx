import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Edit, Download, Printer } from "lucide-react";
import { toast } from "sonner";

import { useInvoiceStore } from "@/lib/store";
import { LivePreview } from "@/components/invoice/live-preview";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/invoices/$id/preview")({
  head: () => ({ meta: [{ title: "Preview Invoice — Invoice Generator Pro" }] }),
  component: PreviewPage,
});

function PreviewPage() {
  const { id } = Route.useParams();
  const hydrated = useInvoiceStore((s) => s.hydrated);
  const invoice = useInvoiceStore((s) => s.invoices.find((i) => i.id === id));
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!invoice) return;
    setDownloading(true);
    try {
      const { downloadInvoicePDF } = await import("@/components/invoice/pdf-document");
      await downloadInvoicePDF(invoice);
      toast.success("PDF downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    } finally {
      setDownloading(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm">
        <Link to="/invoices" className="text-primary underline">
          Invoice not found · back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border no-print">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/invoices"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/invoices/$id" params={{ id: invoice.id }}>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Edit className="h-4 w-4" /> Edit
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1.5">
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button size="sm" onClick={handleDownload} disabled={downloading} className="gap-1.5">
              <Download className="h-4 w-4" /> {downloading ? "Generating..." : "Download PDF"}
            </Button>
          </div>
        </div>
      </header>
      <div className="py-8 px-4">
        <LivePreview invoice={invoice} />
      </div>
    </div>
  );
}
