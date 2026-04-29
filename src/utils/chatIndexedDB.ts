import type { Conversation, ConversationWithMessages, Message, Source, ChartConfig } from "@/hooks/useChatStorage";

const DB_NAME = "rag_chat_db";
const DB_VERSION = 1;
const CONVERSATIONS_STORE = "conversations";
const MESSAGES_STORE = "messages";

let dbInstance: IDBDatabase | null = null;

function generateId(): string {
  return crypto.randomUUID();
}

export async function initDB(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error("[IndexedDB] Failed to open database:", request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create conversations store
      if (!db.objectStoreNames.contains(CONVERSATIONS_STORE)) {
        const convStore = db.createObjectStore(CONVERSATIONS_STORE, { keyPath: "id" });
        convStore.createIndex("updated_at", "updated_at", { unique: false });
      }

      // Create messages store
      if (!db.objectStoreNames.contains(MESSAGES_STORE)) {
        const msgStore = db.createObjectStore(MESSAGES_STORE, { keyPath: "id" });
        msgStore.createIndex("conversation_id", "conversation_id", { unique: false });
      }
    };
  });
}

export async function createConversation(title?: string): Promise<Conversation> {
  const db = await initDB();
  const now = new Date().toISOString();
  
  const conversation: Conversation = {
    id: generateId(),
    title: title || "New Conversation",
    created_at: now,
    updated_at: now,
    message_count: 0,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE], "readwrite");
    const store = transaction.objectStore(CONVERSATIONS_STORE);
    const request = store.add(conversation);

    request.onsuccess = () => resolve(conversation);
    request.onerror = () => reject(request.error);
  });
}

export async function getConversations(): Promise<Conversation[]> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE], "readonly");
    const store = transaction.objectStore(CONVERSATIONS_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      const conversations = request.result as Conversation[];
      // Sort by updated_at descending (most recent first)
      conversations.sort((a, b) => 
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
      resolve(conversations);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getConversation(id: string): Promise<ConversationWithMessages | null> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE, MESSAGES_STORE], "readonly");
    
    const convStore = transaction.objectStore(CONVERSATIONS_STORE);
    const convRequest = convStore.get(id);

    convRequest.onsuccess = () => {
      const conversation = convRequest.result as Conversation | undefined;
      if (!conversation) {
        resolve(null);
        return;
      }

      const msgStore = transaction.objectStore(MESSAGES_STORE);
      const msgIndex = msgStore.index("conversation_id");
      const msgRequest = msgIndex.getAll(id);

      msgRequest.onsuccess = () => {
        const messages = (msgRequest.result as Message[]).sort(
          (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
        resolve({ ...conversation, messages });
      };
      msgRequest.onerror = () => reject(msgRequest.error);
    };
    convRequest.onerror = () => reject(convRequest.error);
  });
}

export async function addMessage(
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
): Promise<Message> {
  const db = await initDB();
  const now = new Date().toISOString();

  const message: Message = {
    id: generateId(),
    role,
    content,
    timestamp: now,
    sources: options?.sources,
    toolsUsed: options?.toolsUsed,
    isDataQuery: options?.isDataQuery,
    chartData: options?.chartData,
    exportUrl: options?.exportUrl,
    exportFile: options?.exportFile,
  };

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE, MESSAGES_STORE], "readwrite");
    
    // Add message
    const msgStore = transaction.objectStore(MESSAGES_STORE);
    const msgData = { ...message, conversation_id: conversationId };
    msgStore.add(msgData);

    // Update conversation's updated_at and message_count
    const convStore = transaction.objectStore(CONVERSATIONS_STORE);
    const convRequest = convStore.get(conversationId);

    convRequest.onsuccess = () => {
      const conversation = convRequest.result as Conversation;
      if (conversation) {
        conversation.updated_at = now;
        conversation.message_count += 1;
        convStore.put(conversation);
      }
    };

    transaction.oncomplete = () => resolve(message);
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function updateConversationTitle(id: string, title: string): Promise<boolean> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE], "readwrite");
    const store = transaction.objectStore(CONVERSATIONS_STORE);
    const request = store.get(id);

    request.onsuccess = () => {
      const conversation = request.result as Conversation | undefined;
      if (!conversation) {
        resolve(false);
        return;
      }

      conversation.title = title;
      conversation.updated_at = new Date().toISOString();
      const putRequest = store.put(conversation);
      
      putRequest.onsuccess = () => resolve(true);
      putRequest.onerror = () => reject(putRequest.error);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deleteConversation(id: string): Promise<boolean> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE, MESSAGES_STORE], "readwrite");

    // Delete all messages for this conversation
    const msgStore = transaction.objectStore(MESSAGES_STORE);
    const msgIndex = msgStore.index("conversation_id");
    const msgRequest = msgIndex.openCursor(IDBKeyRange.only(id));

    msgRequest.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    // Delete the conversation
    const convStore = transaction.objectStore(CONVERSATIONS_STORE);
    convStore.delete(id);

    transaction.oncomplete = () => resolve(true);
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function clearAllData(): Promise<void> {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([CONVERSATIONS_STORE, MESSAGES_STORE], "readwrite");
    
    transaction.objectStore(CONVERSATIONS_STORE).clear();
    transaction.objectStore(MESSAGES_STORE).clear();

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
