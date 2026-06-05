import { Document, Page, Text, View, StyleSheet, Image, Font, pdf } from "@react-pdf/renderer";
import type { Invoice } from "@/lib/types";
import { computeInvoiceTotals, formatCurrency, formatDate } from "@/lib/utils";

// Register Inter font from Fontsource CDN (TTF) for crisp PDF text.
Font.register({
  family: "Inter",
  fonts: [
    {
      src: "https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-400-normal.ttf",
      fontWeight: 400,
    },
    {
      src: "https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-600-normal.ttf",
      fontWeight: 600,
    },
    {
      src: "https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf",
      fontWeight: 700,
    },
  ],
});

const PRIMARY = "#6366f1";
const BORDER = "#e4e4e7";
const MUTED = "#71717a";
const DARK = "#09090b";

const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 10, padding: 40, color: DARK },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  brandName: { fontSize: 18, fontWeight: 700 },
  muted: { color: MUTED, fontSize: 9 },
  docLabel: { fontSize: 28, fontWeight: 700, color: PRIMARY, textAlign: "right" },
  invNum: { fontSize: 13, fontWeight: 700, textAlign: "right", marginTop: 4 },
  metaLine: { fontSize: 10, color: MUTED, textAlign: "right" },
  statusBadge: {
    marginTop: 6,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 3,
    fontSize: 8,
    fontWeight: 700,
    alignSelf: "flex-end",
    textTransform: "uppercase",
  },
  billToBox: {
    marginTop: 22,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: PRIMARY,
    borderLeftStyle: "solid",
  },
  billToLabel: {
    fontSize: 9,
    color: PRIMARY,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    borderBottomStyle: "solid",
    marginVertical: 14,
  },
  thead: {
    flexDirection: "row",
    backgroundColor: PRIMARY,
    color: "white",
    paddingVertical: 6,
    paddingHorizontal: 4,
    fontSize: 9,
    fontWeight: 700,
  },
  tr: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 4, fontSize: 9 },
  cellNum: { width: "5%" },
  cellDesc: { width: "50%" },
  cellQty: { width: "10%", textAlign: "right" },
  cellRate: { width: "17.5%", textAlign: "right" },
  cellAmt: { width: "17.5%", textAlign: "right" },
  totalsBox: { marginTop: 14, alignSelf: "flex-end", width: "50%" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totalLabel: { color: MUTED, fontSize: 10 },
  totalValue: { fontSize: 10 },
  grandLabel: { fontSize: 12, fontWeight: 700 },
  grandValue: { fontSize: 14, fontWeight: 700, color: PRIMARY },
  notesBox: { marginTop: 22, flexDirection: "row", gap: 18 },
  notesCol: { flex: 1 },
  notesLabel: {
    fontSize: 9,
    color: MUTED,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#a1a1aa",
  },
  logo: { height: 48, objectFit: "contain" },
});

const STATUS_BG: Record<string, string> = {
  draft: "#e4e4e7",
  sent: "#dbeafe",
  paid: "#dcfce7",
  overdue: "#fee2e2",
};
const STATUS_FG: Record<string, string> = {
  draft: "#52525b",
  sent: "#1d4ed8",
  paid: "#15803d",
  overdue: "#b91c1c",
};

