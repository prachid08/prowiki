"""
Chat Storage Module for ProWiki
Provides persistent storage for chat conversations using SQLite.
"""
import sqlite3
import uuid
from rag.orjson_compat import orjson
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional
from pathlib import Path

logger = logging.getLogger(__name__)

# Database path - relative to the api folder
DB_PATH = Path(__file__).parent / "chat_history.db"


class ChatStorage:
    """Manages persistent storage of chat conversations."""
    
    def __init__(self, db_path: str = None):
        """Initialize the chat storage with database connection."""
        self.db_path = db_path or str(DB_PATH)
        self._init_database()
    
    def _get_connection(self) -> sqlite3.Connection:
        """Get a database connection with row factory."""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn
    
    def _init_database(self):
        """Initialize the database schema."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Create conversations table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS conversations (
                    id TEXT PRIMARY KEY,
                    title TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    message_count INTEGER DEFAULT 0
                )
            """)
            
            # Create messages table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS messages (
                    id TEXT PRIMARY KEY,
                    conversation_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    sources_json TEXT,
                    tools_used_json TEXT,
                    is_data_query BOOLEAN DEFAULT FALSE,
                    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
                )
            """)
            
            # Create indexes for better query performance
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_messages_conversation 
                ON messages(conversation_id)
            """)
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_conversations_updated 
                ON conversations(updated_at DESC)
            """)
            
            conn.commit()
            logger.info(f"[CHAT-STORAGE] Database initialized at {self.db_path}")
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Database initialization failed: {e}")
            raise
        finally:
            conn.close()
    
    def create_conversation(self, title: str = None) -> Dict[str, Any]:
        """Create a new conversation."""
        conv_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO conversations (id, title, created_at, updated_at, message_count)
                VALUES (?, ?, ?, ?, 0)
                """,
                (conv_id, title or "New Conversation", now, now)
            )
            conn.commit()
            
            logger.info(f"[CHAT-STORAGE] Created conversation: {conv_id}")
            return {
                "id": conv_id,
                "title": title or "New Conversation",
                "created_at": now,
                "updated_at": now,
                "message_count": 0
            }
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to create conversation: {e}")
            raise
        finally:
            conn.close()
    
    def get_conversations(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Get list of recent conversations."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT id, title, created_at, updated_at, message_count
                FROM conversations
                ORDER BY updated_at DESC
                LIMIT ?
                """,
                (limit,)
            )
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to get conversations: {e}")
            raise
        finally:
            conn.close()
    
    def get_conversation(self, conversation_id: str) -> Optional[Dict[str, Any]]:
        """Get a single conversation with all its messages."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Get conversation
            cursor.execute(
                """
                SELECT id, title, created_at, updated_at, message_count
                FROM conversations
                WHERE id = ?
                """,
                (conversation_id,)
            )
            conv_row = cursor.fetchone()
            
            if not conv_row:
                return None
            
            conversation = dict(conv_row)
            
            # Get messages
            cursor.execute(
                """
                SELECT id, role, content, timestamp, sources_json, tools_used_json, is_data_query
                FROM messages
                WHERE conversation_id = ?
                ORDER BY timestamp ASC
                """,
                (conversation_id,)
            )
            messages = []
            for row in cursor.fetchall():
                msg = dict(row)
                # Parse JSON fields
                if msg["sources_json"]:
                    msg["sources"] = orjson.loads(msg["sources_json"])
                else:
                    msg["sources"] = []
                if msg["tools_used_json"]:
                    msg["toolsUsed"] = orjson.loads(msg["tools_used_json"])
                else:
                    msg["toolsUsed"] = []
                # Remove raw JSON fields
                del msg["sources_json"]
                del msg["tools_used_json"]
                # Convert is_data_query to boolean
                msg["isDataQuery"] = bool(msg["is_data_query"])
                del msg["is_data_query"]
                messages.append(msg)
            
            conversation["messages"] = messages
            return conversation
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to get conversation {conversation_id}: {e}")
            raise
        finally:
            conn.close()
    
    def add_message(
        self,
        conversation_id: str,
        role: str,
        content: str,
        sources: List[Dict] = None,
        tools_used: List[str] = None,
        is_data_query: bool = False
    ) -> Dict[str, Any]:
        """Add a message to a conversation."""
        msg_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Insert message
            cursor.execute(
                """
                INSERT INTO messages (id, conversation_id, role, content, timestamp, sources_json, tools_used_json, is_data_query)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    msg_id,
                    conversation_id,
                    role,
                    content,
                    now,
                    orjson.dumps(sources).decode() if sources else None,
                    orjson.dumps(tools_used).decode() if tools_used else None,
                    is_data_query
                )
            )
            
            # Update conversation
            cursor.execute(
                """
                UPDATE conversations
                SET updated_at = ?,
                    message_count = message_count + 1
                WHERE id = ?
                """,
                (now, conversation_id)
            )
            
            conn.commit()
            
            logger.info(f"[CHAT-STORAGE] Added message to conversation {conversation_id}")
            return {
                "id": msg_id,
                "conversation_id": conversation_id,
                "role": role,
                "content": content,
                "timestamp": now,
                "sources": sources or [],
                "toolsUsed": tools_used or [],
                "isDataQuery": is_data_query
            }
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to add message: {e}")
            raise
        finally:
            conn.close()
    
    def update_conversation_title(self, conversation_id: str, title: str) -> bool:
        """Update a conversation's title."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                """
                UPDATE conversations
                SET title = ?, updated_at = ?
                WHERE id = ?
                """,
                (title, datetime.now().isoformat(), conversation_id)
            )
            conn.commit()
            
            if cursor.rowcount > 0:
                logger.info(f"[CHAT-STORAGE] Updated title for conversation {conversation_id}")
                return True
            return False
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to update title: {e}")
            raise
        finally:
            conn.close()
    
    def delete_conversation(self, conversation_id: str) -> bool:
        """Delete a conversation and all its messages."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Delete messages first (for databases without foreign key support)
            cursor.execute(
                "DELETE FROM messages WHERE conversation_id = ?",
                (conversation_id,)
            )
            
            # Delete conversation
            cursor.execute(
                "DELETE FROM conversations WHERE id = ?",
                (conversation_id,)
            )
            
            conn.commit()
            
            if cursor.rowcount > 0:
                logger.info(f"[CHAT-STORAGE] Deleted conversation {conversation_id}")
                return True
            return False
        except Exception as e:
            logger.error(f"[CHAT-STORAGE] Failed to delete conversation: {e}")
            raise
        finally:
            conn.close()
    
    def generate_title_from_message(self, message: str, max_length: int = 50) -> str:
        """Generate a conversation title from the first user message."""
        # Clean up the message and truncate
        title = message.strip()
        if len(title) > max_length:
            title = title[:max_length - 3] + "..."
        return title or "New Conversation"


# Global instance
_chat_storage: Optional[ChatStorage] = None


def get_chat_storage() -> ChatStorage:
    """Get or create the global chat storage instance."""
    global _chat_storage
    if _chat_storage is None:
        _chat_storage = ChatStorage()
    return _chat_storage
