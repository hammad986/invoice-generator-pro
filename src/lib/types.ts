export interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface BusinessDetails {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  logo: string;
}

export interface ClientDetails {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
}

export type Currency = "INR" | "USD" | "EUR";
export type InvoiceType = "invoice" | "quotation";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export interface AppSettings {
  business: BusinessDetails;
  defaultCurrency: Currency;
  defaultTaxRate: number;
  defaultDueDays: number;
  defaultNotes: string;
  defaultBankDetails: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: InvoiceType;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  from: BusinessDetails;
  to: ClientDetails;
  items: InvoiceItem[];
  currency: Currency;
  discount: { type: "percent" | "flat"; value: number };
  taxRate: number;
  notes: string;
  bankDetails: string;
  createdAt: string;
  updatedAt: string;
}
