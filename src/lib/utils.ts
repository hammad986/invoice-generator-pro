import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Currency, Invoice, InvoiceItem } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CURRENCY_LOCALE: Record<Currency, string> = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "de-DE",
};

export function formatCurrency(amount: number, currency: Currency = "INR"): string {
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALE[currency], {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function currencySymbol(currency: Currency): string {
  return ({ INR: "₹", USD: "$", EUR: "€" } as const)[currency];
}

export function formatDate(dateString: string): string {
  if (!dateString) return "—";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeItemAmount(item: Pick<InvoiceItem, "qty" | "rate">): number {
  return round2((Number(item.qty) || 0) * (Number(item.rate) || 0));
}

export function computeInvoiceTotals(invoice: Partial<Invoice>) {
  const items = invoice.items ?? [];
  const subtotal = round2(items.reduce((s, it) => s + computeItemAmount(it), 0));
  const disc = invoice.discount ?? { type: "percent" as const, value: 0 };
  const discountAmount =
    disc.type === "percent"
      ? round2((subtotal * (Number(disc.value) || 0)) / 100)
      : round2(Number(disc.value) || 0);
  const taxableBase = Math.max(0, subtotal - discountAmount);
  const taxRate = Number(invoice.taxRate) || 0;
  const taxAmount = round2((taxableBase * taxRate) / 100);
  const total = round2(taxableBase + taxAmount);
  return { subtotal, discountAmount, taxAmount, total };
}

export function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}
