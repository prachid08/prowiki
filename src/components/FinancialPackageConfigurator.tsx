import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Package,
  FileText,
  Building2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";

interface FinancialPackage {
  id: string;
  name: string;
  entities: string[];
  report_types: string[];
  combine_to_pdf: boolean;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  updated_by?: string;
}

interface PackageOptions {
  entities: string[];
  report_types: string[];
}

const ENTITY_LABELS: Record<string, string> = {
  'PAS': 'ProActive Solutions',
  'PCH': 'ProChemicals',
  'CHA': 'ProChaska',
  'CLE': 'ProCleaning Solutions',
  'TRA': 'ProTransport'
};

const REPORT_TYPE_LABELS: Record<string, string> = {
  'TTM P&L': 'Income Statement - TTM Detail (FS01)',
  'TTM P&L Summary': 'Income Statement - TTM Summary (FS02)',
  'BS Summary Styled': 'Balance Sheet - TTM Detail (FS03)',
  'P&L Detail TTM': 'P&L Detail - TTM (FS04)',
  'P&L Detail': 'P&L Detail (FS05)',
  'Cost Center': 'Cost Center P&L (FS06)',
  'BS Summary': 'BS Summary - TTM Legacy (FS07)',
  'BS Detail TTM': 'BS Detail - TTM (FS08)',
  'BS Detail': 'BS Detail (FS09)',
  'Trial Balance': 'Trial Balance (FS10)',
  'Budget': 'Budget (FS11)',
  'Budget vs Actual': 'Budget vs Actual (FS12)',
  'P&L Summary': 'P&L Summary - TTM (FS14)'
};

