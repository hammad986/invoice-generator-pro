import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type {
  AppSettings,
  BusinessDetails,
  ClientDetails,
  Invoice,
  InvoiceItem,
  InvoiceType,
} from "./types";
import { computeInvoiceTotals, generateId, todayISO, addDays } from "./utils";

export const DEFAULT_BUSINESS: BusinessDetails = {
  businessName: "Aetherion Labs",
  ownerName: "Hammad Khan",
  email: "hello@aetherionlabs.com",
  phone: "+91 98765 43210",
  addressLine1: "4th Floor, Cyber Towers",
  addressLine2: "Hitech City",
  city: "Hyderabad",
  state: "Telangana",
  pincode: "500001",
  gstNumber: "36AAACA1234A1Z5",
  logo: "",
};

export const DEFAULT_SETTINGS: AppSettings = {
  business: DEFAULT_BUSINESS,
  defaultCurrency: "INR",
  defaultTaxRate: 18,
  defaultDueDays: 15,
  defaultNotes: "Thank you for your business!",
  defaultBankDetails: "Bank: HDFC Bank\nAcc No: XXXXXXXX\nIFSC: HDFC0001234",
};

const EMPTY_CLIENT: ClientDetails = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  addressLine1: "",
  city: "",
  state: "",
  pincode: "",
  gstNumber: "",
};

function emptyItem(): InvoiceItem {
  return { id: generateId(), description: "", qty: 1, rate: 0, amount: 0 };
}

function makeItem(description: string, qty: number, rate: number): InvoiceItem {
  return { id: generateId(), description, qty, rate, amount: qty * rate };
}

