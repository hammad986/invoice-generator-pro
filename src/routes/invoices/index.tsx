import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus, FileText, Search, Edit, Download, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";

import { AppShell, Topbar } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useInvoiceStore, getInvoiceTotal, blankInvoice } from "@/lib/store";
import type { Invoice, InvoiceStatus } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

export const Route = createFileRoute("/invoices/")({
  head: () => ({
    meta: [
      { title: "Invoices — Invoice Generator Pro" },
      { name: "description", content: "Manage all your invoices and quotations." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const hydrated = useInvoiceStore((s) => s.hydrated);
  const invoices = useInvoiceStore((s) => s.invoices);
  const deleteInvoice = useInvoiceStore((s) => s.deleteInvoice);
  const createInvoice = useInvoiceStore((s) => s.createInvoice);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | InvoiceStatus>("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "all" && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.to.name.toLowerCase().includes(q) ||
        inv.to.companyName.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, statusFilter]);

  const stats = useMemo(() => {
    const totals = invoices.map((i) => ({ inv: i, total: getInvoiceTotal(i) }));
    const totalValue = totals.reduce((s, t) => s + t.total, 0);
    const paid = totals.filter((t) => t.inv.status === "paid");
    const outstanding = totals.filter((t) => ["draft", "sent", "overdue"].includes(t.inv.status));
    return {
      count: invoices.length,
      totalValue,
      paidCount: paid.length,
      paidSum: paid.reduce((s, t) => s + t.total, 0),
      outCount: outstanding.length,
      outSum: outstanding.reduce((s, t) => s + t.total, 0),
    };
  }, [invoices]);

  function handleNew() {
    const inv = createInvoice(blankInvoice("invoice", invoices));
    navigate({ to: "/invoices/$id", params: { id: inv.id } });
  }

  async function handleDownload(inv: Invoice) {
    setDownloadingId(inv.id);
    try {
      const { downloadInvoicePDF } = await import("@/components/invoice/pdf-document");
      await downloadInvoicePDF(inv);
      toast.success("PDF downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <AppShell>
      <Topbar
        title="Invoices"
        actions={
          <Button onClick={handleNew} className="gap-1.5">
            <Plus className="h-4 w-4" /> New Invoice
          </Button>
        }
      />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Total Invoices" value={hydrated ? String(stats.count) : "—"} />
          <StatCard label="Total Value" value={hydrated ? formatCurrency(stats.totalValue) : "—"} />
          <StatCard
            label="Paid"
            value={hydrated ? `${stats.paidCount}` : "—"}
            sub={hydrated ? formatCurrency(stats.paidSum) : ""}
            accent="success"
          />
          <StatCard
            label="Outstanding"
            value={hydrated ? `${stats.outCount}` : "—"}
            sub={hydrated ? formatCurrency(stats.outSum) : ""}
            accent="warning"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by client or invoice #"
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as "all" | InvoiceStatus)}
          >
            <SelectTrigger className="sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead className="bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Invoice #</th>
                  <th className="text-left font-medium px-4 py-3">Client</th>
                  <th className="text-left font-medium px-4 py-3">Type</th>
                  <th className="text-left font-medium px-4 py-3">Date</th>
                  <th className="text-left font-medium px-4 py-3">Due</th>
                  <th className="text-right font-medium px-4 py-3">Amount</th>
                  <th className="text-left font-medium px-4 py-3">Status</th>
                  <th className="text-right font-medium px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {!hydrated &&
                  [0, 1, 2].map((i) => (
                    <tr key={i} className="border-t border-border">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))}

                {hydrated && filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-16">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <h3 className="text-sm font-semibold">No invoices yet</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Create your first invoice to get started.
                        </p>
                        <Button onClick={handleNew} size="sm" className="mt-4 gap-1.5">
                          <Plus className="h-3.5 w-3.5" /> Create your first invoice
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}

                {hydrated &&
                  filtered.map((inv) => (
                    <tr
                      key={inv.id}
                      className="border-t border-border hover:bg-muted/40 transition-colors cursor-pointer"
                      onClick={() => navigate({ to: "/invoices/$id", params: { id: inv.id } })}
                    >
                      <td className="px-4 py-3 font-medium">{inv.invoiceNumber}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{inv.to.name || "—"}</div>
                        {inv.to.companyName && (
                          <div className="text-xs text-muted-foreground">{inv.to.companyName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge type={inv.type} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatDate(inv.issueDate)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.dueDate)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(getInvoiceTotal(inv), inv.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {confirmDelete === inv.id ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="text-xs text-muted-foreground mr-1">Delete?</span>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7 px-2"
                              onClick={() => {
                                deleteInvoice(inv.id);
                                setConfirmDelete(null);
                                toast.success("Invoice deleted");
                              }}
                            >
                              Yes
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => setConfirmDelete(null)}
                            >
                              No
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-0.5">
                            <Link
                              to="/invoices/$id/preview"
                              params={{ id: inv.id }}
                              aria-label="Preview"
                              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              to="/invoices/$id"
                              params={{ id: inv.id }}
                              aria-label="Edit"
                              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              onClick={() => handleDownload(inv)}
                              disabled={downloadingId === inv.id}
                              aria-label="Download PDF"
                              className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(inv.id)}
                              aria-label="Delete"
                              className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "success" | "warning";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div
        className={cn(
          "text-2xl font-semibold mt-1 tabular-nums",
          accent === "success" && "text-success",
          accent === "warning" && "text-warning",
        )}
      >
        {value}
      </div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

function TypeBadge({ type }: { type: "invoice" | "quotation" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wide",
        type === "invoice"
          ? "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
          : "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
      )}
    >
      {type}
    </span>
  );
}

function StatusBadge({ status }: { status: InvoiceStatus }) {
  const map: Record<InvoiceStatus, string> = {
    draft: "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200",
    sent: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    paid: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
    overdue: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wide",
        map[status],
      )}
    >
      {status}
    </span>
  );
}