export function InvoicePDF({ invoice }: { invoice: Invoice }) {
  const { subtotal, discountAmount, taxAmount, total } = computeInvoiceTotals(invoice);
  const docLabel = invoice.type === "quotation" ? "QUOTATION" : "INVOICE";

  return (
    <Document>
      <Page size="A4" style={s.page}>
        {/* Header */}
        <View style={s.between}>
          <View style={{ flex: 1 }}>
            {invoice.from.logo ? (
              <Image src={invoice.from.logo} style={s.logo} />
            ) : (
              <Text style={s.brandName}>{invoice.from.businessName || "Your Business"}</Text>
            )}
            <View style={{ marginTop: 4 }}>
              {invoice.from.addressLine1 ? (
                <Text style={s.muted}>{invoice.from.addressLine1}</Text>
              ) : null}
              {invoice.from.addressLine2 ? (
                <Text style={s.muted}>{invoice.from.addressLine2}</Text>
              ) : null}
              <Text style={s.muted}>
                {[invoice.from.city, invoice.from.state, invoice.from.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
              {invoice.from.email ? <Text style={s.muted}>{invoice.from.email}</Text> : null}
              {invoice.from.phone ? <Text style={s.muted}>{invoice.from.phone}</Text> : null}
              {invoice.from.gstNumber ? (
                <Text style={s.muted}>GSTIN: {invoice.from.gstNumber}</Text>
              ) : null}
            </View>
          </View>
          <View style={{ minWidth: 180 }}>
            <Text style={s.docLabel}>{docLabel}</Text>
            <Text style={s.invNum}>{invoice.invoiceNumber}</Text>
            <Text style={s.metaLine}>Issue Date: {formatDate(invoice.issueDate)}</Text>
            <Text style={s.metaLine}>Due Date: {formatDate(invoice.dueDate)}</Text>
            <Text
              style={[
                s.statusBadge,
                { backgroundColor: STATUS_BG[invoice.status], color: STATUS_FG[invoice.status] },
              ]}
            >
              {invoice.status}
            </Text>
          </View>
        </View>

        {/* Bill To */}
        <View style={s.billToBox}>
          <Text style={s.billToLabel}>Bill To</Text>
          <Text style={{ fontSize: 12, fontWeight: 700, marginTop: 3 }}>
            {invoice.to.name || "Client name"}
          </Text>
          {invoice.to.companyName ? (
            <Text style={{ fontSize: 11 }}>{invoice.to.companyName}</Text>
          ) : null}
          {invoice.to.addressLine1 ? <Text style={s.muted}>{invoice.to.addressLine1}</Text> : null}
          <Text style={s.muted}>
            {[invoice.to.city, invoice.to.state, invoice.to.pincode].filter(Boolean).join(", ")}
          </Text>
          {invoice.to.email ? <Text style={s.muted}>{invoice.to.email}</Text> : null}
          {invoice.to.phone ? <Text style={s.muted}>{invoice.to.phone}</Text> : null}
          {invoice.to.gstNumber ? <Text style={s.muted}>GSTIN: {invoice.to.gstNumber}</Text> : null}
        </View>

        <View style={s.divider} />

        {/* Items table */}
        <View style={s.thead}>
          <Text style={s.cellNum}>#</Text>
          <Text style={s.cellDesc}>Description</Text>
          <Text style={s.cellQty}>Qty</Text>
          <Text style={s.cellRate}>Rate</Text>
          <Text style={s.cellAmt}>Amount</Text>
        </View>
        {invoice.items.map((it, i) => (
          <View key={it.id} style={[s.tr, { backgroundColor: i % 2 === 0 ? "white" : "#f9fafb" }]}>
            <Text style={s.cellNum}>{i + 1}</Text>
            <Text style={s.cellDesc}>{it.description || "—"}</Text>
            <Text style={s.cellQty}>{it.qty}</Text>
            <Text style={s.cellRate}>{formatCurrency(it.rate, invoice.currency)}</Text>
            <Text style={s.cellAmt}>
              {formatCurrency((it.qty || 0) * (it.rate || 0), invoice.currency)}
            </Text>
          </View>
        ))}

        {/* Totals */}
        <View style={s.totalsBox}>
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>Subtotal</Text>
            <Text style={s.totalValue}>{formatCurrency(subtotal, invoice.currency)}</Text>
          </View>
          {discountAmount > 0 && (
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>
                Discount{invoice.discount.type === "percent" ? ` (${invoice.discount.value}%)` : ""}
              </Text>
              <Text style={[s.totalValue, { color: "#dc2626" }]}>
                - {formatCurrency(discountAmount, invoice.currency)}
              </Text>
            </View>
          )}
          {invoice.taxRate > 0 && (
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Tax ({invoice.taxRate}%)</Text>
              <Text style={s.totalValue}>{formatCurrency(taxAmount, invoice.currency)}</Text>
            </View>
          )}
          <View
            style={{
              borderBottomWidth: 1,
              borderBottomColor: BORDER,
              borderBottomStyle: "solid",
              marginVertical: 4,
            }}
          />
          <View style={s.totalRow}>
            <Text style={s.grandLabel}>Total</Text>
            <Text style={s.grandValue}>{formatCurrency(total, invoice.currency)}</Text>
          </View>
        </View>

        {/* Notes + Bank */}
        {(invoice.notes || invoice.bankDetails) && (
          <View style={s.notesBox}>
            {invoice.notes ? (
              <View style={s.notesCol}>
                <Text style={s.notesLabel}>Notes</Text>
                <Text>{invoice.notes}</Text>
              </View>
            ) : null}
            {invoice.bankDetails ? (
              <View style={s.notesCol}>
                <Text style={s.notesLabel}>Bank Details</Text>
                <Text>{invoice.bankDetails}</Text>
              </View>
            ) : null}
          </View>
        )}

        {/* Footer */}
        <View style={s.footer} fixed>
          <Text>Powered by Aetherion Labs</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function downloadInvoicePDF(invoice: Invoice): Promise<void> {
  const blob = await pdf(<InvoicePDF invoice={invoice} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${invoice.invoiceNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
