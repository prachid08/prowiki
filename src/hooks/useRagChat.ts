import { useState, useCallback, useEffect } from "react";
import { API_BASE_URL } from "@/config/api";
import { useChatStorage, Message, Source, ConversationWithMessages } from "./useChatStorage";

const STORAGE_KEY = "rag_current_conversation";

export function useRagChat() {
  const {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    isLoading: storageLoading,
    createConversation,
    getConversation,
    addMessage: saveMessage,
    updateTitle,
    deleteConversation,
    fetchConversations,
  } = useChatStorage();

  const [messages, setMessages] = useState<Message[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Load saved conversation ID on mount
  useEffect(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEY);
      if (savedId && !currentConversationId) {
        loadConversation(savedId);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Save current conversation ID to localStorage
  useEffect(() => {
    try {
      if (currentConversationId) {
        localStorage.setItem(STORAGE_KEY, currentConversationId);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentConversationId]);

  // Load a conversation and its messages
  const loadConversation = useCallback(async (conversationId: string) => {
    const conv = await getConversation(conversationId);
    if (conv) {
      setMessages(conv.messages);
      setSources([]);
      setError(null);
    } else {
      // Conversation not found, clear state
      setMessages([]);
      setSources([]);
      setCurrentConversationId(null);
    }
  }, [getConversation, setCurrentConversationId]);

  // Start a new chat
  const startNewChat = useCallback(async () => {
    setMessages([]);
    setSources([]);
    setError(null);
    setCurrentConversationId(null);
  }, [setCurrentConversationId]);

  // Select an existing conversation
  const selectConversation = useCallback(async (conversationId: string) => {
    await loadConversation(conversationId);
  }, [loadConversation]);

  // Rename a conversation
  const renameConversation = useCallback(async (conversationId: string, title: string) => {
    await updateTitle(conversationId, title);
  }, [updateTitle]);

  // Delete a conversation
  const removeConversation = useCallback(async (conversationId: string) => {
    const success = await deleteConversation(conversationId);
    if (success && conversationId === currentConversationId) {
      setMessages([]);
      setSources([]);
    }
  }, [deleteConversation, currentConversationId]);

  const sendMessage = useCallback(async (content: string) => {
    const userMessage: Message = {
      role: "user",
      content,
      timestamp: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    setSources([]);

    // Ensure we have a conversation
    let convId = currentConversationId;
    if (!convId) {
      const conv = await createConversation();
      if (!conv) {
        setError("Failed to create conversation");
        setIsLoading(false);
        return;
      }
      convId = conv.id;
    }

    // Save user message to server
    await saveMessage(convId, "user", content);

    try {
      // Use the agent endpoint for intelligent routing
      const response = await fetch(`${API_BASE_URL}/api/rag/agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: content,
          history: messages.slice(-10).map(m => ({
            role: m.role,
            content: m.content
          })),
          stream: true
        })
      });

      if (!response.ok) {
        // Try to get error details from the response
        let errorDetail = `Request failed: ${response.status}`;
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorDetail = errorData.detail;
          }
        } catch {
          // Use status text if JSON parsing fails
          errorDetail = `Request failed: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorDetail);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let assistantContent = "";
      let textBuffer = "";
      let toolsUsed: string[] = [];
      let isDataQuery = false;
      let responseSources: Source[] = [];
      let chartData: any = null;
      let exportUrl: string | undefined = undefined;
      let exportFile: string | undefined = undefined;

      // Add placeholder assistant message
      const assistantMessage: Message = {
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
        toolsUsed: [],
        isDataQuery: false,
        chartData: undefined,
        exportUrl: undefined,
        exportFile: undefined
      };
      setMessages(prev => [...prev, assistantMessage]);

      // Helper to update assistant message content
      const updateAssistantContent = (newContent: string, tools?: string[], dataQuery?: boolean, chart?: any, expUrl?: string, expFile?: string) => {
        assistantContent = newContent;
        if (tools) toolsUsed = tools;
        if (dataQuery !== undefined) isDataQuery = dataQuery;
        if (chart !== undefined) chartData = chart;
        if (expUrl !== undefined) exportUrl = expUrl;
        if (expFile !== undefined) exportFile = expFile;
        
        setMessages(prev => {
          const newMessages = [...prev];
          if (newMessages.length > 0) {
            newMessages[newMessages.length - 1] = {
              ...newMessages[newMessages.length - 1],
              content: assistantContent,
              toolsUsed: toolsUsed,
              isDataQuery: isDataQuery,
              chartData: chartData,
              exportUrl: exportUrl,
              exportFile: exportFile
            };
          }
          return newMessages;
        });
      };

      // Process SSE data line
      const processLine = (line: string) => {
        if (!line.startsWith("data: ")) return;
        
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === "[DONE]") return;

        try {
          const data = JSON.parse(jsonStr);
          
          if (data.type === "routing") {
            // Agent routing decision - track which tool is being used
            toolsUsed = [data.tool];
          } else if (data.type === "sources") {
            responseSources = data.sources || [];
            setSources(responseSources);
            if (data.data_query !== undefined) {
              isDataQuery = data.data_query;
            }
          } else if (data.type === "token") {
            updateAssistantContent(assistantContent + data.content, toolsUsed, isDataQuery);
          } else if (data.type === "done") {
            // Final event - update with all tools used, chart data, and export info
            if (data.tools_used) {
              toolsUsed = data.tools_used;
            }
            if (data.data_query !== undefined) {
              isDataQuery = data.data_query;
            }
            if (data.chart_config) {
              chartData = data.chart_config;
            }
            if (data.export_url) {
              exportUrl = data.export_url;
            }
            if (data.export_file) {
              exportFile = data.export_file;
            }
            updateAssistantContent(assistantContent, toolsUsed, isDataQuery, chartData, exportUrl, exportFile);
          } else if (data.type === "error") {
            throw new Error(data.error);
          }
        } catch (parseError) {
          // If JSON parse fails, it might be incomplete - put the line back
          if (parseError instanceof SyntaxError) {
            textBuffer = line + "\n" + textBuffer;
          }
        }
      };

      // Read stream with proper line buffering
      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        
        textBuffer += decoder.decode(value, { stream: true });

        // Process complete lines
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          // Handle CRLF
          if (line.endsWith("\r")) {
            line = line.slice(0, -1);
          }

          // Skip SSE comments and empty lines
          if (line.startsWith(":") || line.trim() === "") continue;

          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6).trim();
            if (jsonStr === "[DONE]") {
              streamDone = true;
              break;
            }
            processLine(line);
          }
        }
      }

      // Final flush of any remaining data
      if (textBuffer.trim()) {
        for (const rawLine of textBuffer.split("\n")) {
          if (!rawLine) continue;
          const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
          if (line.startsWith(":") || line.trim() === "") continue;
          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6).trim();
            if (jsonStr !== "[DONE]") {
              processLine(line);
            }
          }
        }
      }

      // If no content was received, show helpful message based on whether sources were found
      if (!assistantContent) {
        if (responseSources.length > 0) {
          assistantContent = 
            "I found some documents but they don't appear to contain specific information about your query. " +
            "The retrieved documents are shown below - you can review them directly.";
        } else {
          assistantContent = 
            "No matching documents found. Try:\n" +
            "• Rephrasing your question\n" +
            "• Using different keywords\n" +
            "• Checking if the documents have been indexed";
        }
        updateAssistantContent(assistantContent);
      }

      // Save assistant message to server
      await saveMessage(convId, "assistant", assistantContent, {
        sources: responseSources,
        toolsUsed,
        isDataQuery
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to send message";
      setError(errorMessage);
      
      // Remove the empty assistant message on error
      setMessages(prev => prev.filter(m => m.content !== ""));
    } finally {
      setIsLoading(false);
    }
  }, [messages, currentConversationId, createConversation, saveMessage]);

  const clearChat = useCallback(async () => {
    if (currentConversationId) {
      await removeConversation(currentConversationId);
    }
    setMessages([]);
    setSources([]);
    setError(null);
  }, [currentConversationId, removeConversation]);

  return {
    // Chat state
    messages,
    sources,
    isLoading: isLoading || storageLoading,
    error,
    sendMessage,
    clearChat,
    
    // Conversation management
    conversations,
    currentConversationId,
    startNewChat,
    selectConversation,
    renameConversation,
    removeConversation,
    refreshConversations: fetchConversations,
    
    // Sidebar state
    sidebarCollapsed,
    setSidebarCollapsed,
  };
}
