import type { Invoice } from "@/lib/types";
import { computeInvoiceTotals, formatCurrency, formatDate } from "@/lib/utils";

/**
 * HTML live preview that mirrors the PDF layout. Renders an A4-style sheet.
 */
export function LivePreview({ invoice }: { invoice: Invoice }) {
  const { subtotal, discountAmount, taxAmount, total } = computeInvoiceTotals(invoice);
  const docLabel = invoice.type === "quotation" ? "QUOTATION" : "INVOICE";
  const statusColor: Record<string, string> = {
    draft: "bg-zinc-200 text-zinc-700",
    sent: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    overdue: "bg-red-100 text-red-700",
  };

  return (
    <div
      className="bg-white text-zinc-900 shadow-sm border border-zinc-200 rounded-md mx-auto"
      style={{
        width: "100%",
        maxWidth: 720,
        aspectRatio: "595 / 842",
        padding: "40px",
        fontSize: 11,
        lineHeight: 1.45,
      }}
    >
      {/* Header */}
      <div className="flex justify-between items-start gap-6">
        <div className="flex-1 min-w-0">
          {invoice.from.logo ? (
            <img src={invoice.from.logo} alt="" style={{ height: 48, objectFit: "contain" }} />
          ) : (
            <div className="text-[18px] font-bold text-zinc-900">
              {invoice.from.businessName || "Your Business"}
            </div>
          )}
          <div className="mt-1 text-[10px] text-zinc-500 space-y-0.5">
            {invoice.from.addressLine1 && <div>{invoice.from.addressLine1}</div>}
            {invoice.from.addressLine2 && <div>{invoice.from.addressLine2}</div>}
            <div>
              {[invoice.from.city, invoice.from.state, invoice.from.pincode]
                .filter(Boolean)
                .join(", ")}
            </div>
            {invoice.from.email && <div>{invoice.from.email}</div>}
            {invoice.from.phone && <div>{invoice.from.phone}</div>}
            {invoice.from.gstNumber && <div>GSTIN: {invoice.from.gstNumber}</div>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[26px] font-bold tracking-tight" style={{ color: "#6366f1" }}>
            {docLabel}
          </div>
          <div className="text-[12px] font-semibold mt-1">{invoice.invoiceNumber}</div>
          <div className="text-[10px] text-zinc-600 mt-1">
            Issue: {formatDate(invoice.issueDate)}
          </div>
          <div className="text-[10px] text-zinc-600">Due: {formatDate(invoice.dueDate)}</div>
          <span
            className={`inline-block mt-2 px-2 py-0.5 rounded text-[9px] font-semibold uppercase ${statusColor[invoice.status]}`}
          >
            {invoice.status}
          </span>
        </div>
      </div>

      {/* Bill To */}
      <div className="mt-6 pl-3 border-l-2" style={{ borderColor: "#6366f1" }}>
        <div
          className="text-[9px] uppercase tracking-wider font-semibold"
          style={{ color: "#6366f1" }}
        >
          Bill To
        </div>
        <div className="text-[12px] font-semibold mt-1">{invoice.to.name || "Client name"}</div>
        {invoice.to.companyName && <div className="text-[11px]">{invoice.to.companyName}</div>}
        <div className="text-[10px] text-zinc-500 mt-0.5 space-y-0.5">
          {invoice.to.addressLine1 && <div>{invoice.to.addressLine1}</div>}
          <div>
            {[invoice.to.city, invoice.to.state, invoice.to.pincode].filter(Boolean).join(", ")}
          </div>
          {invoice.to.email && <div>{invoice.to.email}</div>}
          {invoice.to.phone && <div>{invoice.to.phone}</div>}
          {invoice.to.gstNumber && <div>GSTIN: {invoice.to.gstNumber}</div>}
        </div>
      </div>

      <hr className="my-4 border-zinc-200" />

      {/* Items */}
      <table className="w-full" style={{ fontSize: 10 }}>
        <thead>
          <tr style={{ background: "#6366f1", color: "white" }}>
            <th className="text-left py-2 px-2 font-semibold" style={{ width: "5%" }}>
              #
            </th>
            <th className="text-left py-2 px-2 font-semibold" style={{ width: "50%" }}>
              Description
            </th>
            <th className="text-right py-2 px-2 font-semibold" style={{ width: "10%" }}>
              Qty
            </th>
            <th className="text-right py-2 px-2 font-semibold" style={{ width: "17.5%" }}>
              Rate
            </th>
            <th className="text-right py-2 px-2 font-semibold" style={{ width: "17.5%" }}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((it, i) => (
            <tr key={it.id} style={{ background: i % 2 === 0 ? "white" : "#f9fafb" }}>
              <td className="py-1.5 px-2">{i + 1}</td>
              <td className="py-1.5 px-2">
                {it.description || <span className="text-zinc-400">—</span>}
              </td>
              <td className="py-1.5 px-2 text-right">{it.qty}</td>
              <td className="py-1.5 px-2 text-right">
                {formatCurrency(it.rate, invoice.currency)}
              </td>
              <td className="py-1.5 px-2 text-right">
                {formatCurrency((it.qty || 0) * (it.rate || 0), invoice.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mt-4">
        <div className="w-[55%] space-y-1 text-[11px]">
          <Row label="Subtotal" value={formatCurrency(subtotal, invoice.currency)} />
          {discountAmount > 0 && (
            <Row
              label={`Discount${invoice.discount.type === "percent" ? ` (${invoice.discount.value}%)` : ""}`}
              value={`- ${formatCurrency(discountAmount, invoice.currency)}`}
              valueClass="text-red-600"
            />
          )}
          {invoice.taxRate > 0 && (
            <Row
              label={`Tax (${invoice.taxRate}%)`}
              value={formatCurrency(taxAmount, invoice.currency)}
            />
          )}
          <div className="border-t border-zinc-200 my-1.5" />
          <div className="flex justify-between items-baseline">
            <span className="text-[12px] font-semibold">Total</span>
            <span className="text-[16px] font-bold" style={{ color: "#6366f1" }}>
              {formatCurrency(total, invoice.currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Additional */}
      {(invoice.notes || invoice.bankDetails) && (
        <div className="mt-6 grid grid-cols-2 gap-6 text-[10px]">
          {invoice.notes && (
            <div>
              <div className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500">
                Notes
              </div>
              <p className="mt-1 whitespace-pre-wrap text-zinc-700">{invoice.notes}</p>
            </div>
          )}
          {invoice.bankDetails && (
            <div>
              <div className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500">
                Bank Details
              </div>
              <p className="mt-1 whitespace-pre-wrap text-zinc-700">{invoice.bankDetails}</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 pt-3 border-t border-zinc-200 text-[8px] text-zinc-400 text-center">
        Powered by Aetherion Labs
      </div>
    </div>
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
    <div className="flex justify-between">
      <span className="text-zinc-500">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}
