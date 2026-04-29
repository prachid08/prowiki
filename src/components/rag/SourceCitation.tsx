import { useState } from "react";
import { ChevronDown, ChevronUp, FileText, ExternalLink, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Source {
  file_name: string;
  file_path?: string;
  relevance: number;
  excerpt: string;
}

interface SourceCitationProps {
  sources: Source[];
}

export function SourceCitation({ sources }: SourceCitationProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedSource, setExpandedSource] = useState<number | null>(null);

  if (sources.length === 0) return null;

  const handleOpenDocument = (e: React.MouseEvent, filePath: string) => {
    e.stopPropagation();
    if (filePath) {
      window.open(`/api/rag/document?path=${encodeURIComponent(filePath)}`, '_blank');
    }
  };

  const handleDownloadDocument = (e: React.MouseEvent, filePath: string) => {
    e.stopPropagation();
    if (filePath) {
      const link = document.createElement('a');
      link.href = `/api/rag/document?path=${encodeURIComponent(filePath)}`;
      link.download = '';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="mt-2 ml-11">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsExpanded(!isExpanded)}
        className="text-xs text-slate-500 hover:text-slate-700 h-auto py-1 px-2"
      >
        <FileText className="h-3 w-3 mr-1" />
        {sources.length} source{sources.length > 1 ? "s" : ""} cited
        {isExpanded ? (
          <ChevronUp className="h-3 w-3 ml-1" />
        ) : (
          <ChevronDown className="h-3 w-3 ml-1" />
        )}
      </Button>

      {isExpanded && (
        <div className="mt-2 space-y-2">
          {sources.map((source, index) => (
            <div
              key={index}
              className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden"
            >
              <button
                onClick={() => setExpandedSource(expandedSource === index ? null : index)}
                className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-blue-500 shrink-0" />
                  <span className="text-sm font-medium text-slate-700 truncate">
                    {source.file_name}
                  </span>
                  {source.file_path && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleOpenDocument(e, source.file_path!)}
                        className="p-1 hover:bg-blue-100 rounded transition-colors"
                        title="Open in browser"
                      >
                        <ExternalLink className="h-4 w-4 text-blue-600" />
                      </button>
                      <button
                        onClick={(e) => handleDownloadDocument(e, source.file_path!)}
                        className="p-1 hover:bg-green-100 rounded transition-colors"
                        title="Download document"
                      >
                        <Download className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full",
                      source.relevance >= 0.8
                        ? "bg-green-100 text-green-700"
                        : source.relevance >= 0.6
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {Math.round(source.relevance * 100)}% match
                  </span>
                  {expandedSource === index ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              </button>

              {expandedSource === index && (
                <div className="px-3 pb-3 pt-1 border-t border-slate-200">
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                    {source.excerpt}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