export function FinancialPackageConfigurator() {
  const { user } = useAuth();
  const [packages, setPackages] = useState<FinancialPackage[]>([]);
  const [options, setOptions] = useState<PackageOptions>({ entities: [], report_types: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<FinancialPackage | null>(null);
  
  // Form state
  const [formName, setFormName] = useState("");
  const [formEntities, setFormEntities] = useState<string[]>([]);
  const [formReportTypes, setFormReportTypes] = useState<string[]>([]);
  const [formCombineToPdf, setFormCombineToPdf] = useState(true);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const [packagesRes, optionsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/financial-packages`),
        fetch(`${API_BASE_URL}/api/financial-packages/options`)
      ]);
      
      if (!packagesRes.ok || !optionsRes.ok) {
        throw new Error("Failed to fetch data");
      }
      
      const packagesData = await packagesRes.json();
      const optionsData = await optionsRes.json();
      
      setPackages(packagesData.packages || []);
      setOptions(optionsData);
    } catch (error) {
      console.error("Failed to fetch packages:", error);
      toast.error("Failed to load package configurations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const resetForm = () => {
    setFormName("");
    setFormEntities([]);
    setFormReportTypes([]);
    setFormCombineToPdf(true);
    setEditingPackage(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (pkg: FinancialPackage) => {
    setEditingPackage(pkg);
    setFormName(pkg.name);
    setFormEntities([...pkg.entities]);
    setFormReportTypes([...pkg.report_types]);
    setFormCombineToPdf(pkg.combine_to_pdf);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      toast.error("Package name is required");
      return;
    }
    if (formEntities.length === 0) {
      toast.error("At least one entity is required");
      return;
    }
    if (formReportTypes.length === 0) {
      toast.error("At least one report type is required");
      return;
    }

    try {
      setSaving(true);
      
      const payload = {
        name: formName.trim(),
        entities: formEntities,
        report_types: formReportTypes,
        combine_to_pdf: formCombineToPdf,
        user_email: user?.username || null
      };

      let response;
      if (editingPackage) {
        response = await fetch(`${API_BASE_URL}/api/financial-packages/${editingPackage.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } else {
        response = await fetch(`${API_BASE_URL}/api/financial-packages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to save package");
      }

      toast.success(editingPackage ? "Package updated" : "Package created");
      setDialogOpen(false);
      resetForm();
      fetchPackages();
    } catch (error) {
      console.error("Failed to save package:", error);
      toast.error(error instanceof Error ? error.message : "Failed to save package");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (packageId: string) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/financial-packages/${packageId}?user_email=${encodeURIComponent(user?.username || '')}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to delete package");
      }

      toast.success("Package deleted");
      fetchPackages();
    } catch (error) {
      console.error("Failed to delete package:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete package");
    }
  };

  const toggleEntity = (entity: string) => {
    setFormEntities(prev =>
      prev.includes(entity)
        ? prev.filter(e => e !== entity)
        : [...prev, entity]
    );
  };

  const toggleReportType = (reportType: string) => {
    setFormReportTypes(prev =>
      prev.includes(reportType)
        ? prev.filter(r => r !== reportType)
        : [...prev, reportType]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-[#005596]" />
        <span className="ml-2 text-sm text-muted-foreground">Loading packages...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-[#005596]">Financial Package Configurations</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Group reports into combined PDFs for batch generation
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchPackages}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateDialog} className="bg-[#00B259] hover:bg-[#009f4f]">
            <Plus className="h-4 w-4 mr-1" />
            New Package
          </Button>
        </div>
      </div>

      {/* Package List */}
      <ScrollArea className="h-[320px]">
        <div className="space-y-3 pr-4">
          {packages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No packages configured</p>
              <p className="text-xs">Create a package to group reports together</p>
            </div>
          ) : (
            packages.map(pkg => (
              <div
                key={pkg.id}
                className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#005596]" />
                      <h4 className="font-medium text-[#005596]">{pkg.name}</h4>
                    </div>
                    
                    <div className="mt-2 space-y-1">
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Building2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                          {pkg.entities.map(e => ENTITY_LABELS[e] || e).join(", ")}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                          {pkg.report_types.length} report type{pkg.report_types.length !== 1 ? 's' : ''}
                          {pkg.combine_to_pdf && " → Combined PDF"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(pkg)}
                      className="h-8 w-8 p-0"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Package</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{pkg.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(pkg.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingPackage ? "Edit Package" : "Create New Package"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Package Name */}
            <div className="space-y-2">
              <Label htmlFor="package-name">Package Name</Label>
              <Input
                id="package-name"
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="e.g., PAS Package"
              />
            </div>

            {/* Entities Selection */}
            <div className="space-y-2">
              <Label>Entities</Label>
              <div className="grid grid-cols-2 gap-2">
                {options.entities.map(entity => (
                  <label
                    key={entity}
                    className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                  >
                    <Checkbox
                      checked={formEntities.includes(entity)}
                      onCheckedChange={() => toggleEntity(entity)}
                    />
                    <span className="text-sm">
                      <span className="font-medium">{entity}</span>
                      <span className="text-muted-foreground ml-1">
                        ({ENTITY_LABELS[entity]?.split(' ').slice(-1)[0] || entity})
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Report Types Selection */}
            <div className="space-y-2">
              <Label>Report Types ({formReportTypes.length} selected)</Label>
              <ScrollArea className="h-[220px] border rounded-md p-3">
                <div className="grid grid-cols-2 gap-2">
                  {options.report_types.map(reportType => (
                    <label
                      key={reportType}
                      className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50"
                    >
                      <Checkbox
                        checked={formReportTypes.includes(reportType)}
                        onCheckedChange={() => toggleReportType(reportType)}
                      />
                      <span className="text-xs">
                        {REPORT_TYPE_LABELS[reportType] || reportType}
                      </span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>

            {/* Combine to PDF Switch */}
            <div className="flex items-center justify-between p-3 border rounded bg-gray-50">
              <div>
                <Label htmlFor="combine-pdf" className="cursor-pointer">Combine into Single PDF</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  When enabled, all reports will be merged into one PDF file
                </p>
              </div>
              <Switch
                id="combine-pdf"
                checked={formCombineToPdf}
                onCheckedChange={setFormCombineToPdf}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#005596] hover:bg-[#004477]"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingPackage ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
