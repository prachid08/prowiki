import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Settings,
  Database,
  RefreshCw,
  Loader2,
  FileText,
  BarChart3,
  DollarSign,
  ShoppingCart,
  BookOpen,
  ChevronDown,
  Search,
  CheckCircle,
  XCircle,
  MinusCircle,
  AlertTriangle,
  Cpu,
  Trash2,
  Hash,
  Calendar,
  Play,
  Pause,
  Users,
  Clock,
  Save,
  Banknote,
  CloudDownload,
  Zap,
  Download,
  Copy,
  Timer,
} from "lucide-react";
import { useSessionSettings } from "@/hooks/useSessionSettings";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";
import { cn } from "@/lib/utils";
import { useModelSelection } from "@/hooks/useModelSelection";
import { ModelSelector } from "@/components/rag/ModelSelector";
import { ModelBenchmarkComponent } from "@/components/rag/ModelBenchmark";
import { FinancialPackageConfigurator } from "@/components/FinancialPackageConfigurator";
import { syncPayrollData, SyncResult } from "@/utils/laborDataProcessor";

interface AdminSettingsDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface StatusData {
  indexed_documents: number;
  total_chunks: number;
  last_indexed: string | null;
  file_share_path: string;
  file_share_paths?: string[];
  status: string;
}

interface OllamaStatus {
  status: string;
  models?: string[];
  target_model: string;
  model_available: boolean;
  error?: string;
}

interface DbDocsResult {
  status: string;
  message: string;
  output_path: string;
  generated_files: string[];
  errors: string[];
}

interface IndexResultDetail {
  file: string;
  status: string;
  reason?: string;
  chunks?: number;
}

interface IndexResult {
  total: number;
  indexed: number;
  skipped: number;
  errors: number;
  details?: IndexResultDetail[];
}

interface UncConnection {
  connected: boolean;
  error: string | null;
  share: string | null;
}

interface TestPathResult {
  raw_path: string;
  normalized_path: string;
  exists: boolean;
  is_directory: boolean;
  readable: boolean;
  file_count: number;
  supported_count: number;
  extension_summary: Record<string, number>;
  sample_files: string[];
  errors: string[];
  unc_connection?: UncConnection | null;
}

interface IndexProgress {
  phase: "scanning" | "checking" | "hashing" | "extracting" | "embedding" | "storing" | "indexing" | "complete" | "cancelled" | "cancelling" | "error";
  current: number;
  total: number;
  currentFile: string;
  indexed: number;
  skipped: number;
  errors: number;
  recentFiles: Array<{ file: string; status: string; reason?: string; chunks?: number }>;
  // Scan-specific fields
  dirsScanned: number;
  filesFound: number;
  currentDir: string;
  // Hash-specific fields
  hashesPerSecond?: number;
  // Extraction-specific fields
  extractionDone?: number;
  extractionTotal?: number;
  extractionErrors?: number;
  docsPerSecond?: number;
  // Embedding-specific fields
  chunksTotal?: number;
  chunksDone?: number;
  chunksPerSecond?: number;
  etaSeconds?: number;
  // Error-specific fields
  error?: string;
  errorType?: string;
  actionRequired?: string;
  // Prefetch/transfer method fields
  prefetchMethod?: "fastcopy" | "shutil" | null;
  prefetchFiles?: number;
  prefetchElapsed?: number;
  // Pipeline fields
  pipelineActive?: boolean;
  pipelineBufferDepth?: number;
  pipelineBufferSize?: number;
}

interface PhaseTiming {
  phase: string;
  startedAt: number;
  endedAt?: number;
}

interface LoginRecord {
  email: string;
  name: string | null;
  login_time: string;
  ip_address: string | null;
  user_agent: string | null;
  login_type?: string;
}

interface UniqueUser {
  email: string;
  name: string | null;
  last_login: string;
  login_count: number;
}

interface PageVisit {
  email: string;
  name: string | null;
  page_path: string;
  page_title: string;
  visit_time: string;
  ip_address: string | null;
  user_agent: string | null;
}

interface PageVisitSummary {
  total_visits: number;
  unique_visitors: number;
  visits_by_page: Array<{
    page_title: string;
    page_path: string;
    visit_count: number;
  }>;
}

