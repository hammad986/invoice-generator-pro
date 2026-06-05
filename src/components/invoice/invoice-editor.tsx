import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Plus, Trash2, Upload, Save, Download, ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";

import type { Invoice, InvoiceItem, InvoiceStatus, InvoiceType, Currency } from "@/lib/types";
import { computeInvoiceTotals, formatCurrency, generateId, addDays } from "@/lib/utils";
import { useInvoiceStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { LivePreview } from "./live-preview";

type Props = { invoice: Invoice };

export function InvoiceEditor({ invoice: initial }: Props) {
  const navigate = useNavigate();
  const updateInvoice = useInvoiceStore((s) => s.updateInvoice);
  const [draft, setDraft] = useState<Invoice>(initial);
  const [savingState, setSavingState] = useState<"idle" | "saving" | "saved">("idle");
  const [downloading, setDownloading] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstRender = useRef(true);

  // Sync from incoming invoice id change
  useEffect(() => {
    setDraft(initial);
    firstRender.current = true;
  }, [initial]);

  // Debounced auto-save
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSavingState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      updateInvoice(draft.id, draft);
      setSavingState("saved");
      setTimeout(() => setSavingState("idle"), 1500);
    }, 2000);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [draft, updateInvoice]);

  // Manual save (Ctrl/Cmd+S)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  function patch(p: Partial<Invoice>) {
    setDraft((d) => ({ ...d, ...p }));
  }

  function handleSave() {
    if (!draft.from.businessName.trim()) return toast.error("Business name is required");
    if (!draft.to.name.trim()) return toast.error("Client name is required");
    if (!draft.items.some((i) => i.description.trim()))
      return toast.error("Add at least one line item");
    updateInvoice(draft.id, draft);
    setSavingState("saved");
    toast.success("Invoice saved");
    setTimeout(() => setSavingState("idle"), 1500);
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      const { downloadInvoicePDF } = await import("./pdf-document");
      await downloadInvoicePDF(draft);
      toast.success("PDF downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="h-14 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/invoices" })}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Invoices</span>
          </Button>
          <div className="hidden md:block h-5 w-px bg-border" />
          <div className="hidden md:flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-primary" />
            <span className="text-sm font-semibold">Invoice Generator Pro</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground mr-2 min-w-[60px] text-right">
            {savingState === "saving" ? "Saving..." : savingState === "saved" ? "Saved ✓" : ""}
          </span>
          <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
            <Save className="h-4 w-4" /> Save
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={downloading} className="gap-1.5">
            <Download className="h-4 w-4" />
            {downloading ? "Generating..." : "Download PDF"}
          </Button>
        </div>
      </header>

      {/* Split */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Form (left ~55%) */}
        <div className="lg:w-[55%] overflow-y-auto p-4 md:p-6 space-y-5 bg-background border-b lg:border-b-0 lg:border-r border-border">
          <SectionMeta draft={draft} patch={patch} />
          <SectionFrom draft={draft} patch={patch} />
          <SectionTo draft={draft} patch={patch} />
          <SectionItems draft={draft} patch={patch} />
          <SectionTotals draft={draft} patch={patch} />
          <SectionAdditional draft={draft} patch={patch} />
        </div>

        {/* Preview (right ~45%) */}
        <div className="lg:w-[45%] overflow-y-auto p-4 md:p-6 bg-muted/40">
          <LivePreview invoice={draft} />
        </div>
      </div>
    </div>
  );
}

