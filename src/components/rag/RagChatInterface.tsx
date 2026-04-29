import { useRef, useEffect, useState } from "react";
import { useRagChat } from "@/hooks/useRagChat";
import { useModelSelection } from "@/hooks/useModelSelection";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { SourceCitation } from "./SourceCitation";
import { ConversationSidebar } from "./ConversationSidebar";
import { ModelSelector } from "./ModelSelector";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Trash2, AlertCircle, Cpu } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface RagChatInterfaceProps {
  modelSelection?: ReturnType<typeof useModelSelection>;
}

export function RagChatInterface({ modelSelection: propModelSelection }: RagChatInterfaceProps) {
  const {
    messages,
    sources,
    isLoading,
    error,
    sendMessage,
    clearChat,
    conversations,
    currentConversationId,
    startNewChat,
    selectConversation,
    renameConversation,
    removeConversation,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useRagChat();

  // Use prop if provided, otherwise use hook directly (backward compatibility)
  const internalModelSelection = useModelSelection();
  const { currentModel, allModels, changeModel, isLoading: modelLoading } = 
    propModelSelection || internalModelSelection;
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showModelSelector, setShowModelSelector] = useState(false);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="flex h-full">
      {/* Conversation Sidebar */}
      <div
        className={cn(
          "border-r border-border bg-muted/30 transition-all duration-200",
          sidebarCollapsed ? "w-12" : "w-64"
        )}
      >
        <ConversationSidebar
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelectConversation={selectConversation}
          onNewChat={startNewChat}
          onDeleteConversation={removeConversation}
          onRenameConversation={renameConversation}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Model indicator header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Cpu className="h-4 w-4" />
            <span>Model:</span>
            {showModelSelector ? (
              <div className="w-48">
                <ModelSelector
                  currentModel={currentModel}
                  models={allModels}
                  onModelChange={(model) => {
                    changeModel(model);
                    setShowModelSelector(false);
                  }}
                  disabled={modelLoading || isLoading}
                  isLoading={modelLoading}
                />
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs font-medium"
                onClick={() => setShowModelSelector(true)}
              >
                {currentModel || "Not set"}
              </Button>
            )}
          </div>
          {showModelSelector && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setShowModelSelector(false)}
            >
              Done
            </Button>
          )}
        </div>
        
        {/* Messages Area */}
        <ScrollArea className="flex-1 p-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <span className="text-3xl">📚</span>
              </div>
              <h3 className="text-lg font-medium text-foreground">Start a Conversation</h3>
              <p className="text-sm max-w-md mt-2">
                Ask questions about your company documents. The AI will search through 
                indexed files and provide answers with citations.
              </p>
            </div>
          ) : (
            <div className="space-y-4 pb-4">
              {messages.map((message, index) => (
                <ChatMessage
                  key={index}
                  role={message.role}
                  content={message.content}
                  timestamp={message.timestamp}
                  isDataQuery={message.isDataQuery}
                  toolsUsed={message.toolsUsed}
                  chartData={message.chartData}
                  exportUrl={message.exportUrl}
                  exportFile={message.exportFile}
                />
              ))}
              
              {/* Show sources after last assistant message */}
              {sources.length > 0 && messages[messages.length - 1]?.role === "assistant" && (
                <SourceCitation sources={sources} />
              )}
              
              {/* Loading indicator */}
              {isLoading && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="text-sm">Searching documents...</span>
                </div>
              )}
              
              {/* Scroll anchor */}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Error Alert */}
        {error && (
          <div className="px-4 pb-2">
            <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-2">
            <ChatInput onSend={sendMessage} disabled={isLoading} />
            {messages.length > 0 && (
              <Button
                variant="outline"
                size="icon"
                onClick={clearChat}
                className="shrink-0"
                title="Clear chat"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
