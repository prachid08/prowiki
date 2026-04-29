import { useState, useCallback, useEffect } from "react";
import * as chatDB from "@/utils/chatIndexedDB";

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

export interface ChartConfig {
  type: 'line' | 'bar' | 'pie';
  title?: string;
  data: Array<Record<string, any>>;
  xKey?: string;
  yKey?: string;
  yKeys?: string[];
  nameKey?: string;
  valueKey?: string;
  colors?: string[];
}

export interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  toolsUsed?: string[];
  isDataQuery?: boolean;
  sources?: Source[];
  chartData?: ChartConfig;
  exportUrl?: string;
  exportFile?: string;
}

export interface Source {
  file_name: string;
  file_path?: string;
  relevance: number;
  excerpt: string;
}

export function useChatStorage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all conversations from IndexedDB
  const fetchConversations = useCallback(async () => {
    try {
      const data = await chatDB.getConversations();
      setConversations(data);
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch conversations";
      setError(message);
      console.error("[useChatStorage] Fetch conversations error:", err);
      return [];
    }
  }, []);

  // Create a new conversation
  const createConversation = useCallback(async (title?: string): Promise<Conversation | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const conversation = await chatDB.createConversation(title);
      setConversations(prev => [conversation, ...prev]);
      setCurrentConversationId(conversation.id);
      return conversation;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create conversation";
      setError(message);
      console.error("[useChatStorage] Create conversation error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get a conversation with messages
  const getConversation = useCallback(async (id: string): Promise<ConversationWithMessages | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const conversation = await chatDB.getConversation(id);
      if (conversation) {
        setCurrentConversationId(id);
      }
      return conversation;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch conversation";
      setError(message);
      console.error("[useChatStorage] Get conversation error:", err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Add a message to a conversation
  const addMessage = useCallback(async (
    conversationId: string,
    role: "user" | "assistant",
    content: string,
    options?: {
      sources?: Source[];
      toolsUsed?: string[];
      isDataQuery?: boolean;
      chartData?: ChartConfig;
      exportUrl?: string;
      exportFile?: string;
    }
  ): Promise<Message | null> => {
    try {
      const message = await chatDB.addMessage(conversationId, role, content, options);
      
      // Update conversation in list (to reflect updated_at and message_count)
      setConversations(prev => {
        const updated = prev.map(conv => {
          if (conv.id === conversationId) {
            return {
              ...conv,
              updated_at: new Date().toISOString(),
              message_count: conv.message_count + 1,
            };
          }
          return conv;
        });
        // Move updated conversation to top
        const index = updated.findIndex(c => c.id === conversationId);
        if (index > 0) {
          const [conv] = updated.splice(index, 1);
          updated.unshift(conv);
        }
        return updated;
      });
      
      return message;
    } catch (err) {
      console.error("[useChatStorage] Add message error:", err);
      return null;
    }
  }, []);

  // Update conversation title
  const updateTitle = useCallback(async (conversationId: string, title: string): Promise<boolean> => {
    try {
      const success = await chatDB.updateConversationTitle(conversationId, title);
      if (success) {
        setConversations(prev =>
          prev.map(conv => (conv.id === conversationId ? { ...conv, title } : conv))
        );
      }
      return success;
    } catch (err) {
      console.error("[useChatStorage] Update title error:", err);
      return false;
    }
  }, []);

  // Delete a conversation
  const deleteConversation = useCallback(async (conversationId: string): Promise<boolean> => {
    try {
      const success = await chatDB.deleteConversation(conversationId);
      if (success) {
        setConversations(prev => prev.filter(conv => conv.id !== conversationId));
        if (currentConversationId === conversationId) {
          setCurrentConversationId(null);
        }
      }
      return success;
    } catch (err) {
      console.error("[useChatStorage] Delete conversation error:", err);
      return false;
    }
  }, [currentConversationId]);

  // Load conversations on mount
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return {
    conversations,
    currentConversationId,
    setCurrentConversationId,
    isLoading,
    error,
    fetchConversations,
    createConversation,
    getConversation,
    addMessage,
    updateTitle,
    deleteConversation,
  };
}
