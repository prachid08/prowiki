import { cn } from "@/lib/utils";
import { User, Bot, Copy, Check, Database, FileText, GitCompare, Calculator, BarChart3, Target, AlertTriangle, Download, FileSpreadsheet, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatChart, ChartConfig } from "./ChatChart";

interface Source {
  file_name: string;
  relevance: number;
  match_type?: "keyword" | "semantic";
}

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  isDataQuery?: boolean;
  toolsUsed?: string[];
  chartData?: ChartConfig;
  exportUrl?: string;
  exportFile?: string;
  sources?: Source[];
}

export function ChatMessage({ role, content, timestamp, isDataQuery, toolsUsed, chartData, exportUrl, exportFile, sources }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Parse markdown tables
  const renderContent = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;
    
    while (i < lines.length) {
      const line = lines[i];
      
      // Check if this is a table (starts with |)
      if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
        // Parse table
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          tableLines.push(lines[i]);
          i++;
        }
        
        if (tableLines.length >= 2) {
          const headerCells = tableLines[0].split('|').filter(c => c.trim()).map(c => c.trim());
          const dataRows = tableLines.slice(2); // Skip header and separator
          
          elements.push(
            <div key={`table-${i}`} className="my-2 overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/50">
                    {headerCells.map((cell, idx) => (
                      <th key={idx} className="border border-muted-foreground/20 px-2 py-1 text-left font-semibold">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataRows.map((row, rowIdx) => {
                    const cells = row.split('|').filter(c => c.trim()).map(c => c.trim());
                    return (
                      <tr key={rowIdx} className="hover:bg-muted/30">
                        {cells.map((cell, cellIdx) => (
                          <td key={cellIdx} className="border border-muted-foreground/20 px-2 py-1">
                            {renderInlineFormatting(cell)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        }
        continue;
      }
      
      // Regular line - handle bold and other formatting
      elements.push(
        <span key={i}>
          {renderInlineFormatting(line)}
          {i < lines.length - 1 && '\n'}
        </span>
      );
      i++;
    }
    
    return elements;
  };
  
  // Render inline formatting (bold, etc.)
  const renderInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div
      className={cn(
        "flex gap-3",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
          isUser ? "bg-blue-500" : isDataQuery ? "bg-emerald-500" : "bg-slate-200"
        )}
      >
        {isUser ? (
          <User className="h-4 w-4 text-white" />
        ) : isDataQuery ? (
          <Database className="h-4 w-4 text-white" />
        ) : (
          <Bot className="h-4 w-4 text-slate-600" />
        )}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 group relative",
          isUser
            ? "bg-blue-500 text-white rounded-br-sm"
            : "bg-slate-100 text-slate-800 rounded-bl-sm"
        )}
      >
        {/* Tools used indicator */}
        {!isUser && toolsUsed && toolsUsed.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {toolsUsed.map((tool, idx) => (
              <Badge 
                key={idx} 
                variant="outline" 
                className={cn(
                  "text-xs",
                  tool === "search_documents" && "bg-blue-50 text-blue-700 border-blue-200",
                  tool === "query_database" && "bg-emerald-50 text-emerald-700 border-emerald-200",
                  tool === "compare_sources" && "bg-purple-50 text-purple-700 border-purple-200",
                  tool === "calculate" && "bg-amber-50 text-amber-700 border-amber-200",
                  tool === "generate_chart" && "bg-indigo-50 text-indigo-700 border-indigo-200",
                  tool === "compare_to_budget" && "bg-teal-50 text-teal-700 border-teal-200",
                  tool === "detect_anomalies" && "bg-red-50 text-red-700 border-red-200",
                  tool === "export_to_excel" && "bg-green-50 text-green-700 border-green-200",
                  tool === "export_to_pdf" && "bg-rose-50 text-rose-700 border-rose-200"
                )}
              >
                {tool === "search_documents" && <><FileText className="h-3 w-3 mr-1" /> Documents</>}
                {tool === "query_database" && <><Database className="h-3 w-3 mr-1" /> Database</>}
                {tool === "compare_sources" && <><GitCompare className="h-3 w-3 mr-1" /> Comparison</>}
                {tool === "calculate" && <><Calculator className="h-3 w-3 mr-1" /> Calculation</>}
                {tool === "generate_chart" && <><BarChart3 className="h-3 w-3 mr-1" /> Chart</>}
                {tool === "compare_to_budget" && <><Target className="h-3 w-3 mr-1" /> Budget</>}
                {tool === "detect_anomalies" && <><AlertTriangle className="h-3 w-3 mr-1" /> Anomalies</>}
                {tool === "export_to_excel" && <><FileSpreadsheet className="h-3 w-3 mr-1" /> Excel Export</>}
                {tool === "export_to_pdf" && <><Download className="h-3 w-3 mr-1" /> PDF Export</>}
              </Badge>
            ))}
          </div>
        )}
        
        {/* Legacy data query indicator (for backward compatibility) */}
        {!isUser && isDataQuery && (!toolsUsed || toolsUsed.length === 0) && (
          <Badge variant="outline" className="mb-2 text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
            📊 Live Database Query
          </Badge>
        )}
        
        {/* Exact match indicator when keyword search found results */}
        {!isUser && sources && sources.some(s => s.match_type === "keyword") && (
          <Badge variant="outline" className="mb-2 text-xs text-green-600 border-green-300 bg-green-50">
            <Search className="h-3 w-3 mr-1" />
            Exact match found
          </Badge>
        )}
        
        {/* Low relevance warning when sources exist but have low scores and no keyword matches */}
        {!isUser && sources && sources.length > 0 && sources.every(s => s.relevance < 0.55) && !sources.some(s => s.match_type === "keyword") && (
          <Badge variant="outline" className="mb-2 text-xs text-amber-600 border-amber-300 bg-amber-50">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Low relevance matches
          </Badge>
        )}
        
        {/* Text with markdown-like rendering */}
        <div className="text-sm whitespace-pre-wrap break-words">
          {renderContent(content)}
        </div>

        {/* Render chart if present */}
        {!isUser && chartData && (
          <ChatChart config={chartData} />
        )}

        {/* Timestamp and copy button */}
        <div
          className={cn(
            "flex items-center gap-2 mt-1 text-xs",
            isUser ? "text-blue-100 justify-end" : "text-slate-400"
          )}
        >
          {timestamp && (
            <span>{new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          )}
          {!isUser && (
            <Button
              variant="ghost"
              size="sm"
              className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="h-3 w-3 text-green-500" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
