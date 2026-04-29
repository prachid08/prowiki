import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  Clock,
  Database,
  Calendar,
  Eye,
  Cpu,
  Boxes,
} from "lucide-react";
import { API_BASE_URL } from "@/config/api";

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

interface VisionStatus {
  available: boolean;
  model: string;
  enabled: boolean;
}

interface ScheduleData {
  enabled: boolean;
  job_state: string;
  schedule: {
    hour: number;
    minute: number;
    days: string;
    display: string;
  };
  next_run: string | null;
  last_run: {
    timestamp: string;
    duration_seconds: number;
    success: boolean;
    result?: {
      indexed: number;
      skipped: number;
      errors: number;
    };
    error?: string;
  } | null;
}

interface ProWikiStatusProps {
  currentModel?: string;
}

export function ProWikiStatus({ currentModel }: ProWikiStatusProps) {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [visionStatus, setVisionStatus] = useState<VisionStatus | null>(null);
  const [embeddingModel, setEmbeddingModel] = useState<{ name: string; dimension: number } | null>(null);
  const [scheduleData, setScheduleData] = useState<ScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ollamaDataRef = useRef<OllamaStatus | null>(null);

  // Use prop model if provided, otherwise fall back to fetched status
  const displayModel = currentModel || ollamaStatus?.target_model;

  const fetchStatus = async () => {
    try {
      const results = await Promise.allSettled([
        fetch(`${API_BASE_URL}/api/rag/status`),
        fetch(`${API_BASE_URL}/api/rag/ollama-status`),
        fetch(`${API_BASE_URL}/api/rag/schedule`),
        fetch(`${API_BASE_URL}/api/rag/config`),
      ]);

      const [statusResult, ollamaResult, scheduleResult, configResult] = results;

      // Process status
      if (statusResult.status === 'fulfilled' && statusResult.value.ok) {
        const data = await statusResult.value.json();
        setStatus(data);
      }

      // Process ollama status - fault tolerant
      let ollamaData: OllamaStatus | null = null;
      if (ollamaResult.status === 'fulfilled' && ollamaResult.value.ok) {
        ollamaData = await ollamaResult.value.json();
        setOllamaStatus(ollamaData);
        ollamaDataRef.current = ollamaData;
      } else {
        // Backend 500 or network error - try direct Ollama API as fallback
        try {
          const directRes = await fetch(`${API_BASE_URL}/api/rag/ollama-models`);
          if (directRes.ok) {
            const directData = await directRes.json();
            ollamaData = {
              status: 'online',
              models: directData.models || [],
              target_model: directData.target_model || '',
              model_available: directData.model_available ?? false,
            };
            setOllamaStatus(ollamaData);
            ollamaDataRef.current = ollamaData;
          }
        } catch {
          // Both failed - keep ollamaData null, will show "unknown" state
        }
      }

      // Process schedule
      if (scheduleResult.status === 'fulfilled' && scheduleResult.value.ok) {
        const data = await scheduleResult.value.json();
        setScheduleData(data);
      }

      // Derive vision + embedding info from config
      if (configResult.status === 'fulfilled' && configResult.value.ok) {
        const configData = await configResult.value.json();
        const visionModel = configData.vision_model || "llava:13b";
        const useVision = configData.use_vision_for_ocr !== false;
        const isAvailable = ollamaData?.status === "online";
        setVisionStatus({
          model: visionModel,
          enabled: useVision,
          available: isAvailable,
        });
        if (configData.embedding_model) {
          setEmbeddingModel({
            name: configData.embedding_model.replace(/^.*\//, ''),
            dimension: configData.embedding_dimension || 1024,
          });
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
    fetchStatus();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    return new Date(dateStr).toLocaleString();
  };

  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return "Not scheduled";
    const date = new Date(dateStr);
    return date.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <Card className="bg-white shadow-lg border-2 border-[#00B259]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2 text-[#005596]">
            <Database className="h-4 w-4" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-[#005596]" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-white shadow-lg border-2 border-red-300">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2 text-[#005596]">
            <Database className="h-4 w-4" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-red-600 text-xs">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white shadow-lg border-2 border-[#00B259]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2 text-[#005596]">
          <Database className="h-4 w-4" />
          System Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {/* Ollama Status */}
        <div className="flex items-center gap-2">
          {ollamaStatus?.status === "online" ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-green-600 font-medium">Ollama Online</span>
            </>
          ) : ollamaStatus === null ? (
            <>
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span className="text-amber-600 font-medium">Ollama Unknown</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-red-600 font-medium">Ollama Offline</span>
            </>
          )}
        </div>

        {/* Models in Use */}
        <div className="pt-2 border-t border-[#005596]/10 space-y-2">
          <div className="flex items-center gap-1.5 text-[#005596]/80 font-medium">
            <Cpu className="h-3.5 w-3.5" />
            <span>Models in Use</span>
          </div>

          {/* Generation Model */}
          <div className="flex items-center gap-2 text-[#005596]/70 pl-1">
            <span className="text-[10px] uppercase tracking-wide w-[52px] shrink-0">Gen</span>
            <span className="font-mono text-[#005596] text-[11px] truncate">
              {displayModel || "Not set"}
            </span>
            {ollamaDataRef.current?.model_available ? (
              <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
            ) : ollamaDataRef.current === null ? (
              <AlertCircle className="h-3 w-3 text-gray-400 shrink-0" />
            ) : (
              <AlertCircle className="h-3 w-3 text-amber-500 shrink-0" />
            )}
          </div>

          {/* Vision OCR Model */}
          {visionStatus && (
            <div className="flex items-center gap-2 text-[#005596]/70 pl-1">
              <span className="text-[10px] uppercase tracking-wide w-[52px] shrink-0">Vision</span>
              <Eye className="h-3 w-3 text-[#005596]/50 shrink-0" />
              <span className="font-mono text-[#005596] text-[11px] truncate">
                {visionStatus.model}
              </span>
              {!visionStatus.enabled ? (
                <span className="text-[9px] text-gray-500 px-1 py-0.5 bg-gray-50 rounded shrink-0">Off</span>
              ) : visionStatus.available ? (
                <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
              ) : (
                <AlertCircle className="h-3 w-3 text-amber-500 shrink-0" />
              )}
            </div>
          )}

          {/* Embedding Model */}
          {embeddingModel && (
            <div className="flex items-center gap-2 text-[#005596]/70 pl-1">
              <span className="text-[10px] uppercase tracking-wide w-[52px] shrink-0">Embed</span>
              <Boxes className="h-3 w-3 text-[#005596]/50 shrink-0" />
              <span className="font-mono text-[#005596] text-[11px] truncate">
                {embeddingModel.name}
              </span>
              <span className="text-[9px] text-[#005596]/50 px-1 py-0.5 bg-[#005596]/5 rounded shrink-0">
                {embeddingModel.dimension}d
              </span>
            </div>
          )}
        </div>
        {status && (
          <>
            <div className="flex items-center gap-2 text-[#005596]/80">
              <FileText className="h-4 w-4 text-[#005596]/60" />
              <span>
                {status.indexed_documents.toLocaleString()} documents ({status.total_chunks.toLocaleString()}{" "}
                chunks)
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#005596]/80">
              <Clock className="h-4 w-4 text-[#005596]/60" />
              <span>Last indexed: {formatDate(status.last_indexed)}</span>
            </div>
          </>
        )}

        {/* Scheduled Indexing Section */}
        {scheduleData && (
          <div className="pt-2 border-t border-[#005596]/10 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#005596]/80">
                <Calendar className="h-4 w-4 text-[#005596]/60" />
                <span className="font-medium">Auto-Index</span>
              </div>
              <div className="flex items-center gap-1">
                {scheduleData.job_state === "active" ? (
                  <span className="text-green-600 text-[10px] font-medium px-1.5 py-0.5 bg-green-50 rounded">
                    Active
                  </span>
                ) : scheduleData.job_state === "paused" ? (
                  <span className="text-amber-600 text-[10px] font-medium px-1.5 py-0.5 bg-amber-50 rounded">
                    Paused
                  </span>
                ) : (
                  <span className="text-gray-500 text-[10px] font-medium px-1.5 py-0.5 bg-gray-50 rounded">
                    Disabled
                  </span>
                )}
              </div>
            </div>

            {scheduleData.enabled && (
              <>
                <div className="text-[#005596]/60 text-[10px]">
                  Schedule: {scheduleData.schedule.display}
                </div>
                {scheduleData.next_run && scheduleData.job_state === "active" && (
                  <div className="text-[#005596]/60 text-[10px]">
                    Next run: {formatTime(scheduleData.next_run)}
                  </div>
                )}
                {scheduleData.last_run && (
                  <div className="text-[10px]">
                    <span className="text-[#005596]/60">Last run: </span>
                    <span className={scheduleData.last_run.success ? "text-green-600" : "text-red-600"}>
                      {scheduleData.last_run.success
                        ? `✓ ${scheduleData.last_run.result?.indexed || 0} indexed`
                        : `✗ Failed`}
                    </span>
                  </div>
                )}

              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
