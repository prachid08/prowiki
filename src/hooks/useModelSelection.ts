import { useState, useEffect, useCallback } from "react";
import { API_BASE_URL } from "@/config/api";

export interface OllamaModel {
  name: string;
  size: number;
  modified_at: string;
  digest?: string;
  details?: {
    family?: string;
    parameter_size?: string;
    quantization_level?: string;
  };
}

export interface RecommendedModel {
  name: string;
  description: string;
  type: "recommended" | "quality" | "fast" | "lightweight" | "alternative";
}

export interface BenchmarkResult {
  question: string;
  category: string;
  response_time_ms: number;
  score: number;
  response_preview: string;
  success: boolean;
}

export interface ModelBenchmark {
  model: string;
  total_time_seconds: number;
  avg_response_time_ms: number;
  avg_score: number;
  success_rate: number;
  results: BenchmarkResult[];
  rank?: number;
  error?: string;
}

export interface BenchmarkComparison {
  benchmarks: ModelBenchmark[];
  recommendation: string | null;
  models_tested: number;
  timestamp: string;
}

export function useModelSelection() {
  const [installedModels, setInstalledModels] = useState<OllamaModel[]>([]);
  const [recommendedModels, setRecommendedModels] = useState<RecommendedModel[]>([]);
  const [currentModel, setCurrentModel] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch available models from Ollama and current config
  const fetchModels = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/models`);
      if (!response.ok) {
        throw new Error(`Failed to fetch models: ${response.status}`);
      }
      
      const data = await response.json();
      setInstalledModels(data.installed_models || []);
      setRecommendedModels(data.recommended_models || []);
      setCurrentModel(data.current_model || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch models");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Change the current model
  const changeModel = useCallback(async (modelName: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/models/current`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelName })
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || `Failed to change model: ${response.status}`);
      }
      
      setCurrentModel(modelName);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change model");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Run benchmark comparison
  const runBenchmark = useCallback(async (models: string[]): Promise<BenchmarkComparison | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/rag/models/benchmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ models })
      });
      
      if (!response.ok) {
        throw new Error(`Benchmark failed: ${response.status}`);
      }
      
      return await response.json();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark failed");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch models on mount
  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  // Get all available models (installed + recommended that might be installed)
  const allModels = [...installedModels.map(m => ({
    name: m.name,
    size: m.size,
    isInstalled: true,
    description: recommendedModels.find(r => m.name.startsWith(r.name))?.description || "",
    type: recommendedModels.find(r => m.name.startsWith(r.name))?.type || "installed"
  }))];

  return {
    // Model state
    installedModels,
    recommendedModels,
    allModels,
    currentModel,
    
    // Actions
    fetchModels,
    changeModel,
    runBenchmark,
    
    // Loading state
    isLoading,
    error,
    clearError: () => setError(null)
  };
}