function nextNumber(invoices: Invoice[], type: InvoiceType): string {
  const prefix = type === "quotation" ? "QUO" : "INV";
  const nums = invoices
    .filter((i) => i.invoiceNumber.startsWith(prefix))
    .map((i) => parseInt(i.invoiceNumber.replace(/\D/g, ""), 10))
    .filter((n) => !isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}-${String(next).padStart(3, "0")}`;
}

function demoInvoices(): Invoice[] {
  const now = new Date().toISOString();
  const base = (
    id: string,
    num: string,
    type: InvoiceType,
  ): Pick<Invoice, "id" | "invoiceNumber" | "type" | "from" | "createdAt" | "updatedAt"> => ({
    id,
    invoiceNumber: num,
    type,
    from: { ...DEFAULT_BUSINESS },
    createdAt: now,
    updatedAt: now,
  });
  return [
    {
      ...base("demo-1", "INV-001", "invoice"),
      status: "paid",
      issueDate: "2025-04-01",
      dueDate: "2025-04-15",
      to: {
        ...EMPTY_CLIENT,
        name: "TechCorp Solutions",
        companyName: "TechCorp Pvt Ltd",
        email: "accounts@techcorp.com",
        phone: "+91 90000 11111",
        addressLine1: "Plot 22, Banjara Hills",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500034",
      },
      items: [
        makeItem("Web Application Development", 1, 35000),
        makeItem("UI/UX Design", 1, 8000),
        makeItem("Deployment & Setup", 1, 2000),
      ],
      currency: "INR",
      discount: { type: "percent", value: 0 },
      taxRate: 18,
      notes: "Thank you for your business!",
      bankDetails: "Bank: HDFC Bank\nAcc No: 50100012345678\nIFSC: HDFC0001234",
    },
    {
      ...base("demo-2", "INV-002", "invoice"),
      status: "sent",
      issueDate: "2025-05-10",
      dueDate: "2025-05-25",
      to: {
        ...EMPTY_CLIENT,
        name: "Rohan Mehta",
        companyName: "Startup Inc.",
        email: "rohan@startup.io",
        phone: "+91 99887 76655",
        addressLine1: "Koramangala 5th Block",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560095",
      },
      items: [
        makeItem("AI Chatbot Development", 1, 95000),
        makeItem("API Integration", 3, 5000),
        makeItem("Documentation", 1, 3000),
      ],
      currency: "INR",
      discount: { type: "percent", value: 0 },
      taxRate: 18,
      notes: "Payment due within 15 days.",
      bankDetails: "Bank: HDFC Bank\nAcc No: 50100012345678\nIFSC: HDFC0001234",
    },
    {
      ...base("demo-3", "QUO-001", "quotation"),
      status: "draft",
      issueDate: todayISO(),
      dueDate: addDays(todayISO(), 15),
      to: {
        ...EMPTY_CLIENT,
        name: "Digital Agency",
        companyName: "Pixel Works Agency",
        email: "hello@pixelworks.in",
        phone: "+91 98765 12340",
        addressLine1: "Andheri West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400058",
      },
      items: [
        makeItem("E-commerce Platform", 1, 65000),
        makeItem("Payment Gateway Integration", 1, 8500),
        makeItem("Admin Dashboard", 1, 15000),
      ],
      currency: "INR",
      discount: { type: "percent", value: 10 },
      taxRate: 18,
      notes: "Quotation valid for 30 days.",
      bankDetails: "",
    },
  ];
}

export function blankInvoice(
  type: InvoiceType,
  invoices: Invoice[],
  settings: AppSettings = DEFAULT_SETTINGS,
): Invoice {
  const now = new Date().toISOString();
  const issue = todayISO();
  return {
    id: generateId(),
    invoiceNumber: nextNumber(invoices, type),
    type,
    status: "draft",
    issueDate: issue,
    dueDate: addDays(issue, settings.defaultDueDays),
    from: { ...settings.business },
    to: { ...EMPTY_CLIENT },
    items: [emptyItem(), emptyItem(), emptyItem()],
    currency: settings.defaultCurrency,
    discount: { type: "percent", value: 0 },
    taxRate: settings.defaultTaxRate,
    notes: settings.defaultNotes,
    bankDetails: settings.defaultBankDetails,
    createdAt: now,
    updatedAt: now,
  };
}

interface State {
  invoices: Invoice[];
  settings: AppSettings;
  hydrated: boolean;
  createInvoice: (data?: Partial<Invoice>) => Invoice;
  updateInvoice: (id: string, data: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  duplicateInvoice: (id: string) => Invoice | undefined;
  getInvoice: (id: string) => Invoice | undefined;
  updateSettings: (settings: Partial<AppSettings>) => void;
  resetSettings: () => void;
  importData: (data: { invoices?: Invoice[]; settings?: AppSettings }) => void;
  resetAllData: () => void;
}

export const useInvoiceStore = create<State>()(
  persist(
    (set, get) => ({
      invoices: [],
      settings: DEFAULT_SETTINGS,
      hydrated: false,
      createInvoice: (data) => {
        const base = blankInvoice(data?.type ?? "invoice", get().invoices, get().settings);
        const inv: Invoice = { ...base, ...data, from: { ...base.from, ...(data?.from ?? {}) } };
        set({ invoices: [inv, ...get().invoices] });
        return inv;
      },
      updateInvoice: (id, data) => {
        set({
          invoices: get().invoices.map((i) =>
            i.id === id ? { ...i, ...data, updatedAt: new Date().toISOString() } : i,
          ),
        });
      },
      deleteInvoice: (id) => set({ invoices: get().invoices.filter((i) => i.id !== id) }),
      duplicateInvoice: (id) => {
        const src = get().invoices.find((i) => i.id === id);
        if (!src) return undefined;
        const copy: Invoice = {
          ...src,
          id: generateId(),
          invoiceNumber: nextNumber(get().invoices, src.type),
          status: "draft",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set({ invoices: [copy, ...get().invoices] });
        return copy;
      },
      getInvoice: (id) => get().invoices.find((i) => i.id === id),
      updateSettings: (settings) => {
        set({
          settings: {
            ...get().settings,
            ...settings,
            business: { ...get().settings.business, ...(settings.business ?? {}) },
          },
        });
      },
      resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
      importData: (data) => {
        set({
          invoices: Array.isArray(data.invoices) ? data.invoices : get().invoices,
          settings: data.settings
            ? {
                ...DEFAULT_SETTINGS,
                ...data.settings,
                business: { ...DEFAULT_BUSINESS, ...data.settings.business },
              }
            : get().settings,
          hydrated: true,
        });
      },
      resetAllData: () => set({ invoices: demoInvoices(), settings: DEFAULT_SETTINGS }),
    }),
    {
      name: "igp_invoices",
      skipHydration: true,
      storage: createJSONStorage(() => {
        if (typeof window === "undefined") {
          const noop: StateStorage = {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
          return noop;
        }
        return window.localStorage;
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.settings = {
            ...DEFAULT_SETTINGS,
            ...(state.settings ?? {}),
            business: { ...DEFAULT_BUSINESS, ...(state.settings?.business ?? {}) },
          };
          if (!state.invoices || state.invoices.length === 0) {
            state.invoices = demoInvoices();
          }
          state.hydrated = true;
        }
      },
    },
  ),
);

if (typeof window !== "undefined") {
  void useInvoiceStore.persist.rehydrate();
  // Seed demo data if nothing was persisted (first visit)
  setTimeout(() => {
    const s = useInvoiceStore.getState();
    if (!s.hydrated) {
      useInvoiceStore.setState({ invoices: demoInvoices(), hydrated: true });
    }
  }, 0);
}

export function getInvoiceTotal(invoice: Invoice): number {
  return computeInvoiceTotals(invoice).total;
}