export function AdminSettingsDialog({ open: controlledOpen, onOpenChange }: AdminSettingsDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  
  // Support both controlled and uncontrolled modes
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [status, setStatus] = useState<StatusData | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isIndexing, setIsIndexing] = useState(false);
  const [isGeneratingDocs, setIsGeneratingDocs] = useState(false);
  const [dbDocsResult, setDbDocsResult] = useState<DbDocsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [indexResult, setIndexResult] = useState<IndexResult | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [isTestingPath, setIsTestingPath] = useState(false);
  const [testPathResults, setTestPathResults] = useState<TestPathResult[] | null>(null);
  const [uncConfigured, setUncConfigured] = useState(false);
  const [indexProgress, setIndexProgress] = useState<IndexProgress | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [scheduleData, setScheduleData] = useState<{
    enabled: boolean;
    job_state: string;
  } | null>(null);
  const [togglingSchedule, setTogglingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState(false);
  const [indexingStartTime, setIndexingStartTime] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorLog, setErrorLog] = useState<Array<{ file: string; reason: string; timestamp: string; phase: string }>>([]);
  const [gpuEnabled, setGpuEnabled] = useState(false);
  const [errorLogOpen, setErrorLogOpen] = useState(false);
  const [phaseTimings, setPhaseTimings] = useState<PhaseTiming[]>([]);
  const [lastTrackedPhase, setLastTrackedPhase] = useState<string | null>(null);

  // Elapsed timer effect
  useEffect(() => {
    if (!indexingStartTime) return;
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - indexingStartTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [indexingStartTime]);

  const formatElapsed = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const fetchStatus = async () => {
    try {
      const [statusRes, ollamaRes, configRes, indexStatusRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/rag/status`),
        fetch(`${API_BASE_URL}/api/rag/ollama-status`),
        fetch(`${API_BASE_URL}/api/rag/config`),
        fetch(`${API_BASE_URL}/api/rag/index-status`),
      ]);

      // Fetch schedule status independently (won't affect other Admin Settings)
      try {
        const scheduleRes = await fetch(`${API_BASE_URL}/api/rag/schedule`);
        if (scheduleRes.ok) {
          const data = await scheduleRes.json();
          setScheduleData(data);
          setScheduleError(false);
        } else {
          setScheduleError(true);
        }
      } catch {
        setScheduleError(true);
      }

      if (statusRes.ok) {
        const data = await statusRes.json();
        setStatus(data);
      }

      if (ollamaRes.ok) {
        const data = await ollamaRes.json();
        setOllamaStatus(data);
      }

      if (configRes.ok) {
        const data = await configRes.json();
        setUncConfigured(data.unc_configured || false);
        setGpuEnabled(data.gpu_enabled || data.cuda_available || false);
      }

      // Check if indexing is already in progress
      if (indexStatusRes.ok) {
        const indexStatus = await indexStatusRes.json();
        if (indexStatus.in_progress && indexStatus.progress) {
          setIsIndexing(true);
          setIndexProgress({
            phase: indexStatus.progress.phase || "indexing",
            current: indexStatus.progress.current || 0,
            total: indexStatus.progress.total || 0,
            currentFile: indexStatus.progress.current_file || "",
            indexed: indexStatus.progress.indexed || 0,
            skipped: indexStatus.progress.skipped || 0,
            errors: indexStatus.progress.errors || 0,
            recentFiles: indexStatus.progress.recent_files || [],
            dirsScanned: indexStatus.progress.dirs_scanned || 0,
            filesFound: indexStatus.progress.files_found || 0,
            currentDir: indexStatus.progress.current_dir || ""
          });
          // Start polling
          startPolling();
        }
      }

      setError(null);
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchStatus();
      // Auto-refresh status every 10 seconds while dialog is open
      const interval = setInterval(fetchStatus, 10000);
      return () => clearInterval(interval);
    }
  }, [open]);

  const pollIntervalRef = { current: null as ReturnType<typeof setInterval> | null };

  const startPolling = () => {
    if (pollIntervalRef.current) return;
    
    pollIntervalRef.current = setInterval(async () => {
      try {
        const statusRes = await fetch(`${API_BASE_URL}/api/rag/index-status`);
        const status = await statusRes.json();
        
          if (status.progress) {
            setIndexProgress(prev => {
              const newProgress: IndexProgress = {
                phase: status.progress.phase,
                current: status.progress.current || 0,
                total: status.progress.total || 0,
                currentFile: status.progress.current_file || "",
                indexed: status.progress.indexed || 0,
                skipped: status.progress.skipped || 0,
                errors: status.progress.errors || 0,
                recentFiles: status.progress.recent_files || [],
                dirsScanned: status.progress.dirs_scanned || 0,
                filesFound: status.progress.files_found || 0,
                currentDir: status.progress.current_dir || "",
                hashesPerSecond: status.progress.hashes_per_second || 0,
                extractionDone: status.progress.extraction_done || 0,
                extractionTotal: status.progress.extraction_total || 0,
                extractionErrors: status.progress.extraction_errors || 0,
                docsPerSecond: status.progress.docs_per_second || 0,
                chunksTotal: status.progress.chunks_total || 0,
                chunksDone: status.progress.chunks_done || 0,
                chunksPerSecond: status.progress.chunks_per_second || 0,
                etaSeconds: status.progress.eta_seconds || 0,
                error: status.progress.error,
                errorType: status.progress.error_type,
                actionRequired: status.progress.action_required,
                prefetchMethod: status.progress.prefetch_method || prev?.prefetchMethod || null,
                prefetchFiles: status.progress.prefetch_files || prev?.prefetchFiles,
                prefetchElapsed: status.progress.prefetch_elapsed || prev?.prefetchElapsed,
                pipelineActive: status.progress.pipeline_active ?? prev?.pipelineActive ?? false,
                pipelineBufferDepth: status.progress.pipeline_buffer_depth ?? prev?.pipelineBufferDepth ?? 0,
                pipelineBufferSize: status.progress.pipeline_buffer_size ?? prev?.pipelineBufferSize ?? 20,
              };

              // Track phase transitions for timing
              const currentPhase = newProgress.phase;
              if (prev && prev.phase !== currentPhase) {
                setPhaseTimings(timings => {
                  const now = Date.now();
                  const updated = timings.map(t =>
                    !t.endedAt && t.phase === prev.phase ? { ...t, endedAt: now } : t
                  );
                  // Add new phase if it's not a terminal phase
                  if (!["complete", "cancelled", "error"].includes(currentPhase)) {
                    updated.push({ phase: currentPhase, startedAt: now });
                  }
                  return updated;
                });
                setLastTrackedPhase(currentPhase);
              }

              return newProgress;
            });

            // Accumulate error files into errorLog
            const recentFiles = status.progress.recent_files || [];
            const newErrors = recentFiles
              .filter((f: { status: string; file: string; reason?: string }) => f.status === "error")
              .map((f: { file: string; reason?: string }) => ({
                file: f.file,
                reason: f.reason || "Unknown error",
                timestamp: new Date().toISOString(),
                phase: status.progress.phase || "unknown",
              }));
            if (newErrors.length > 0) {
              setErrorLog(prev => {
                const existingFiles = new Set(prev.map((e: { file: string }) => e.file));
                const unique = newErrors.filter((e: { file: string }) => !existingFiles.has(e.file));
                return [...prev, ...unique];
              });
            }

            if (status.progress.phase === "complete") {
              if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
                pollIntervalRef.current = null;
              }
              setIsIndexing(false);
              setIndexingStartTime(null);
              // Show error details even when complete but errors > 0
              const errorCount = status.progress.errors || 0;
              if (errorCount > 0) {
                const scanErrors = status.progress.scan_errors || [];
                const recentErrors = (status.progress.recent_files || [])
                  .filter((f: { status: string; reason?: string }) => f.status === "error")
                  .slice(0, 5)
                  .map((f: { file: string; reason?: string }) => f.reason || f.file);
                const allErrors = [...scanErrors, ...recentErrors];
                if (allErrors.length > 0) {
                  setError(`⚠️ Completed with ${errorCount} error(s):\n${allErrors.slice(0, 5).join('\n')}${allErrors.length > 5 ? `\n...and ${allErrors.length - 5} more` : ''}`);
                }
              }
              
              setIndexResult({
                total: status.progress.total || 0,
                indexed: status.progress.indexed || 0,
                skipped: status.progress.skipped || 0,
                errors: errorCount,
              });
              setIndexProgress(null);
              // Don't call fetchStatus() here - it clears the error we just set
          } else if (status.progress.phase === "cancelled") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            setIsIndexing(false);
            setIndexingStartTime(null);
            setIndexResult({
              total: status.progress.total || 0,
              indexed: status.progress.indexed || 0,
              skipped: status.progress.skipped || 0,
              errors: status.progress.errors || 0,
            });
            setIndexProgress(null);
            fetchStatus();
          } else if (status.progress.phase === "error") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
              pollIntervalRef.current = null;
            }
            // Set enhanced error info for dimension mismatch or scan errors
            const errorMsg = status.progress.error || "Indexing failed";
            const scanErrors = status.progress.scan_errors || [];
            const isEmbeddingMismatch = status.progress.error_type === "embedding_dimension_mismatch" ||
              errorMsg.toLowerCase().includes("dimension mismatch");
            
            if (isEmbeddingMismatch) {
              setError(`⚠️ Embedding Model Mismatch\n\n${errorMsg}\n\n👉 Click "Reset Index" to fix this and start fresh.`);
            } else if (scanErrors.length > 0) {
              setError(`❌ Scan Failed\n\n${scanErrors.join('\n')}`);
            } else {
              setError(errorMsg);
            }
            setIsIndexing(false);
            setIndexingStartTime(null);
            setIndexProgress(null);
          }
        }

        if (!status.in_progress && status.progress?.phase !== "complete" && status.progress?.phase !== "error") {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
          setIsIndexing(false);
        }
      } catch (e) {
        console.error("Failed to poll status:", e);
      }
    }, 1000);
  };

  const handleIndex = async () => {
    setIsIndexing(true);
    setError(null);
    setIndexResult(null);
    setDetailsOpen(false);
    setErrorLog([]);
    setPhaseTimings([{ phase: "scanning", startedAt: Date.now() }]);
    setLastTrackedPhase("scanning");
    setIndexingStartTime(Date.now());
    setElapsedSeconds(0);
    setIndexProgress({
      phase: "scanning",
      current: 0,
      total: 0,
      currentFile: "Starting scan...",
      indexed: 0,
      skipped: 0,
      errors: 0,
      recentFiles: [],
      dirsScanned: 0,
      filesFound: 0,
      currentDir: ""
    });

    try {
      // Trigger background indexing with the configured path
      const response = await fetch(`${API_BASE_URL}/api/rag/index-background`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to start indexing");
      }

      // Start polling for progress
      startPolling();

    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start indexing");
      setIsIndexing(false);
      setIndexProgress(null);
    }
  };

  const handleCancelIndexing = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/index-cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to cancel indexing");
      }
      // Polling will pick up the "cancelled" state and clean up
    } catch (err) {
      console.error("Failed to cancel indexing:", err);
      setError(err instanceof Error ? err.message : "Failed to cancel indexing");
    }
  };

  const handleResetIndex = async () => {
    setIsResetting(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/reset-index`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to reset index");
      }
      
      // Refresh status after reset
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setIsResetting(false);
    }
  };

  const handleGenerateDbDocs = async () => {
    setIsGeneratingDocs(true);
    setError(null);
    setDbDocsResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/generate-db-docs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error("Failed to generate database documentation");
      }

      const result = await response.json();
      setDbDocsResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Documentation generation failed");
    } finally {
      setIsGeneratingDocs(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    return new Date(dateStr).toLocaleString();
  };

  const toggleAutoIndex = async (enabled: boolean) => {
    setTogglingSchedule(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/rag/schedule/toggle?enabled=${enabled}`,
        { method: "POST" }
      );
      if (res.ok) {
        await fetchStatus();
      }
    } catch (err) {
      setError("Failed to toggle auto-indexing");
    } finally {
      setTogglingSchedule(false);
    }
  };

  const handleTestPath = async () => {
    setIsTestingPath(true);
    setError(null);
    setTestPathResults(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/test-paths`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMsg = data?.detail || data?.error || `Test failed (HTTP ${response.status})`;
        throw new Error(errorMsg);
      }

      // data is an array of TestPathResult
      const results: TestPathResult[] = Array.isArray(data) ? data : [data];
      setTestPathResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Path test failed");
    } finally {
      setIsTestingPath(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[900px] max-h-[85vh] overflow-y-auto bg-white border-2 border-[#00B259]">
        <DialogHeader>
          <DialogTitle className="text-[#005596] flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Admin Settings
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="audit" className="w-full">
          <TabsList className="grid w-full grid-cols-7 bg-[#005596]/10">
            <TabsTrigger
              value="audit"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <Users className="h-4 w-4 mr-1" />
              Audit
            </TabsTrigger>
            <TabsTrigger
              value="prowiki"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <FileText className="h-4 w-4 mr-1" />
              ProWiki
            </TabsTrigger>
            <TabsTrigger
              value="models"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <Cpu className="h-4 w-4 mr-1" />
              Models
            </TabsTrigger>
            <TabsTrigger
              value="general"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <Settings className="h-4 w-4 mr-1" />
              General
            </TabsTrigger>
            <TabsTrigger
              value="financials"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <DollarSign className="h-4 w-4 mr-1" />
              Financials
            </TabsTrigger>
            <TabsTrigger
              value="sales"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <ShoppingCart className="h-4 w-4 mr-1" />
              Sales
            </TabsTrigger>
            <TabsTrigger
              value="labor"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white text-xs"
            >
              <Banknote className="h-4 w-4 mr-1" />
              Labor
            </TabsTrigger>
          </TabsList>

          {/* Login Audit Tab */}
          <TabsContent value="audit" className="space-y-4 mt-4">
            <LoginAuditContent />
          </TabsContent>

          {/* ProWiki Settings Tab */}
          <TabsContent value="prowiki" className="space-y-4 mt-4">
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-[#005596] flex items-center gap-2">
                <Database className="h-4 w-4" />
                Document Indexing Configuration
              </h3>
              
              <p className="text-xs text-[#005596]/60">
                Configure document indexing. View system status on the ProWiki page.
              </p>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-[#005596]" />
                </div>
              ) : (
                <>
                  {/* Current Status */}
                  {status && (
                    <div className="p-3 bg-gray-50 rounded border border-gray-200 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Indexed Documents:</span>
                        <span className="font-medium">{status.indexed_documents.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Chunks:</span>
                        <span className="font-medium">{status.total_chunks.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Last Indexed:</span>
                        <span className="font-medium">{formatDate(status.last_indexed)}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-gray-600 shrink-0 mr-4">
                          {(status.file_share_paths && status.file_share_paths.length > 1) ? "Paths:" : "Path:"}
                        </span>
                        <div className="text-right flex-1 min-w-0">
                          {(status.file_share_paths && status.file_share_paths.length > 0)
                            ? status.file_share_paths.map((p, i) => (
                                <div key={i} className="font-medium truncate" title={p}>{p}</div>
                              ))
                            : <span className="font-medium truncate block" title={status.file_share_path}>{status.file_share_path}</span>
                          }
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Credentials:</span>
                        {uncConfigured ? (
                          <span className="text-green-600 flex items-center gap-1 font-medium">
                            <CheckCircle className="h-3 w-3" />
                            Configured
                          </span>
                        ) : (
                          <span className="text-amber-600 flex items-center gap-1 font-medium">
                            <AlertTriangle className="h-3 w-3" />
                            Not configured
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Test Path Button */}
                  <Button
                    onClick={handleTestPath}
                    disabled={isTestingPath}
                    variant="outline"
                    className="w-full border-[#005596]/30 text-[#005596] hover:bg-[#005596]/10"
                  >
                    {isTestingPath ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Test Path Connection
                      </>
                    )}
                  </Button>

                  {/* Test Path Results */}
                  {testPathResults && testPathResults.map((result, idx) => (
                    <div key={idx} className={cn(
                      "p-3 rounded border text-xs space-y-2",
                      result.readable && result.supported_count > 0
                        ? "bg-green-50 border-green-200"
                        : result.errors.length > 0
                        ? "bg-red-50 border-red-200"
                        : "bg-amber-50 border-amber-200"
                    )}>
                      <div className="flex items-center gap-2 font-medium">
                        {result.readable && result.supported_count > 0 ? (
                          <><CheckCircle className="h-4 w-4 text-green-600" /><span className="text-green-700">Path Accessible</span></>
                        ) : result.errors.length > 0 ? (
                          <><XCircle className="h-4 w-4 text-red-600" /><span className="text-red-700">Path Error</span></>
                        ) : (
                          <><AlertTriangle className="h-4 w-4 text-amber-600" /><span className="text-amber-700">No Supported Files</span></>
                        )}
                        {testPathResults.length > 1 && (
                          <span className="text-gray-500 ml-auto font-normal">Path {idx + 1} of {testPathResults.length}</span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-600">
                        <span>Normalized Path:</span>
                        <span className="truncate" title={result.normalized_path}>{result.normalized_path}</span>
                        <span>Exists:</span>
                        <span>{result.exists ? "Yes" : "No"}</span>
                        <span>Readable:</span>
                        <span>{result.readable ? "Yes" : "No"}</span>
                        <span>Total Files:</span>
                        <span>{result.file_count}</span>
                        <span>Supported Files:</span>
                        <span className="font-medium text-green-700">{result.supported_count}</span>
                      </div>

                      {Object.keys(result.extension_summary).length > 0 && (
                        <div>
                          <span className="text-gray-600">Extensions: </span>
                          <span className="text-gray-700">
                            {Object.entries(result.extension_summary)
                              .slice(0, 5)
                              .map(([ext, count]) => `${ext} (${count})`)
                              .join(", ")}
                          </span>
                        </div>
                      )}

                      {result.sample_files.length > 0 && (
                        <Collapsible>
                          <CollapsibleTrigger className="flex items-center gap-1 text-[#005596] hover:underline">
                            <ChevronDown className="h-3 w-3" />
                            Sample files ({result.sample_files.length})
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-1 pl-4 space-y-0.5 max-h-24 overflow-y-auto">
                            {result.sample_files.map((f, i) => (
                              <div key={i} className="truncate text-gray-600" title={f}>
                                {f.split(/[\\/]/).pop()}
                              </div>
                            ))}
                          </CollapsibleContent>
                        </Collapsible>
                      )}

                      {/* UNC Connection Status */}
                      {result.unc_connection && (
                        <div className={cn(
                          "flex items-center gap-2",
                          result.unc_connection.connected ? "text-green-600" : "text-amber-600"
                        )}>
                          {result.unc_connection.connected ? (
                            <><CheckCircle className="h-3 w-3" /> UNC connected to {result.unc_connection.share}</>
                          ) : (
                            <><AlertTriangle className="h-3 w-3" /> {result.unc_connection.error || "UNC not connected"}</>
                          )}
                        </div>
                      )}

                      {result.errors.length > 0 && (
                        <Collapsible>
                          <CollapsibleTrigger className="flex items-center gap-1 text-red-600 hover:underline">
                            <ChevronDown className="h-3 w-3" />
                            {result.errors.length} access errors
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-1 max-h-32 overflow-y-auto text-red-600 space-y-0.5 text-xs">
                            {result.errors.slice(0, 50).map((err, i) => (
                              <div key={i}>• {err}</div>
                            ))}
                            {result.errors.length > 50 && (
                              <div className="text-gray-500 italic">...and {result.errors.length - 50} more</div>
                            )}
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </div>
                  ))}

                  {/* Error Message */}
                  {error && (
                    <div className={cn(
                      "text-sm rounded px-3 py-2 whitespace-pre-wrap",
                      error.includes("Embedding Model Mismatch") || error.includes("dimension mismatch")
                        ? "bg-amber-50 border border-amber-300 text-amber-800"
                        : "bg-red-50 text-red-600"
                    )}>
                      {error}
                      {(error.includes("Embedding Model Mismatch") || error.includes("dimension mismatch")) && (
                        <div className="mt-2 pt-2 border-t border-amber-300">
                          <span className="text-xs text-amber-600">
                            This happens when the embedding model was changed after documents were indexed.
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Index/Cancel Button */}
                  {isIndexing ? (
                    <div className="flex gap-2">
                      <Button
                        disabled
                        className="flex-1 bg-[#005596]"
                      >
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {indexProgress?.phase === "cancelling" ? "Cancelling..." : "Indexing..."}
                      </Button>
                      <Button
                        onClick={handleCancelIndexing}
                        disabled={indexProgress?.phase === "cancelling"}
                        variant="destructive"
                        className="px-4"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        onClick={handleIndex}
                        disabled={ollamaStatus?.status !== "online" || isResetting}
                        className="flex-1 bg-[#005596] hover:bg-[#005596]/90"
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Index Documents
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            disabled={isIndexing || isResetting}
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            {isResetting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Reset Document Index?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete all indexed documents and embeddings from ChromaDB. 
                              You will need to re-index all documents after this operation.
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleResetIndex}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Reset Index
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}

                  {/* Auto-Indexing Toggle */}
                  <div className="p-3 bg-gray-50 rounded border border-gray-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#005596]" />
                        <span className="text-sm font-medium text-[#005596]">Auto-Indexing</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {scheduleError ? (
                          <span className="text-xs text-amber-600">Backend unavailable</span>
                        ) : scheduleData ? (
                          <>
                            <span className={cn(
                              "text-xs font-medium px-2 py-0.5 rounded",
                              scheduleData.job_state === "active" 
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            )}>
                              {scheduleData.job_state === "active" ? "Active" : "Paused"}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleAutoIndex(scheduleData?.job_state !== "active")}
                              disabled={togglingSchedule}
                              className="h-7 text-xs"
                            >
                              {togglingSchedule ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : scheduleData?.job_state === "active" ? (
                                <>
                                  <Pause className="h-3 w-3 mr-1" />
                                  Turn Off
                                </>
                              ) : (
                                <>
                                  <Play className="h-3 w-3 mr-1" />
                                  Turn On
                                </>
                              )}
                            </Button>
                          </>
                        ) : (
                          <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">
                      {scheduleError 
                        ? "Unable to reach the scheduler. Check that the backend is running."
                        : "When enabled, documents are automatically re-indexed on a schedule."
                      }
                    </p>
                  </div>

                  {/* Real-time Indexing Progress */}
                  {isIndexing && indexProgress && (
                    <div className="space-y-3 p-3 bg-blue-50 rounded border border-blue-200">
                      {/* Phase Timeline Stepper */}
                      <div className="flex items-center justify-between px-1">
                        {[
                          { key: "scanning", label: "Scan" },
                          { key: "checking", label: "Check" },
                          { key: "extracting", label: "Extract" },
                          { key: "embedding", label: "Embed" },
                          { key: "storing", label: "Store" },
                        ].map((step, idx, arr) => {
                          const phaseOrder = ["scanning", "checking", "hashing", "extracting", "embedding", "storing", "indexing", "complete"];
                          const currentIdx = phaseOrder.indexOf(indexProgress.phase);
                          const stepIdx = phaseOrder.indexOf(step.key);
                          const isComplete = currentIdx > stepIdx;
                          const isCurrent = step.key === indexProgress.phase || 
                            (step.key === "checking" && indexProgress.phase === "hashing") ||
                            (step.key === "extracting" && indexProgress.phase === "indexing");
                          return (
                            <div key={step.key} className="flex items-center flex-1">
                              <div className="flex flex-col items-center gap-1">
                                <div className={cn(
                                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all",
                                  isComplete && "bg-green-500 border-green-500 text-white",
                                  isCurrent && "bg-[#005596] border-[#005596] text-white animate-pulse",
                                  !isComplete && !isCurrent && "bg-gray-200 border-gray-300 text-gray-400"
                                )}>
                                  {isComplete ? <CheckCircle className="h-3.5 w-3.5" /> : idx + 1}
                                </div>
                                <span className={cn(
                                  "text-[10px] font-medium",
                                  isComplete && "text-green-600",
                                  isCurrent && "text-[#005596]",
                                  !isComplete && !isCurrent && "text-gray-400"
                                )}>{step.label}</span>
                              </div>
                              {idx < arr.length - 1 && (
                                <div className={cn(
                                  "flex-1 h-0.5 mx-1 mt-[-14px]",
                                  isComplete ? "bg-green-400" : "bg-gray-200"
                                )} />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Elapsed Timer */}
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Timer className="h-3 w-3" />
                          <span>{formatElapsed(elapsedSeconds)} elapsed</span>
                        </div>
                        {(indexProgress.etaSeconds ?? 0) > 0 && (
                          <span>ETA: {Math.ceil((indexProgress.etaSeconds ?? 0) / 60)}m remaining</span>
                        )}
                      </div>

                      {/* Performance Summary Panel */}
                      {(() => {
                        const formatDuration = (ms: number) => {
                          const secs = Math.floor(ms / 1000);
                          if (secs < 60) return `${secs}s`;
                          const mins = Math.floor(secs / 60);
                          const remSecs = secs % 60;
                          return remSecs > 0 ? `${mins}m ${remSecs}s` : `${mins}m`;
                        };

                        // Weighted overall progress
                        const phaseWeights: Record<string, { weight: number; getProgress: () => number }> = {
                          scanning: { weight: 0.05, getProgress: () => indexProgress.phase === "scanning" ? 0.5 : 1 },
                          checking: { weight: 0.10, getProgress: () => indexProgress.total > 0 ? indexProgress.current / indexProgress.total : 0 },
                          hashing: { weight: 0.10, getProgress: () => indexProgress.total > 0 ? indexProgress.current / indexProgress.total : 0 },
                          extracting: { weight: 0.40, getProgress: () => (indexProgress.extractionTotal ?? 0) > 0 ? (indexProgress.extractionDone ?? 0) / (indexProgress.extractionTotal ?? 1) : 0 },
                          embedding: { weight: 0.40, getProgress: () => (indexProgress.chunksTotal ?? 0) > 0 ? (indexProgress.chunksDone ?? 0) / (indexProgress.chunksTotal ?? 1) : 0 },
                          storing: { weight: 0.05, getProgress: () => 0.5 },
                        };
                        const phaseOrder = ["scanning", "checking", "hashing", "extracting", "embedding", "storing"];
                        const currentPhaseIdx = phaseOrder.indexOf(indexProgress.phase);
                        let overallProgress = 0;
                        for (let i = 0; i < phaseOrder.length; i++) {
                          const p = phaseOrder[i];
                          const w = phaseWeights[p];
                          if (!w) continue;
                          if (i < currentPhaseIdx) {
                            overallProgress += w.weight * 100;
                          } else if (i === currentPhaseIdx) {
                            overallProgress += w.weight * w.getProgress() * 100;
                          }
                        }

                        const completedTimings = phaseTimings.filter(t => t.endedAt);
                        const getThroughputColor = (value: number, thresholds: [number, number]) => {
                          if (value >= thresholds[1]) return "text-green-600";
                          if (value >= thresholds[0]) return "text-amber-600";
                          return "text-red-500";
                        };

                        return (
                          <div className="space-y-2 p-2 bg-white/60 rounded border border-blue-100">
                            {/* Overall weighted progress */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-gray-600 font-medium">Overall Progress</span>
                                <span className="font-bold text-[#005596]">{Math.round(overallProgress)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                <div 
                                  className="bg-[#005596] h-2 rounded-full transition-all duration-500"
                                  style={{ width: `${Math.min(overallProgress, 100)}%` }}
                                />
                              </div>
                            </div>

                            {/* Transfer Method Badge + Throughput */}
                            <div className="flex items-center gap-2 flex-wrap">
                              {indexProgress.prefetchMethod && (
                                <span className={cn(
                                  "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                                  indexProgress.prefetchMethod === "fastcopy"
                                    ? "bg-green-100 text-green-700 border-green-300"
                                    : "bg-amber-100 text-amber-700 border-amber-300"
                                )}>
                                  <CloudDownload className="h-3 w-3" />
                                  {indexProgress.prefetchMethod === "fastcopy" ? "FastCopy" : "shutil fallback"}
                                  {indexProgress.prefetchElapsed != null && (
                                    <span className="opacity-70 ml-1">({indexProgress.prefetchElapsed}s)</span>
                                  )}
                                </span>
                              )}
                              {indexProgress.pipelineActive && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-300">
                                      <RefreshCw className="h-3 w-3 animate-spin" style={{ animationDuration: '2s' }} /> Pipeline
                                      {(indexProgress.pipelineBufferDepth ?? 0) > 0 && (
                                        <span className="opacity-70 ml-0.5">
                                          {indexProgress.pipelineBufferDepth}/{indexProgress.pipelineBufferSize}
                                        </span>
                                      )}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom" className="max-w-[240px] text-xs">
                                    <p className="font-semibold mb-1">Producer-Consumer Pipeline</p>
                                    <p>Extraction and embedding run concurrently. Buffer: {indexProgress.pipelineBufferDepth ?? 0}/{indexProgress.pipelineBufferSize ?? 20} docs ready.</p>
                                    <p className="mt-1 text-muted-foreground">
                                      {(indexProgress.pipelineBufferDepth ?? 0) >= (indexProgress.pipelineBufferSize ?? 20) * 0.8
                                        ? "Buffer full → GPU is the bottleneck"
                                        : (indexProgress.pipelineBufferDepth ?? 0) <= 2
                                        ? "Buffer low → Extraction is the bottleneck"
                                        : "Balanced pipeline throughput"}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                              {gpuEnabled && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-300">
                                  <Zap className="h-3 w-3" /> GPU
                                </span>
                              )}
                              {(indexProgress.docsPerSecond ?? 0) > 0 && (
                                <span className={cn(
                                  "text-[10px] font-medium",
                                  getThroughputColor(indexProgress.docsPerSecond ?? 0, [0.5, 2])
                                )}>
                                  {indexProgress.docsPerSecond} docs/s
                                </span>
                              )}
                              {(indexProgress.chunksPerSecond ?? 0) > 0 && (
                                <span className={cn(
                                  "text-[10px] font-medium",
                                  getThroughputColor(indexProgress.chunksPerSecond ?? 0, [30, 100])
                                )}>
                                  {(indexProgress.chunksPerSecond ?? 0).toLocaleString()} chunks/s
                                </span>
                              )}
                            </div>

                            {/* Phase Timings */}
                            {completedTimings.length > 0 && (
                              <div className="flex items-center gap-1 flex-wrap text-[10px] text-gray-500">
                                {completedTimings.map((t, i) => (
                                  <span key={i} className="inline-flex items-center gap-0.5">
                                    <span className="capitalize font-medium text-gray-600">{t.phase}:</span>
                                    <span>{formatDuration((t.endedAt ?? Date.now()) - t.startedAt)}</span>
                                    {i < completedTimings.length - 1 && <span className="text-gray-300 mx-0.5">|</span>}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Phase indicator */}
                      <div className="flex items-center gap-2 text-sm font-medium text-[#005596]">
                        {indexProgress.phase === "scanning" ? (
                          <>
                            <Search className="h-4 w-4 animate-pulse" />
                            Scanning for documents...
                          </>
                        ) : indexProgress.phase === "checking" || indexProgress.phase === "hashing" ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            Checking for changes...
                          </>
                        ) : indexProgress.phase === "extracting" ? (
                          <>
                            <FileText className="h-4 w-4 animate-pulse" />
                            Extracting text from documents...
                          </>
                        ) : indexProgress.phase === "embedding" ? (
                          <>
                            <Cpu className="h-4 w-4 animate-pulse" />
                            Generating embeddings...
                          </>
                        ) : indexProgress.phase === "indexing" ? (
                          <>
                            <FileText className="h-4 w-4" />
                            Indexing documents...
                          </>
                        ) : (
                          <>
                            <FileText className="h-4 w-4" />
                            Processing...
                          </>
                        )}
                      </div>

                      {/* Scan progress */}
                      {indexProgress.phase === "scanning" && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Database className="h-3 w-3" />
                              <span className="font-medium">{indexProgress.dirsScanned.toLocaleString()}</span> directories scanned
                            </div>
                            <div className="flex items-center gap-1 text-green-600">
                              <FileText className="h-3 w-3" />
                              <span className="font-medium">{indexProgress.filesFound.toLocaleString()}</span> documents found
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            <span className="font-medium">Current: </span>
                            {indexProgress.currentDir || indexProgress.currentFile}
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div className="bg-[#005596] h-2.5 rounded-full animate-pulse w-full opacity-50" 
                              style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)" }} />
                          </div>
                        </div>
                      )}

                      {/* Change detection progress */}
                      {(indexProgress.phase === "checking" || indexProgress.phase === "hashing") && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Database className="h-3 w-3" />
                              <span className="font-medium">{indexProgress.dirsScanned.toLocaleString()}</span> directories
                            </div>
                            <div className="flex items-center gap-1 text-green-600">
                              <FileText className="h-3 w-3" />
                              <span className="font-medium">{indexProgress.filesFound.toLocaleString()}</span> documents
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-600">Checked:</span>
                            <span className="font-medium text-[#005596]">
                              {indexProgress.current.toLocaleString()} / {indexProgress.total.toLocaleString()}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {indexProgress.currentFile || "Comparing file timestamps..."}
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div 
                              className="bg-[#005596] h-2.5 rounded-full transition-all duration-300" 
                              style={{ 
                                width: `${indexProgress.total > 0 ? (indexProgress.current / indexProgress.total) * 100 : 0}%`,
                                backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)"
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Extraction progress */}
                      {indexProgress.phase === "extracting" && (
                        <div className="space-y-2">
                          <div className="text-xs text-gray-600 truncate">
                            <span className="font-medium">Current: </span>
                            {indexProgress.currentFile}
                          </div>
                          {(indexProgress.extractionTotal ?? 0) > 0 ? (
                            <>
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-gray-600">
                                  {(indexProgress.extractionDone ?? 0).toLocaleString()} of {(indexProgress.extractionTotal ?? 0).toLocaleString()} documents extracted
                                  {" "}({((indexProgress.extractionDone ?? 0) / (indexProgress.extractionTotal ?? 1) * 100).toFixed(2)}%)
                                </span>
                                <span className="text-gray-500 flex items-center gap-2">
                                  {(indexProgress.docsPerSecond ?? 0) > 0 && (
                                    <span>{indexProgress.docsPerSecond} docs/sec</span>
                                  )}
                                  {(indexProgress.docsPerSecond ?? 0) > 0 && (indexProgress.extractionTotal ?? 0) > (indexProgress.extractionDone ?? 0) && (
                                    <span>
                                      ETA: ~{(() => {
                                        const remaining = (indexProgress.extractionTotal ?? 0) - (indexProgress.extractionDone ?? 0);
                                        const secs = remaining / (indexProgress.docsPerSecond ?? 1);
                                        if (secs < 60) return `${Math.round(secs)}s`;
                                        if (secs < 3600) return `${Math.round(secs / 60)}m`;
                                        return `${(secs / 3600).toFixed(1)}h`;
                                      })()}
                                    </span>
                                  )}
                                </span>
                              </div>
                              {(indexProgress.extractionErrors ?? 0) > 0 && (
                                <div className="text-xs text-red-500">
                                  {(indexProgress.extractionErrors ?? 0).toLocaleString()} extraction errors
                                </div>
                              )}
                              <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                                <div 
                                  className="bg-amber-500 h-2.5 rounded-full transition-all duration-300" 
                                  style={{ 
                                    width: `${((indexProgress.extractionDone ?? 0) / (indexProgress.extractionTotal ?? 1)) * 100}%`,
                                    backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)"
                                  }}
                                />
                              </div>
                            </>
                          ) : (
                            <>
                              {indexProgress.total > 0 && (
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-gray-500">
                                    {indexProgress.current.toLocaleString()} of {indexProgress.total.toLocaleString()} documents queued
                                  </span>
                                </div>
                              )}
                              <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                                <div className="bg-amber-500 h-2.5 rounded-full animate-pulse w-full opacity-60" 
                                  style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)" }} />
                              </div>
                            </>
                          )}
                        </div>
                      )}

                      {/* Embedding progress with GPU badges */}
                      {indexProgress.phase === "embedding" && (
                        <div className="space-y-2">
                          {/* GPU Badges */}
                          {gpuEnabled && (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-300">
                                <Zap className="h-3 w-3" /> GPU Accelerated
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-300">
                                FP16
                              </span>
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-600 flex items-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Generating embeddings
                            </span>
                            <span className="font-bold text-[#005596] text-sm">
                              {(indexProgress.chunksTotal ?? 0) > 0 
                                ? `${Math.round(((indexProgress.chunksDone ?? 0) / (indexProgress.chunksTotal ?? 1)) * 100)}%`
                                : "0%"}
                            </span>
                          </div>
                          
                          {(indexProgress.chunksTotal ?? 0) > 0 && (
                            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                              <div 
                                className="bg-amber-500 h-2.5 rounded-full transition-all duration-300"
                                style={{ 
                                  width: `${((indexProgress.chunksDone ?? 0) / (indexProgress.chunksTotal ?? 1)) * 100}%`,
                                  backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)"
                                }}
                              />
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>
                              {(indexProgress.chunksDone ?? 0).toLocaleString()} / {(indexProgress.chunksTotal ?? 0).toLocaleString()} chunks
                            </span>
                            <span className={cn(
                              "font-medium",
                              (indexProgress.chunksPerSecond ?? 0) > 100 ? "text-green-600" : 
                              (indexProgress.chunksPerSecond ?? 0) > 30 ? "text-amber-600" : "text-gray-500"
                            )}>
                              {(indexProgress.chunksPerSecond ?? 0).toLocaleString()}/sec
                              {(indexProgress.etaSeconds ?? 0) > 0 && ` • ETA: ${Math.ceil((indexProgress.etaSeconds ?? 0) / 60)}m`}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Storing progress */}
                      {indexProgress.phase === "storing" && (
                        <div className="space-y-2">
                          <div className="text-xs text-gray-600 truncate flex items-center gap-2">
                            <Database className="h-3 w-3 flex-shrink-0 animate-pulse" />
                            {indexProgress.currentFile || "Writing vectors to database..."}
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div className="bg-green-500 h-2.5 rounded-full animate-pulse w-3/4" 
                              style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(255,255,255,0.2) 8px, rgba(255,255,255,0.2) 16px)" }} />
                          </div>
                        </div>
                      )}

                      {/* Indexing progress */}
                      {indexProgress.phase === "indexing" && (
                        <div className="space-y-2">
                          {(indexProgress.total ?? 0) > 0 ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-gray-600">
                                  Processing {(indexProgress.current ?? 0).toLocaleString()} of {(indexProgress.total ?? 0).toLocaleString()}
                                </span>
                                <span className="font-medium text-[#005596]">
                                  {(indexProgress.total ?? 0) > 0 ? Math.round(((indexProgress.current ?? 0) / (indexProgress.total ?? 1)) * 100) : 0}%
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div 
                                  className="bg-[#005596] h-2.5 rounded-full transition-all duration-300"
                                  style={{ width: `${(indexProgress.total ?? 0) > 0 ? ((indexProgress.current ?? 0) / (indexProgress.total ?? 1)) * 100 : 0}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs text-gray-600 flex items-center gap-2">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Preparing documents for indexing...
                            </div>
                          )}

                          {indexProgress.currentFile && (
                            <div className="text-xs text-gray-600 truncate">
                              <span className="font-medium">Current: </span>
                              {indexProgress.currentFile}
                            </div>
                          )}

                          <div className="flex gap-4 text-xs">
                            <span className="text-green-600 flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" />
                              {(indexProgress.indexed ?? 0).toLocaleString()} indexed
                            </span>
                            <span className="text-gray-500 flex items-center gap-1">
                              <MinusCircle className="h-3 w-3" />
                              {(indexProgress.skipped ?? 0).toLocaleString()} skipped
                            </span>
                            {(indexProgress.errors ?? 0) > 0 && (
                              <span className="text-red-600 flex items-center gap-1">
                                <XCircle className="h-3 w-3" />
                                {(indexProgress.errors ?? 0).toLocaleString()} errors
                              </span>
                            )}
                          </div>

                          {indexProgress.recentFiles.length > 0 && (
                            <div className="max-h-28 overflow-y-auto text-xs space-y-1 border-t border-blue-100 pt-2">
                              <div className="text-gray-500 font-medium mb-1">Recent files:</div>
                              {indexProgress.recentFiles.slice().reverse().map((f, i) => (
                                <div key={i} className="flex items-center gap-1 text-gray-600">
                                  {f.status === "success" && <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />}
                                  {f.status === "skipped" && <MinusCircle className="h-3 w-3 text-gray-400 flex-shrink-0" />}
                                  {f.status === "error" && <XCircle className="h-3 w-3 text-red-500 flex-shrink-0" />}
                                  <span className="truncate">{f.file}</span>
                                  {f.chunks !== undefined && f.chunks > 0 && (
                                    <span className="text-gray-400 flex-shrink-0">({f.chunks} chunks)</span>
                                  )}
                                  {f.reason && (
                                    <span className="text-gray-400 flex-shrink-0 truncate">({f.reason})</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Live error count indicator - clickable to toggle error log */}
                      {errorLog.length > 0 && (
                        <>
                          <div
                            className="flex items-center gap-2 text-xs text-red-600 bg-red-50 rounded px-2 py-1 border border-red-200 cursor-pointer hover:bg-red-100 transition-colors"
                            onClick={() => setErrorLogOpen(!errorLogOpen)}
                          >
                            <AlertTriangle className="h-3 w-3" />
                            <span className="font-medium">{errorLog.length} file(s) failed</span>
                            <ChevronDown className={cn(
                              "h-3 w-3 ml-auto transition-transform",
                              errorLogOpen && "rotate-180"
                            )} />
                          </div>
                          {/* Inline error log collapsible */}
                          {errorLogOpen && (
                            <div className="mt-1 border border-red-200 rounded bg-white">
                              {/* Action buttons */}
                              <div className="flex items-center gap-2 p-2 border-b border-red-100">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50"
                                  onClick={() => {
                                    const text = errorLog.map(e => `[${e.phase}] ${e.file} — ${e.reason}`).join('\n');
                                    navigator.clipboard.writeText(text);
                                    toast.success("Error log copied to clipboard");
                                  }}
                                >
                                  <Copy className="h-3 w-3 mr-1" />
                                  Copy Log
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50"
                                  onClick={() => {
                                    const text = errorLog.map(e => `[${e.timestamp}] [${e.phase}] ${e.file}\n  Reason: ${e.reason}`).join('\n\n');
                                    const blob = new Blob([text], { type: 'text/plain' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `indexing-errors-${new Date().toISOString().slice(0, 10)}.txt`;
                                    a.click();
                                    URL.revokeObjectURL(url);
                                  }}
                                >
                                  <Download className="h-3 w-3 mr-1" />
                                  Download Log
                                </Button>
                              </div>
                              {/* Error list */}
                              <div className="max-h-48 overflow-y-auto p-2 space-y-1">
                                {errorLog.map((e, i) => (
                                  <div key={i} className="flex items-start gap-2 text-xs py-1 border-b border-gray-100 last:border-0">
                                    <XCircle className="h-3 w-3 text-red-500 flex-shrink-0 mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                      <div className="font-medium text-gray-800 truncate" title={e.file}>{e.file.split(/[\\/]/).pop()}</div>
                                      <div className="text-gray-500 truncate" title={e.reason}>{e.reason}</div>
                                      <div className="text-gray-400 text-[10px]">Phase: {e.phase}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Indexing Results + Completion Summary */}
                  {indexResult && (
                    <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-200 space-y-2">
                      <div className="flex items-center gap-3 text-sm">
                        <span className="text-green-700 font-medium">
                          ✓ {indexResult.indexed.toLocaleString()} indexed
                        </span>
                        <span className="text-gray-500">
                          {indexResult.skipped.toLocaleString()} skipped
                        </span>
                        {indexResult.errors > 0 && (
                          <button
                            type="button"
                            onClick={() => setErrorLogOpen(!errorLogOpen)}
                            className="flex items-center gap-1 text-red-600 hover:text-red-800 cursor-pointer transition-colors"
                          >
                            {indexResult.errors.toLocaleString()} errors
                            <ChevronDown className={cn(
                              "h-3 w-3 transition-transform",
                              errorLogOpen && "rotate-180"
                            )} />
                          </button>
                        )}
                      </div>

                      {/* Error log collapsible in completed results */}
                      {indexResult.errors > 0 && errorLog.length > 0 && errorLogOpen && (
                        <div className="mt-2 border border-red-200 rounded bg-red-50 p-2">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-medium text-red-700">Failed Files ({errorLog.length})</span>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-2 text-xs"
                                  onClick={() => {
                                    const logText = errorLog.map(e => `${e.file}: ${e.reason}${e.phase ? ` [${e.phase}]` : ''}`).join('\n');
                                    navigator.clipboard.writeText(logText);
                                  }}
                                >
                                  <Copy className="h-3 w-3 mr-1" /> Copy Log
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-2 text-xs"
                                  onClick={() => {
                                    const logText = errorLog.map(e => `${e.file}: ${e.reason}${e.phase ? ` [${e.phase}]` : ''}`).join('\n');
                                    const blob = new Blob([logText], { type: 'text/plain' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `indexing-errors-${new Date().toISOString().slice(0, 10)}.log`;
                                    a.click();
                                    URL.revokeObjectURL(url);
                                  }}
                                >
                                  <Download className="h-3 w-3 mr-1" /> Download
                                </Button>
                              </div>
                            </div>
                            <div className="max-h-40 overflow-y-auto space-y-1">
                              {errorLog.map((e, i) => (
                                <div key={i} className="text-xs text-red-700 flex items-start gap-1">
                                  <span className="text-red-400 flex-shrink-0">•</span>
                                  <span className="truncate font-mono">{e.file}</span>
                                  {e.reason && <span className="text-red-500 flex-shrink-0">— {e.reason}</span>}
                                  {e.phase && <span className="text-red-400 flex-shrink-0">[{e.phase}]</span>}
                                </div>
                              ))}
                            </div>
                        </div>
                      )}

                      {/* Enhanced Completion Summary */}
                      <div className="border-t border-gray-200 pt-2 space-y-2">
                        {/* Elapsed time & throughput */}
                        {elapsedSeconds > 0 && (
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Timer className="h-3 w-3" />
                              Total: {formatElapsed(elapsedSeconds)}
                            </span>
                            {indexResult.indexed > 0 && elapsedSeconds > 0 && (
                              <span>{(indexResult.indexed / elapsedSeconds).toFixed(1)} docs/sec avg</span>
                            )}
                            {/* Performance Rating */}
                            {indexResult.indexed > 0 && elapsedSeconds > 0 && (() => {
                              const rate = indexResult.indexed / elapsedSeconds;
                              const rating = rate >= 2 ? { label: "Fast", color: "text-green-600 bg-green-50 border-green-200" }
                                : rate >= 0.5 ? { label: "Normal", color: "text-amber-600 bg-amber-50 border-amber-200" }
                                : { label: "Slow", color: "text-red-600 bg-red-50 border-red-200" };
                              return (
                                <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border", rating.color)}>
                                  {rating.label}
                                </span>
                              );
                            })()}
                          </div>
                        )}

                        {/* Transfer method used */}
                        {indexProgress?.prefetchMethod && (
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <CloudDownload className="h-3 w-3" />
                            <span>Transfer: </span>
                            <span className={cn(
                              "font-medium",
                              indexProgress.prefetchMethod === "fastcopy" ? "text-green-600" : "text-amber-600"
                            )}>
                              {indexProgress.prefetchMethod === "fastcopy" ? "FastCopy" : "shutil fallback"}
                            </span>
                            {indexProgress.prefetchElapsed != null && (
                              <span>({indexProgress.prefetchElapsed}s)</span>
                            )}
                          </div>
                        )}

                        {/* Phase breakdown */}
                        {phaseTimings.filter(t => t.endedAt).length > 0 && (
                          <div className="text-xs text-gray-500">
                            <span className="font-medium text-gray-600">Phase breakdown: </span>
                            {phaseTimings.filter(t => t.endedAt).map((t, i, arr) => {
                              const dur = (t.endedAt! - t.startedAt);
                              const secs = Math.floor(dur / 1000);
                              const formatted = secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${secs % 60}s`;
                              return (
                                <span key={i}>
                                  <span className="capitalize">{t.phase}</span>: {formatted}
                                  {i < arr.length - 1 && " · "}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      
                      {indexResult.details && indexResult.details.length > 0 && (
                        <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
                          <CollapsibleTrigger className="flex items-center gap-1 text-xs text-[#005596] mt-2 hover:underline">
                            <ChevronDown className={cn(
                              "h-3 w-3 transition-transform",
                              detailsOpen && "rotate-180"
                            )} />
                            Show details ({indexResult.details.length} files)
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-2 max-h-40 overflow-y-auto space-y-1">
                            {indexResult.details.map((item, i) => (
                              <div key={i} className="text-xs flex items-center gap-2">
                                <span className={cn(
                                  "w-2 h-2 rounded-full flex-shrink-0",
                                  item.status === "success" && "bg-green-500",
                                  item.status === "indexed" && "bg-green-500",
                                  item.status === "skipped" && "bg-gray-400",
                                  item.status === "error" && "bg-red-500"
                                )} />
                                <span className="truncate">{item.file}</span>
                                {item.chunks !== undefined && (
                                  <span className="text-gray-400 flex-shrink-0">({item.chunks} chunks)</span>
                                )}
                                {item.reason && (
                                  <span className="text-gray-400 flex-shrink-0">- {item.reason}</span>
                                )}
                              </div>
                            ))}
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </div>
                  )}

                  {/* Error Log Section removed - now inline above */}

                  {/* Database Documentation Section */}
                  <div className="pt-4 border-t border-[#005596]/20">
                    <h4 className="text-sm font-medium text-[#005596] flex items-center gap-2 mb-2">
                      <BookOpen className="h-4 w-4" />
                      Database Knowledge
                    </h4>
                    <p className="text-xs text-[#005596]/60 mb-3">
                      Generate documentation from database schemas and API endpoints for AI knowledge.
                    </p>
                    
                    <Button
                      onClick={handleGenerateDbDocs}
                      disabled={isGeneratingDocs}
                      variant="outline"
                      className="w-full border-[#005596]/30 text-[#005596] hover:bg-[#005596]/10"
                    >
                      {isGeneratingDocs ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating Docs...
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-4 w-4 mr-2" />
                          Generate DB Docs
                        </>
                      )}
                    </Button>

                    {/* DB Docs Result */}
                    {dbDocsResult && (
                      <div className="mt-3 p-2 bg-green-50 rounded border border-green-200">
                        <p className="text-xs text-green-700 font-medium">
                          ✓ {dbDocsResult.generated_files.length} files generated
                        </p>
                        <p className="text-xs text-green-600 mt-1">
                          Path: {dbDocsResult.output_path}
                        </p>
                        {dbDocsResult.errors.length > 0 && (
                          <p className="text-xs text-amber-600 mt-1">
                            ⚠ {dbDocsResult.errors.length} errors occurred
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </TabsContent>

          {/* Models Settings Tab */}
          <ModelsTabContent />

          {/* General Settings Tab */}
          <TabsContent value="general" className="space-y-4 mt-4">
            <SessionTimeoutSettings />
          </TabsContent>

          {/* Financials Settings Tab */}
          <TabsContent value="financials" className="space-y-4 mt-4">
            <FinancialPackageConfigurator />
          </TabsContent>

          {/* Sales Settings Tab */}
          <TabsContent value="sales" className="space-y-4 mt-4">
            <div className="text-center py-8 text-[#005596]/60">
              <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">Sales settings coming soon</p>
              <p className="text-xs mt-1">
                Configure sales dashboard preferences
              </p>
            </div>
          </TabsContent>

          {/* Labor Settings Tab */}
          <TabsContent value="labor" className="space-y-4 mt-4">
            <LaborSyncContent />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

// Separate component for Models tab to use hooks
function ModelsTabContent() {
  const {
    installedModels,
    recommendedModels,
    currentModel,
    allModels,
    fetchModels,
    changeModel,
    runBenchmark,
    isLoading,
    error,
  } = useModelSelection();

  const handleModelChange = async (model: string) => {
    const success = await changeModel(model);
    if (success) {
      // Optionally show success toast
    }
  };

  return (
    <TabsContent value="models" className="space-y-4 mt-4">
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-[#005596] flex items-center gap-2">
          <Cpu className="h-4 w-4" />
          LLM Model Configuration
        </h3>
        
        <p className="text-xs text-[#005596]/60">
          Select and compare different language models. Larger models are more accurate but slower.
        </p>

        {error && (
          <div className="text-sm text-red-600 bg-red-50 rounded px-3 py-2">
            {error}
          </div>
        )}

        {/* Current Model Selection */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Current Model</Label>
          <ModelSelector
            currentModel={currentModel}
            models={allModels}
            onModelChange={handleModelChange}
            disabled={isLoading}
            isLoading={isLoading}
          />
          <p className="text-xs text-gray-500">
            Model used for document Q&A and agent responses
          </p>
        </div>

        {/* Installed Models List */}
        {installedModels.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Installed Models ({installedModels.length})</Label>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {installedModels.map((model) => (
                <div
                  key={model.name}
                  className={cn(
                    "flex items-center justify-between p-2 rounded border text-sm",
                    model.name === currentModel
                      ? "border-[#005596] bg-[#005596]/5"
                      : "border-gray-200"
                  )}
                >
                  <span className="truncate">{model.name}</span>
                  <span className="text-xs text-gray-500">
                    {model.size ? `${(model.size / 1024 / 1024 / 1024).toFixed(1)} GB` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Refresh Button */}
        <Button
          onClick={fetchModels}
          variant="outline"
          size="sm"
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Refresh Models
        </Button>

        {/* Benchmark Section */}
        <div className="pt-4 border-t border-[#005596]/20">
          <ModelBenchmarkComponent
            models={installedModels}
            currentModel={currentModel}
            onRunBenchmark={runBenchmark}
            onSelectModel={handleModelChange}
            isLoading={isLoading}
          />
        </div>
      </div>
    </TabsContent>
  );
}

// Session Timeout Settings Component
function SessionTimeoutSettings() {
  const { settings, isLoading, error, updateSettings, refetch } = useSessionSettings();
  const [timeoutMinutes, setTimeoutMinutes] = useState(30);
  const [warningSeconds, setWarningSeconds] = useState(60);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize form values when settings are loaded
  useEffect(() => {
    if (settings) {
      setTimeoutMinutes(settings.timeoutMinutes);
      setWarningSeconds(settings.warningSeconds);
      setHasChanges(false);
    }
  }, [settings]);

  // Track changes
  useEffect(() => {
    if (settings) {
      const changed = 
        timeoutMinutes !== settings.timeoutMinutes || 
        warningSeconds !== settings.warningSeconds;
      setHasChanges(changed);
    }
  }, [timeoutMinutes, warningSeconds, settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const success = await updateSettings({
        timeoutMinutes,
        warningSeconds
      });
      
      if (success) {
        toast.success("Session timeout settings saved successfully");
        setHasChanges(false);
      } else {
        toast.error("Failed to save session timeout settings");
      }
    } catch (err) {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (settings) {
      setTimeoutMinutes(settings.timeoutMinutes);
      setWarningSeconds(settings.warningSeconds);
      setHasChanges(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-[#005596]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-[#005596]" />
        <h3 className="text-sm font-medium text-[#005596]">Session Timeout Configuration</h3>
      </div>

      {error && (
        <div className="text-sm text-amber-600 bg-amber-50 rounded px-3 py-2 border border-amber-200">
          ⚠️ {error}. Using default values.
        </div>
      )}

      <div className="space-y-4">
        {/* Inactivity Timeout */}
        <div className="space-y-2">
          <Label htmlFor="timeout-minutes" className="text-sm font-medium">
            Inactivity Timeout (minutes)
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="timeout-minutes"
              type="number"
              min={1}
              max={480}
              value={timeoutMinutes}
              onChange={(e) => setTimeoutMinutes(Math.max(1, Math.min(480, parseInt(e.target.value) || 1)))}
              className="w-24"
            />
            <span className="text-xs text-muted-foreground">
              {timeoutMinutes >= 60 
                ? `${Math.floor(timeoutMinutes / 60)}h ${timeoutMinutes % 60}m`
                : `${timeoutMinutes} minutes`
              }
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Users will be logged out after this period of inactivity. (1-480 minutes)
          </p>
        </div>

        {/* Warning Duration */}
        <div className="space-y-2">
          <Label htmlFor="warning-seconds" className="text-sm font-medium">
            Warning Duration (seconds)
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="warning-seconds"
              type="number"
              min={10}
              max={300}
              value={warningSeconds}
              onChange={(e) => setWarningSeconds(Math.max(10, Math.min(300, parseInt(e.target.value) || 10)))}
              className="w-24"
            />
            <span className="text-xs text-muted-foreground">
              {warningSeconds >= 60 
                ? `${Math.floor(warningSeconds / 60)}m ${warningSeconds % 60}s`
                : `${warningSeconds} seconds`
              }
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Users will see a warning dialog for this duration before being logged out. (10-300 seconds)
          </p>
        </div>

        {/* Preview */}
        <div className="bg-[#005596]/5 rounded-lg p-4 border border-[#005596]/20">
          <p className="text-sm text-[#005596]">
            <strong>Preview:</strong> Warning appears after {timeoutMinutes - Math.ceil(warningSeconds / 60)} minutes of inactivity. 
            User has {warningSeconds} seconds to click "Stay Logged In" before automatic logout.
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-4 border-t border-[#005596]/20">
        <Button
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          className="bg-[#005596] hover:bg-[#005596]/90"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </>
          )}
        </Button>
        
        {hasChanges && (
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={isSaving}
          >
            Reset
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={refetch}
          disabled={isLoading || isSaving}
          className="ml-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
        </Button>
      </div>
    </div>
  );
}

// Labor Sync Content Component
function LaborSyncContent() {
  const [selectedCompany, setSelectedCompany] = useState<string>("CLE");
  const [checkDate, setCheckDate] = useState<string>(() => {
    // Default to most recent Friday
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysToSubtract = dayOfWeek === 0 ? 2 : dayOfWeek === 6 ? 1 : dayOfWeek > 5 ? dayOfWeek - 5 : dayOfWeek + 2;
    const lastFriday = new Date(today);
    lastFriday.setDate(today.getDate() - daysToSubtract);
    return lastFriday.toISOString().split('T')[0];
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncHistory, setSyncHistory] = useState<Array<{
    id: number;
    company: string;
    check_date: string;
    sync_started: string;
    sync_completed: string | null;
    status: string;
    employee_count: number;
    cost_center_count: number;
    error_message: string | null;
  }>>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchSyncHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/labor/sync-history?limit=20`);
      if (response.ok) {
        const data = await response.json();
        setSyncHistory(data);
      }
    } catch (error) {
      console.error("Failed to fetch sync history:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchSyncHistory();
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncResult(null);
    setSyncError(null);

    try {
      const result = await syncPayrollData(selectedCompany, checkDate);
      setSyncResult(result);
      toast.success(`Synced ${result.records || 0} cost centers for ${selectedCompany}`);
      fetchSyncHistory();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Sync failed";
      setSyncError(errorMsg);
      toast.error(errorMsg);
      fetchSyncHistory();
    } finally {
      setIsSyncing(false);
    }
  };

  const formatDuration = (started: string, completed: string | null) => {
    if (!completed) return "—";
    const startMs = new Date(started).getTime();
    const endMs = new Date(completed).getTime();
    const diffSec = Math.round((endMs - startMs) / 1000);
    if (diffSec < 60) return `${diffSec}s`;
    const min = Math.floor(diffSec / 60);
    const sec = diffSec % 60;
    return `${min}m ${sec}s`;
  };

  const formatHistoryDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString("en-US", {
        month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Banknote className="h-4 w-4 text-[#005596]" />
        <h3 className="text-sm font-medium text-[#005596]">Labor Data Sync</h3>
      </div>

      <p className="text-xs text-muted-foreground">
        Sync payroll data from Paylocity to populate the Labor dashboard. 
        Data is aggregated by cost center and cached locally.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="company" className="text-xs">Company</Label>
          <Select value={selectedCompany} onValueChange={setSelectedCompany}>
            <SelectTrigger id="company" className="h-9">
              <SelectValue placeholder="Select company" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CLE">CLE</SelectItem>
              <SelectItem value="PAS">PAS</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="checkDate" className="text-xs">Check Date (YYYY-MM-DD)</Label>
          <Input
            id="checkDate"
            type="date"
            value={checkDate}
            onChange={(e) => setCheckDate(e.target.value)}
            className="h-9"
          />
        </div>
      </div>

      <Button
        onClick={handleSync}
        disabled={isSyncing || !checkDate}
        className="w-full bg-[#005596] hover:bg-[#005596]/90"
      >
        {isSyncing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Syncing Payroll Data...
          </>
        ) : (
          <>
            <CloudDownload className="h-4 w-4 mr-2" />
            Sync Payroll Data
          </>
        )}
      </Button>

      {syncResult && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-md text-xs space-y-2">
          <div className="flex items-center gap-2 text-green-700 font-medium">
            <CheckCircle className="h-4 w-4" />
            Sync Successful
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-green-800">
            <span>Company:</span>
            <span className="font-medium">{syncResult.company}</span>
            <span>Cost Centers:</span>
            <span className="font-medium">{syncResult.records || 0}</span>
            {syncResult.stats && (
              <>
                <span>Employees Processed:</span>
                <span className="font-medium">{syncResult.stats.employees_processed}</span>
                <span>Employees with Data:</span>
                <span className="font-medium">{syncResult.stats.employees_with_data}</span>
                <span>Total Gross:</span>
                <span className="font-medium">${syncResult.stats.total_gross.toLocaleString()}</span>
              </>
            )}
          </div>
        </div>
      )}

      {syncError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs">
          <div className="flex items-center gap-2 text-red-700 font-medium">
            <XCircle className="h-4 w-4" />
            Sync Failed
          </div>
          <p className="text-red-600 mt-1">{syncError}</p>
        </div>
      )}

      <div className="p-3 bg-[#005596]/5 border border-[#005596]/20 rounded-md text-xs text-[#005596]/80">
        <p className="font-medium mb-1">💡 Tips:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Use the check date of a payroll period to sync that period's data</li>
          <li>Sync runs automatically at 2:00 AM daily for the last 6 weeks</li>
          <li>Only CLE and PAS are available in Paylocity</li>
        </ul>
      </div>

      {/* Sync History */}
      <div className="border-t pt-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Sync History</h4>
          <Button variant="ghost" size="sm" onClick={fetchSyncHistory} disabled={historyLoading} className="h-6 px-2">
            <RefreshCw className={`h-3 w-3 ${historyLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <div className="max-h-[260px] overflow-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="text-[10px]">
                <TableHead className="h-7 px-2 text-[10px]">Company</TableHead>
                <TableHead className="h-7 px-2 text-[10px]">Check Date</TableHead>
                <TableHead className="h-7 px-2 text-[10px]">Status</TableHead>
                <TableHead className="h-7 px-2 text-[10px]">Started</TableHead>
                <TableHead className="h-7 px-2 text-[10px]">Duration</TableHead>
                <TableHead className="h-7 px-2 text-[10px] text-right">Emps</TableHead>
                <TableHead className="h-7 px-2 text-[10px] text-right">CCs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {syncHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-4">
                    {historyLoading ? "Loading..." : "No sync history yet"}
                  </TableCell>
                </TableRow>
              ) : (
                syncHistory.map((entry) => (
                  <TableRow key={entry.id} className="text-[11px]">
                    <TableCell className="px-2 py-1.5 font-medium">{entry.company || "—"}</TableCell>
                    <TableCell className="px-2 py-1.5">{entry.check_date}</TableCell>
                    <TableCell className="px-2 py-1.5">
                      {entry.status === "success" && (
                        <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-1.5 py-0.5 rounded text-[10px] font-medium">
                          <CheckCircle className="h-3 w-3" /> OK
                        </span>
                      )}
                      {entry.status === "error" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-1.5 py-0.5 rounded text-[10px] font-medium cursor-help">
                              <XCircle className="h-3 w-3" /> Error
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs text-xs">
                            {entry.error_message || "Unknown error"}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {entry.status === "in_progress" && (
                        <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium">
                          <Loader2 className="h-3 w-3 animate-spin" /> Running
                        </span>
                      )}
                      {entry.status === "no_data" && (
                        <span className="inline-flex items-center gap-1 text-gray-500 bg-gray-50 px-1.5 py-0.5 rounded text-[10px] font-medium">
                          — No data
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-2 py-1.5">{formatHistoryDate(entry.sync_started)}</TableCell>
                    <TableCell className="px-2 py-1.5">{formatDuration(entry.sync_started, entry.sync_completed)}</TableCell>
                    <TableCell className="px-2 py-1.5 text-right">{entry.employee_count || 0}</TableCell>
                    <TableCell className="px-2 py-1.5 text-right">{entry.cost_center_count || 0}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

// Login Audit Content Component (moved from LoginAuditDialog)
function LoginAuditContent() {
  const [loading, setLoading] = useState(false);
  const [logins, setLogins] = useState<LoginRecord[]>([]);
  const [uniqueUsers, setUniqueUsers] = useState<UniqueUser[]>([]);
  const [pageVisits, setPageVisits] = useState<PageVisit[]>([]);
  const [pageSummary, setPageSummary] = useState<PageVisitSummary | null>(null);
  const [days, setDays] = useState("30");
  const [viewMode, setViewMode] = useState<"all" | "unique" | "page-visits">("all");

  const fetchLoginAudit = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/login-audit?days=${days}&limit=200`
      );
      if (response.ok) {
        const data = await response.json();
        setLogins(data.logins || []);
        setUniqueUsers(data.unique_users || []);
      }
    } catch (error) {
      console.error("Failed to fetch login audit:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPageVisits = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/page-visits?days=${days}&limit=500`
      );
      if (response.ok) {
        const data = await response.json();
        setPageVisits(data.visits || []);
        setPageSummary(data.summary || null);
      }
    } catch (error) {
      console.error("Failed to fetch page visits:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === "page-visits") {
      fetchPageVisits();
    } else {
      fetchLoginAudit();
    }
  }, [days, viewMode]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  const parseBrowser = (userAgent: string | null): string => {
    if (!userAgent) return "Unknown";
    if (userAgent.includes("Chrome")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari")) return "Safari";
    if (userAgent.includes("Edge")) return "Edge";
    return "Other";
  };

  const handleRefresh = () => {
    if (viewMode === "page-visits") {
      fetchPageVisits();
    } else {
      fetchLoginAudit();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-[#005596]" />
        <h3 className="text-sm font-medium text-[#005596]">User Activity Audit</h3>
      </div>

      {/* Summary Stats for Page Visits */}
      {viewMode === "page-visits" && pageSummary && (
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-[#005596]/5 rounded-lg p-3 border border-[#005596]/20">
            <div className="text-2xl font-bold text-[#005596]">{pageSummary.total_visits}</div>
            <div className="text-xs text-muted-foreground">Total Page Views</div>
          </div>
          <div className="bg-[#005596]/5 rounded-lg p-3 border border-[#005596]/20">
            <div className="text-2xl font-bold text-[#005596]">{pageSummary.unique_visitors}</div>
            <div className="text-xs text-muted-foreground">Unique Visitors</div>
          </div>
          <div className="bg-[#005596]/5 rounded-lg p-3 border border-[#005596]/20">
            <div className="text-2xl font-bold text-[#005596]">
              {pageSummary.visits_by_page.length > 0 ? pageSummary.visits_by_page[0].page_title : "—"}
            </div>
            <div className="text-xs text-muted-foreground">Most Visited</div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Period:</span>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-[100px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="30">30 days</SelectItem>
              <SelectItem value="90">90 days</SelectItem>
              <SelectItem value="365">1 year</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">View:</span>
          <Select value={viewMode} onValueChange={(v) => setViewMode(v as "all" | "unique" | "page-visits")}>
            <SelectTrigger className="w-[130px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Logins</SelectItem>
              <SelectItem value="unique">Unique Users</SelectItem>
              <SelectItem value="page-visits">Page Visits</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
          className="h-8"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
        </Button>

        <div className="ml-auto text-xs text-muted-foreground">
          {viewMode === "all"
            ? `${logins.length} login${logins.length !== 1 ? "s" : ""}`
            : viewMode === "unique"
            ? `${uniqueUsers.length} user${uniqueUsers.length !== 1 ? "s" : ""}`
            : `${pageVisits.length} visit${pageVisits.length !== 1 ? "s" : ""}`}
        </div>
      </div>

      <ScrollArea className="h-[300px] rounded-md border">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : viewMode === "all" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Email</TableHead>
                <TableHead className="text-xs">Login Time</TableHead>
                <TableHead className="text-xs">IP Address</TableHead>
                <TableHead className="text-xs">Browser</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground text-xs">
                    No login records found
                  </TableCell>
                </TableRow>
              ) : (
                logins.map((login, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium text-xs">
                      {login.name || "—"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {login.email}
                      {login.login_type === "session_resume" && (
                        <span className="ml-1.5 text-muted-foreground text-[10px]">(resumed)</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(login.login_time)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {login.ip_address || "—"}
                    </TableCell>
                    <TableCell className="text-xs">{parseBrowser(login.user_agent)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : viewMode === "unique" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Email</TableHead>
                <TableHead className="text-xs">Last Login</TableHead>
                <TableHead className="text-right text-xs">Login Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {uniqueUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground text-xs">
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                uniqueUsers.map((user, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium text-xs">
                      {user.name || "—"}
                    </TableCell>
                    <TableCell className="text-xs">{user.email}</TableCell>
                    <TableCell className="text-xs">{formatDate(user.last_login)}</TableCell>
                    <TableCell className="text-right font-medium text-xs">
                      {user.login_count}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Page</TableHead>
                <TableHead className="text-xs">Visit Time</TableHead>
                <TableHead className="text-xs">IP Address</TableHead>
                <TableHead className="text-xs">Browser</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageVisits.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground text-xs">
                    No page visits found
                  </TableCell>
                </TableRow>
              ) : (
                pageVisits.map((visit, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium text-xs">
                      {visit.name || visit.email.split("@")[0]}
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="font-medium">{visit.page_title}</span>
                      <span className="text-muted-foreground ml-1">({visit.page_path})</span>
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(visit.visit_time)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {visit.ip_address || "—"}
                    </TableCell>
                    <TableCell className="text-xs">{parseBrowser(visit.user_agent)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </ScrollArea>
    </div>
  );
}
