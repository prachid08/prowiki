import { RagChatInterface } from "@/components/rag/RagChatInterface";
import { ProWikiStatus } from "@/components/rag/ProWikiStatus";
import { useModelSelection } from "@/hooks/useModelSelection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Lightbulb } from "lucide-react";

export default function DocumentChat() {
  const modelSelection = useModelSelection();

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-[#005596] flex items-center gap-3">
            <FileText className="h-8 w-8" />
            ProWiki
          </h1>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <ProWikiStatus currentModel={modelSelection.currentModel} />
            
            <Card className="bg-card shadow-lg border-2 border-[#00B259]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-primary">
                  <Lightbulb className="h-4 w-4" />
                  Tips
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2">
                <p>• Ask specific questions for better results</p>
                <p>• Reference document names if you know them</p>
                <p>• The AI only knows about indexed documents</p>
                <p>• Your chat history is saved automatically</p>
              </CardContent>
            </Card>
          </div>

          {/* Chat Area */}
          <div className="lg:col-span-3">
            <Card className="bg-card shadow-lg border-2 border-[#00B259] h-[calc(100vh-220px)] flex flex-col overflow-hidden">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="text-lg font-medium flex items-center gap-2 text-primary">
                  <img src="/FINAL-ATOM-16px.png" alt="" className="h-5 w-5" />
                  Document Chat
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-0 overflow-hidden">
                <RagChatInterface modelSelection={modelSelection} />
              </CardContent>
            </Card>
          </div>
        </div>
    </div>
  );
}
