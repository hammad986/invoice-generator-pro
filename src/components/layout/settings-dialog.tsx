import { useMemo, useRef, useState } from "react";
import { Download, RotateCcw, Settings, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_SETTINGS, useInvoiceStore } from "@/lib/store";
import type { AppSettings, Currency } from "@/lib/types";

type SettingsDraft = AppSettings;

export function SettingsDialog() {
  const settings = useInvoiceStore((s) => s.settings);
  const invoices = useInvoiceStore((s) => s.invoices);
  const updateSettings = useInvoiceStore((s) => s.updateSettings);
  const resetSettings = useInvoiceStore((s) => s.resetSettings);
  const importData = useInvoiceStore((s) => s.importData);
  const resetAllData = useInvoiceStore((s) => s.resetAllData);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SettingsDraft>(settings);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const invoiceCount = invoices.length;
  const backupName = useMemo(() => {
    const stamp = new Date().toISOString().slice(0, 10);
    return `invoice-generator-pro-backup-${stamp}.json`;
  }, []);

  function openChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) setDraft(settings);
  }

  function patchBusiness(key: keyof AppSettings["business"], value: string) {
    setDraft((current) => ({
      ...current,
      business: { ...current.business, [key]: value },
    }));
  }

  function saveSettings() {
    updateSettings({
      ...draft,
      defaultDueDays: Math.max(0, Number(draft.defaultDueDays) || 0),
      defaultTaxRate: Math.max(0, Number(draft.defaultTaxRate) || 0),
    });
    toast.success("Settings saved");
    setOpen(false);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ invoices, settings }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = backupName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success("Backup exported");
  }

  function handleImport(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object") throw new Error("Invalid backup");
        importData(parsed);
        setDraft(useInvoiceStore.getState().settings);
        toast.success("Backup imported");
      } catch {
        toast.error("Could not import this backup file");
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  }

  function handleResetSettings() {
    resetSettings();
    setDraft(DEFAULT_SETTINGS);
    toast.success("Settings reset");
  }

  function handleResetDemoData() {
    resetAllData();
    setDraft(DEFAULT_SETTINGS);
    toast.success("Demo data restored");
  }

  return (
    <Dialog open={open} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <button className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          <Settings className="h-3.5 w-3.5" />
          Settings
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto p-0">
        <div className="px-6 pt-6">
          <DialogHeader>
            <DialogTitle>Settings</DialogTitle>
            <DialogDescription>
              Defaults saved here are used for every new invoice and quotation.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-6 px-6 pb-6">
          <section className="space-y-3">
            <SectionTitle title="Business profile" description="Printed on invoices and PDFs." />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Business name">
                <Input
                  value={draft.business.businessName}
                  onChange={(e) => patchBusiness("businessName", e.target.value)}
                />
              </Field>
              <Field label="Owner name">
                <Input
                  value={draft.business.ownerName}
                  onChange={(e) => patchBusiness("ownerName", e.target.value)}
                />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={draft.business.email}
                  onChange={(e) => patchBusiness("email", e.target.value)}
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={draft.business.phone}
                  onChange={(e) => patchBusiness("phone", e.target.value)}
                />
              </Field>
              <Field label="Address line 1" className="sm:col-span-2">
                <Input
                  value={draft.business.addressLine1}
                  onChange={(e) => patchBusiness("addressLine1", e.target.value)}
                />
              </Field>
              <Field label="Address line 2" className="sm:col-span-2">
                <Input
                  value={draft.business.addressLine2}
                  onChange={(e) => patchBusiness("addressLine2", e.target.value)}
                />
              </Field>
              <Field label="City">
                <Input
                  value={draft.business.city}
                  onChange={(e) => patchBusiness("city", e.target.value)}
                />
              </Field>
              <Field label="State">
                <Input
                  value={draft.business.state}
                  onChange={(e) => patchBusiness("state", e.target.value)}
                />
              </Field>
              <Field label="Pincode">
                <Input
                  value={draft.business.pincode}
                  onChange={(e) => patchBusiness("pincode", e.target.value)}
                />
              </Field>
              <Field label="GST number">
                <Input
                  value={draft.business.gstNumber}
                  onChange={(e) => patchBusiness("gstNumber", e.target.value)}
                />
              </Field>
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <SectionTitle
              title="Invoice defaults"
              description="Applied when a new invoice opens."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label="Currency">
                <Select
                  value={draft.defaultCurrency}
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, defaultCurrency: value as Currency }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INR">INR</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Tax / GST %">
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.defaultTaxRate}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      defaultTaxRate: Number(e.target.value),
                    }))
                  }
                />
              </Field>
              <Field label="Due in days">
                <Input
                  type="number"
                  min={0}
                  value={draft.defaultDueDays}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      defaultDueDays: Number(e.target.value),
                    }))
                  }
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field label="Default notes">
                <Textarea
                  rows={4}
                  value={draft.defaultNotes}
                  onChange={(e) =>
                    setDraft((current) => ({ ...current, defaultNotes: e.target.value }))
                  }
                />
              </Field>
              <Field label="Default bank details">
                <Textarea
                  rows={4}
                  value={draft.defaultBankDetails}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      defaultBankDetails: e.target.value,
                    }))
                  }
                />
              </Field>
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <SectionTitle
              title="Data"
              description={`${invoiceCount} invoices and quotations are stored in this browser.`}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={exportData}>
                <Download className="h-4 w-4" />
                Export backup
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Import backup
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleResetSettings}>
                <RotateCcw className="h-4 w-4" />
                Reset settings
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={handleResetDemoData}>
                Restore demo data
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
            </div>
          </section>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => openChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={saveSettings}>
              Save settings
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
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
    <div className={className}>
      <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
