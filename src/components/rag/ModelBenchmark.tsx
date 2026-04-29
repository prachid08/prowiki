import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  Trophy, 
  Clock, 
  Target, 
  ChevronDown, 
  PlayCircle,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type ModelBenchmark, type BenchmarkComparison, type OllamaModel } from "@/hooks/useModelSelection";

interface ModelBenchmarkProps {
  models: OllamaModel[];
  currentModel: string;
  onRunBenchmark: (models: string[]) => Promise<BenchmarkComparison | null>;
  onSelectModel: (model: string) => void;
  isLoading?: boolean;
}

export function ModelBenchmarkComponent({
  models,
  currentModel,
  onRunBenchmark,
  onSelectModel,
  isLoading = false,
}: ModelBenchmarkProps) {
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<BenchmarkComparison | null>(null);
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  const toggleModel = (modelName: string) => {
    setSelectedModels(prev => 
      prev.includes(modelName)
        ? prev.filter(m => m !== modelName)
        : [...prev, modelName]
    );
  };

  const selectAll = () => {
    setSelectedModels(models.map(m => m.name));
  };

  const clearSelection = () => {
    setSelectedModels([]);
  };

  const runBenchmark = async () => {
    if (selectedModels.length === 0) return;
    
    setIsRunning(true);
    setResults(null);
    
    const comparison = await onRunBenchmark(selectedModels);
    setResults(comparison);
    setIsRunning(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBg = (score: number) => {
    if (score >= 70) return "bg-green-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="space-y-4">
      {/* Model Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="h-4 w-4" />
            Select Models to Benchmark
          </CardTitle>
          <CardDescription className="text-xs">
            Choose which models to compare. The benchmark tests response quality and speed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={selectAll} className="text-xs">
              Select All
            </Button>
            <Button variant="outline" size="sm" onClick={clearSelection} className="text-xs">
              Clear
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
            {models.map((model) => (
              <label
                key={model.name}
                className={cn(
                  "flex items-center gap-2 p-2 rounded border cursor-pointer transition-colors",
                  selectedModels.includes(model.name)
                    ? "border-[#005596] bg-[#005596]/5"
                    : "border-gray-200 hover:bg-gray-50"
                )}
              >
                <Checkbox
                  checked={selectedModels.includes(model.name)}
                  onCheckedChange={() => toggleModel(model.name)}
                />
                <span className="text-sm truncate flex-1">{model.name}</span>
                {model.name === currentModel && (
                  <Badge variant="secondary" className="text-[10px] px-1 py-0">Active</Badge>
                )}
              </label>
            ))}
          </div>

          <Button
            onClick={runBenchmark}
            disabled={selectedModels.length === 0 || isRunning || isLoading}
            className="w-full bg-[#005596] hover:bg-[#005596]/90"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Running Benchmark...
              </>
            ) : (
              <>
                <PlayCircle className="h-4 w-4 mr-2" />
                Run Benchmark ({selectedModels.length} models)
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Benchmark Results */}
      {results && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Benchmark Results
            </CardTitle>
            {results.recommendation && (
              <div className="flex items-center gap-2 mt-2">
                <Badge className="bg-green-100 text-green-800">
                  Recommended: {results.recommendation}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectModel(results.recommendation!)}
                  className="text-xs h-6"
                >
                  Use This Model
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {results.benchmarks.map((benchmark) => (
              <Collapsible
                key={benchmark.model}
                open={expandedModel === benchmark.model}
                onOpenChange={() => 
                  setExpandedModel(expandedModel === benchmark.model ? null : benchmark.model)
                }
              >
                <div className={cn(
                  "p-3 rounded border",
                  benchmark.rank === 1 ? "border-green-300 bg-green-50" : "border-gray-200"
                )}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {benchmark.rank === 1 && <Trophy className="h-4 w-4 text-yellow-500" />}
                        <span className="font-medium text-sm">{benchmark.model}</span>
                        {benchmark.error && (
                          <Badge variant="destructive" className="text-[10px]">Error</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className={cn("text-sm font-bold", getScoreColor(benchmark.avg_score))}>
                            {benchmark.avg_score.toFixed(1)} pts
                          </div>
                          <div className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {(benchmark.avg_response_time_ms / 1000).toFixed(1)}s avg
                          </div>
                        </div>
                        <ChevronDown className={cn(
                          "h-4 w-4 transition-transform",
                          expandedModel === benchmark.model && "rotate-180"
                        )} />
                      </div>
                    </div>
                    
                    {/* Score bar */}
                    <div className="mt-2">
                      <Progress 
                        value={benchmark.avg_score} 
                        className="h-2"
                      />
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent className="mt-3 pt-3 border-t border-gray-200">
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="text-center p-2 bg-gray-50 rounded">
                          <div className="font-medium">{benchmark.success_rate}%</div>
                          <div className="text-gray-500">Success Rate</div>
                        </div>
                        <div className="text-center p-2 bg-gray-50 rounded">
                          <div className="font-medium">{benchmark.total_time_seconds}s</div>
                          <div className="text-gray-500">Total Time</div>
                        </div>
                        <div className="text-center p-2 bg-gray-50 rounded">
                          <div className="font-medium">#{benchmark.rank}</div>
                          <div className="text-gray-500">Rank</div>
                        </div>
                      </div>

                      {/* Individual question results */}
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {benchmark.results?.map((result, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs p-1.5 bg-gray-50 rounded">
                            {result.success ? (
                              <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
                            ) : (
                              <XCircle className="h-3 w-3 text-red-500 shrink-0" />
                            )}
                            <span className="truncate flex-1" title={result.question}>
                              {result.category}: {result.question.substring(0, 40)}...
                            </span>
                            <span className={cn("font-medium", getScoreColor(result.score))}>
                              {result.score.toFixed(0)}
                            </span>
                            <span className="text-gray-400">
                              {(result.response_time_ms / 1000).toFixed(1)}s
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Tips */}
      <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium mb-1">Benchmark Tips:</p>
          <ul className="list-disc list-inside space-y-0.5">
            <li>Higher scores indicate better response quality</li>
            <li>Faster response times are weighted slightly in ranking</li>
            <li>Run benchmarks when system is idle for accurate results</li>
            <li>Results may vary based on hardware and model quantization</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
