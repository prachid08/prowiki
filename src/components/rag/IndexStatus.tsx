import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  Database, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  Loader2,
  FolderOpen,
  FileText,
  Clock,
  Zap,
  Timer
} from "lucide-react";
import { API_BASE_URL } from "@/config/api";

interface IndexStatusProps {
  isIndexing: boolean;
  onIndexingChange: (indexing: boolean) => void;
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

interface IndexingProgress {
  current: number;
  total: number;
  file: string;
  docsPerSecond: number;
  etaSeconds: number;
}

export function IndexStatus({ isIndexing, onIndexingChange }: IndexStatusProps) {
  const [status, setStatus] = useState<StatusData | null>(null);
  const [ollamaStatus, setOllamaStatus] = useState<OllamaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [customPath, setCustomPath] = useState("");
  const [showPathInput, setShowPathInput] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [indexingProgress, setIndexingProgress] = useState<IndexingProgress | null>(null);

  const fetchStatus = async () => {
    try {
      const [statusRes, ollamaRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/rag/status`),
        fetch(`${API_BASE_URL}/api/rag/ollama-status`)
      ]);
      
      if (statusRes.ok) {
        const data = await statusRes.json();
        setStatus(data);
        setCustomPath(data.file_share_paths?.join(";") || data.file_share_path || "");
      }
      
      if (ollamaRes.ok) {
        const data = await ollamaRes.json();
        setOllamaStatus(data);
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
    const interval = setInterval(fetchStatus, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const handleIndex = async () => {
    onIndexingChange(true);
    setError(null);
    setIndexingProgress(null);
    
    try {
      // Use streaming endpoint for real-time progress
      const response = await fetch(`${API_BASE_URL}/api/rag/index-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          path: customPath || undefined,
          force: false 
        })
      });
      
      if (!response.ok) {
        throw new Error("Indexing failed");
      }
      
      // Read SSE stream for progress updates
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (reader) {
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.type === "progress") {
                  setIndexingProgress({
                    current: data.current,
                    total: data.total,
                    file: data.file,
                    docsPerSecond: data.docs_per_second || 0,
                    etaSeconds: data.eta_seconds || 0
                  });
                } else if (data.type === "complete") {
                  setIndexingProgress(null);
                }
              } catch {
                // Ignore parse errors
              }
            }
          }
        }
      }
      
      // Refresh status after indexing
      await fetchStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Indexing failed");
    } finally {
      onIndexingChange(false);
      setIndexingProgress(null);
    }
  };
  
  const formatEta = (seconds: number): string => {
    if (seconds <= 0) return "";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Never";
    return new Date(dateStr).toLocaleString();
  };

  if (loading) {
    return (
      <Card className="bg-white shadow-lg border-2 border-[#00B259]">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-[#005596]" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white shadow-lg border-2 border-[#00B259]">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2 text-[#005596]">
          <Database className="h-4 w-4" />
          Index Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Ollama Status */}
        <div className="flex items-center gap-2">
          {ollamaStatus?.status === "online" ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-xs text-green-600">Ollama Online</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-xs text-red-600">Ollama Offline</span>
            </>
          )}
        </div>

        {/* Model Status */}
        {ollamaStatus && (
          <div className="text-xs text-[#005596]/70">
            Model: <span className="font-mono">{ollamaStatus.target_model}</span>
            {ollamaStatus.model_available ? (
              <CheckCircle className="h-3 w-3 text-green-500 inline ml-1" />
            ) : (
              <AlertCircle className="h-3 w-3 text-amber-500 inline ml-1" />
            )}
          </div>
        )}

        {/* Document Stats */}
        {status && (
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-[#005596]/60" />
              <span className="text-[#005596]/80">
                {status.indexed_documents} documents ({status.total_chunks} chunks)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#005596]/60" />
              <span className="text-[#005596]/80">
                Last indexed: {formatDate(status.last_indexed)}
              </span>
            </div>
          </div>
        )}

        {/* Path Configuration */}
        <div className="space-y-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowPathInput(!showPathInput)}
            className="text-xs h-auto py-1 px-2"
          >
            <FolderOpen className="h-3 w-3 mr-1" />
            {showPathInput ? "Hide Path" : "Configure Path"}
          </Button>
          
          {showPathInput && (
            <div className="space-y-2">
              <Label htmlFor="path" className="text-xs text-[#005596]/70">
                Document Folder Path(s) <span className="text-[#005596]/50 font-normal">(semicolon-separated)</span>
              </Label>
              <Input
                id="path"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
                placeholder="\\server\share;C:\OneDrive\Docs"
                className="text-xs h-8 border-[#005596]/30 focus:border-[#005596]"
              />
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">
            {error}
          </div>
        )}

        {/* Indexing Progress */}
        {isIndexing && indexingProgress && (
          <div className="space-y-2 p-2 bg-[#005596]/5 rounded-md">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#005596]/80 truncate max-w-[120px]" title={indexingProgress.file}>
                {indexingProgress.file}
              </span>
              <span className="text-[#005596]/60">
                {indexingProgress.current}/{indexingProgress.total}
              </span>
            </div>
            <Progress 
              value={(indexingProgress.current / indexingProgress.total) * 100} 
              className="h-1.5"
            />
            <div className="flex items-center justify-between text-xs text-[#005596]/60">
              <div className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                <span>{indexingProgress.docsPerSecond} docs/sec</span>
              </div>
              {indexingProgress.etaSeconds > 0 && (
                <div className="flex items-center gap-1">
                  <Timer className="h-3 w-3" />
                  <span>ETA: {formatEta(indexingProgress.etaSeconds)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Index Button */}
        <Button
          onClick={handleIndex}
          disabled={isIndexing || ollamaStatus?.status !== "online"}
          className="w-full bg-[#005596] hover:bg-[#005596]/90"
          size="sm"
        >
          {isIndexing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Indexing...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Index Documents
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