/* ---------- Card primitive ---------- */
function Card({
  title,
  children,
  description,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 md:p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

/* ---------- Meta ---------- */
function SectionMeta({ draft, patch }: { draft: Invoice; patch: (p: Partial<Invoice>) => void }) {
  return (
    <Card title="Invoice Details">
      <div className="flex items-center gap-1 p-1 bg-muted rounded-md w-fit mb-4">
        {(["invoice", "quotation"] as InvoiceType[]).map((t) => (
          <button
            key={t}
            onClick={() => {
              const prefix = t === "quotation" ? "QUO" : "INV";
              const numPart = draft.invoiceNumber.replace(/^(INV|QUO)/, "");
              patch({ type: t, invoiceNumber: `${prefix}${numPart}` });
            }}
            className={cn(
              "px-3 py-1 text-xs font-medium rounded transition-colors capitalize",
              draft.type === t
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Number">
          <Input
            value={draft.invoiceNumber}
            onChange={(e) => patch({ invoiceNumber: e.target.value })}
          />
        </Field>
        <Field label="Status">
          <Select value={draft.status} onValueChange={(v) => patch({ status: v as InvoiceStatus })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Issue Date">
          <Input
            type="date"
            value={draft.issueDate}
            onChange={(e) =>
              patch({ issueDate: e.target.value, dueDate: addDays(e.target.value, 15) })
            }
          />
        </Field>
        <Field label="Due Date">
          <Input
            type="date"
            value={draft.dueDate}
            onChange={(e) => patch({ dueDate: e.target.value })}
          />
        </Field>
      </div>
    </Card>
  );
}

/* ---------- From ---------- */
function SectionFrom({ draft, patch }: { draft: Invoice; patch: (p: Partial<Invoice>) => void }) {
  const fromPatch = (k: keyof Invoice["from"], v: string) =>
    patch({ from: { ...draft.from, [k]: v } });

  function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => fromPatch("logo", reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <Card title="From — Your Business">
      <div className="mb-4">
        {draft.from.logo ? (
          <div className="flex items-center gap-3">
            <img
              src={draft.from.logo}
              alt="logo"
              className="h-14 w-auto rounded border border-border bg-muted/30 object-contain p-1"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fromPatch("logo", "")}
              className="gap-1"
            >
              <X className="h-3.5 w-3.5" /> Remove
            </Button>
          </div>
        ) : (
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-border cursor-pointer text-xs text-muted-foreground hover:bg-muted/50 transition-colors">
            <Upload className="h-3.5 w-3.5" />
            Upload logo
            <input type="file" accept="image/*" className="hidden" onChange={handleLogo} />
          </label>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Business Name">
          <Input
            value={draft.from.businessName}
            onChange={(e) => fromPatch("businessName", e.target.value)}
          />
        </Field>
        <Field label="Owner Name">
          <Input
            value={draft.from.ownerName}
            onChange={(e) => fromPatch("ownerName", e.target.value)}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={draft.from.email}
            onChange={(e) => fromPatch("email", e.target.value)}
          />
        </Field>
        <Field label="Phone">
          <Input value={draft.from.phone} onChange={(e) => fromPatch("phone", e.target.value)} />
        </Field>
        <Field label="Address Line 1" className="sm:col-span-2">
          <Input
            value={draft.from.addressLine1}
            onChange={(e) => fromPatch("addressLine1", e.target.value)}
          />
        </Field>
        <Field label="Address Line 2" className="sm:col-span-2">
          <Input
            value={draft.from.addressLine2}
            onChange={(e) => fromPatch("addressLine2", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-3">
        <Field label="City">
          <Input value={draft.from.city} onChange={(e) => fromPatch("city", e.target.value)} />
        </Field>
        <Field label="State">
          <Input value={draft.from.state} onChange={(e) => fromPatch("state", e.target.value)} />
        </Field>
        <Field label="Pincode">
          <Input
            value={draft.from.pincode}
            onChange={(e) => fromPatch("pincode", e.target.value)}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="GST Number (optional)">
          <Input
            value={draft.from.gstNumber}
            onChange={(e) => fromPatch("gstNumber", e.target.value)}
          />
        </Field>
      </div>
    </Card>
  );
}

/* ---------- To ---------- */
function SectionTo({ draft, patch }: { draft: Invoice; patch: (p: Partial<Invoice>) => void }) {
  const toPatch = (k: keyof Invoice["to"], v: string) => patch({ to: { ...draft.to, [k]: v } });
  return (
    <Card title="Bill To — Client">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Client Name">
          <Input value={draft.to.name} onChange={(e) => toPatch("name", e.target.value)} />
        </Field>
        <Field label="Company Name">
          <Input
            value={draft.to.companyName}
            onChange={(e) => toPatch("companyName", e.target.value)}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={draft.to.email}
            onChange={(e) => toPatch("email", e.target.value)}
          />
        </Field>
        <Field label="Phone">
          <Input value={draft.to.phone} onChange={(e) => toPatch("phone", e.target.value)} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <Input
            value={draft.to.addressLine1}
            onChange={(e) => toPatch("addressLine1", e.target.value)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3 mt-3">
        <Field label="City">
          <Input value={draft.to.city} onChange={(e) => toPatch("city", e.target.value)} />
        </Field>
        <Field label="State">
          <Input value={draft.to.state} onChange={(e) => toPatch("state", e.target.value)} />
        </Field>
        <Field label="Pincode">
          <Input value={draft.to.pincode} onChange={(e) => toPatch("pincode", e.target.value)} />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="GST Number (optional)">
          <Input
            value={draft.to.gstNumber}
            onChange={(e) => toPatch("gstNumber", e.target.value)}
          />
        </Field>
      </div>
    </Card>
  );
}

/* ---------- Items ---------- */
function SectionItems({ draft, patch }: { draft: Invoice; patch: (p: Partial<Invoice>) => void }) {
  function update(idx: number, key: keyof InvoiceItem, value: string | number) {
    const items = draft.items.map((it, i) => {
      if (i !== idx) return it;
      const next: InvoiceItem = { ...it, [key]: value };
      next.amount = (Number(next.qty) || 0) * (Number(next.rate) || 0);
      return next;
    });
    patch({ items });
  }
  function add() {
    patch({
      items: [...draft.items, { id: generateId(), description: "", qty: 1, rate: 0, amount: 0 }],
    });
  }
  function remove(idx: number) {
    if (draft.items.length <= 1) {
      patch({ items: [{ id: generateId(), description: "", qty: 1, rate: 0, amount: 0 }] });
      return;
    }
    patch({ items: draft.items.filter((_, i) => i !== idx) });
  }

  return (
    <Card title="Line Items">
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="text-left font-medium pb-2 px-1 w-8">#</th>
              <th className="text-left font-medium pb-2 px-1">Description</th>
              <th className="text-right font-medium pb-2 px-1 w-20">Qty</th>
              <th className="text-right font-medium pb-2 px-1 w-28">Rate</th>
              <th className="text-right font-medium pb-2 px-1 w-32">Amount</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {draft.items.map((it, i) => (
              <tr key={it.id} className="border-t border-border">
                <td className="py-2 px-1 text-xs text-muted-foreground">{i + 1}</td>
                <td className="py-2 px-1">
                  <Input
                    value={it.description}
                    placeholder="Item or service"
                    onChange={(e) => update(i, "description", e.target.value)}
                  />
                </td>
                <td className="py-2 px-1">
                  <Input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) => update(i, "qty", Number(e.target.value))}
                    className="text-right"
                  />
                </td>
                <td className="py-2 px-1">
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={it.rate}
                    onChange={(e) => update(i, "rate", Number(e.target.value))}
                    className="text-right"
                  />
                </td>
                <td className="py-2 px-1 text-right text-sm tabular-nums">
                  {formatCurrency((it.qty || 0) * (it.rate || 0), draft.currency)}
                </td>
                <td className="py-2 px-1">
                  <button
                    onClick={() => remove(i)}
                    className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label="Delete row"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="outline" size="sm" onClick={add} className="mt-3 gap-1.5">
        <Plus className="h-3.5 w-3.5" /> Add Item
      </Button>
    </Card>
  );
}

/* ---------- Totals ---------- */
function SectionTotals({ draft, patch }: { draft: Invoice; patch: (p: Partial<Invoice>) => void }) {
  const totals = useMemo(() => computeInvoiceTotals(draft), [draft]);
  return (
    <Card title="Totals">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Currency">
          <Select value={draft.currency} onValueChange={(v) => patch({ currency: v as Currency })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tax / GST">
          <Select
            value={String(draft.taxRate)}
            onValueChange={(v) => patch({ taxRate: Number(v) })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[0, 5, 12, 18, 28].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}%
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="mt-3">
        <Label className="text-xs font-medium text-muted-foreground">Discount</Label>
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-md">
            {(["percent", "flat"] as const).map((t) => (
              <button
                key={t}
                onClick={() => patch({ discount: { ...draft.discount, type: t } })}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded",
                  draft.discount.type === t ? "bg-background shadow-sm" : "text-muted-foreground",
                )}
              >
                {t === "percent" ? "%" : "₹"}
              </button>
            ))}
          </div>
          <Input
            type="number"
            min={0}
            value={draft.discount.value}
            onChange={(e) =>
              patch({ discount: { ...draft.discount, value: Number(e.target.value) } })
            }
            className="max-w-32"
          />
        </div>
      </div>

      <div className="mt-5 space-y-1.5 text-sm border-t border-border pt-4">
        <Row label="Subtotal" value={formatCurrency(totals.subtotal, draft.currency)} />
        {totals.discountAmount > 0 && (
          <Row
            label="Discount"
            value={`- ${formatCurrency(totals.discountAmount, draft.currency)}`}
            valueClass="text-destructive"
          />
        )}
        {draft.taxRate > 0 && (
          <Row
            label={`Tax (${draft.taxRate}%)`}
            value={formatCurrency(totals.taxAmount, draft.currency)}
          />
        )}
        <div className="flex justify-between items-baseline pt-2 mt-2 border-t border-border">
          <span className="text-sm font-semibold">Total</span>
          <span className="text-xl font-bold text-primary tabular-nums">
            {formatCurrency(totals.total, draft.currency)}
          </span>
        </div>
      </div>
    </Card>
  );
}

function Row({
  label,
  value,
  valueClass = "",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("tabular-nums", valueClass)}>{value}</span>
    </div>
  );
}

/* ---------- Additional ---------- */
function SectionAdditional({
  draft,
  patch,
}: {
  draft: Invoice;
  patch: (p: Partial<Invoice>) => void;
}) {
  return (
    <Card title="Additional">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Field label="Notes">
          <Textarea
            rows={4}
            value={draft.notes}
            onChange={(e) => patch({ notes: e.target.value })}
            placeholder="Thank you for your business!"
          />
        </Field>
        <Field label="Bank Details">
          <Textarea
            rows={4}
            value={draft.bankDetails}
            onChange={(e) => patch({ bankDetails: e.target.value })}
            placeholder={"Bank: HDFC Bank\nAcc No: XXXX\nIFSC: HDFC0001234"}
          />
        </Field>
      </div>
    </Card>
  );
}
