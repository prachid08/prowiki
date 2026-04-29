"""
Query Engine for RAG System

Handles:
- Vector similarity search in ChromaDB
- Building context from retrieved chunks
- Calling Ollama for generation
- Streaming responses
- Source citation
- Routing to SQL Query Engine for data queries
"""

import logging
from rag.orjson_compat import orjson
import numpy as np
from typing import List, Dict, Any, Generator, Optional
import httpx

logger = logging.getLogger(__name__)


class QueryEngine:
    """Handles RAG queries and generation."""
    
    def __init__(self, document_processor=None):
        from .config import RAGConfig
        from .document_processor import DocumentProcessor, get_sentence_transformer
        
        self.config = RAGConfig
        self.processor = document_processor or DocumentProcessor()
        self.embedding_model = get_sentence_transformer()
        self.sql_engine = None  # Lazy-loaded
        
        logger.info(f"QueryEngine initialized with model: {self.config.OLLAMA_MODEL}")
    
    def _get_sql_engine(self):
        """Lazy-load the SQL Query Engine."""
        if self.sql_engine is None:
            from .sql_query_engine import SQLQueryEngine
            self.sql_engine = SQLQueryEngine()
        return self.sql_engine
    
    def _deduplicate_sources(self, chunks: List[Dict[str, Any]], min_relevance: float = None, max_sources: int = 6) -> List[Dict[str, Any]]:
        """
        Deduplicate chunks by document and filter by relevance.
        Returns one entry per unique document with the highest relevance chunk.
        Applies dynamic filtering: stops adding sources when relevance drops significantly.
        """
        # Check if any chunks are keyword matches - lower threshold for exact text matches
        has_keyword_matches = any(c.get("match_type") == "keyword" for c in chunks)
        
        if min_relevance is None:
            # Lower threshold when we have keyword matches since they're reliable
            min_relevance = 0.3 if has_keyword_matches else self.config.MIN_RELEVANCE_THRESHOLD
        
        # Group chunks by file_name, keep the one with highest relevance
        # Prioritize keyword matches over semantic matches for the same document
        doc_map = {}
        for chunk in chunks:
            file_name = chunk.get("file_name", "Unknown")
            relevance = chunk.get("relevance_score", 0)
            match_type = chunk.get("match_type", "semantic")
            
            # Skip chunks below minimum relevance threshold
            if relevance < min_relevance:
                continue
            
            # Keep the chunk with highest relevance for each document
            # But prefer keyword matches over semantic
            if file_name not in doc_map:
                doc_map[file_name] = chunk
            else:
                existing = doc_map[file_name]
                existing_is_keyword = existing.get("match_type") == "keyword"
                new_is_keyword = match_type == "keyword"
                
                # Prefer keyword match, or higher relevance if same type
                if (new_is_keyword and not existing_is_keyword) or \
                   (new_is_keyword == existing_is_keyword and relevance > existing["relevance_score"]):
                    doc_map[file_name] = chunk
        
        # Sort by relevance descending
        unique_sources = sorted(doc_map.values(), key=lambda x: x.get("relevance_score", 0), reverse=True)
        
        # Dynamic cutoff: stop when relevance drops below 70% of top result
        # But skip this for keyword matches since they're reliable
        if unique_sources and not has_keyword_matches:
            top_relevance = unique_sources[0].get("relevance_score", 0)
            cutoff_threshold = top_relevance * 0.70
            unique_sources = [s for s in unique_sources if s.get("relevance_score", 0) >= cutoff_threshold]
        
        # Hard cap on number of sources
        return unique_sources[:max_sources]
    
    def search(self, query: str, top_k: Optional[int] = None) -> List[Dict[str, Any]]:
        """Hybrid search: combines semantic similarity with keyword matching."""
        k = top_k or self.config.TOP_K_RESULTS
        
        # 1. Semantic search
        query_embedding = self.embedding_model.encode([query], convert_to_numpy=True, normalize_embeddings=True).astype(np.float16).tolist()[0]
        results = self.processor.collection.query(
            query_embeddings=[query_embedding],
            n_results=k,
            include=["documents", "metadatas", "distances"]
        )
        
        semantic_chunks = []
        if results["ids"] and results["ids"][0]:
            for i, doc_id in enumerate(results["ids"][0]):
                semantic_chunks.append({
                    "id": doc_id,
                    "text": results["documents"][0][i],
                    "file_name": results["metadatas"][0][i].get("file_name", "Unknown"),
                    "file_path": results["metadatas"][0][i].get("file_path", ""),
                    "chunk_id": results["metadatas"][0][i].get("chunk_id", 0),
                    "relevance_score": 1 - results["distances"][0][i],
                    "match_type": "semantic"
                })
        
        # 2. Keyword search for entity names
        keyword_chunks = self.processor.keyword_search(query, top_k=k)
        
        # 3. Merge results: keyword matches get priority
        seen_ids = set()
        merged = []
        
        # Add keyword matches first (they're likely what user is looking for)
        for chunk in keyword_chunks:
            if chunk["id"] not in seen_ids:
                seen_ids.add(chunk["id"])
                merged.append(chunk)
        
        # Add semantic matches that weren't found by keyword
        for chunk in semantic_chunks:
            if chunk["id"] not in seen_ids:
                seen_ids.add(chunk["id"])
                merged.append(chunk)
        
        # Sort by relevance and limit
        merged.sort(key=lambda x: x.get("relevance_score", 0), reverse=True)
        
        logger.info(f"Hybrid search: {len(keyword_chunks)} keyword + {len(semantic_chunks)} semantic = {len(merged)} merged for query: {query[:50]}...")
        return merged[:k * 2]  # Return more to allow for filtering
    
    def search_tool(self, query: str, max_results: int = 5) -> Dict[str, Any]:
        """Tool-compatible wrapper for document search."""
        chunks = self.search(query, top_k=max_results * 2)
        unique_sources = self._deduplicate_sources(chunks, max_sources=max_results)
        
        return {
            "documents": [
                {
                    "file_name": c["file_name"],
                    "file_path": c.get("file_path", ""),
                    "relevance": round(c["relevance_score"], 3)
                }
                for c in unique_sources
            ],
            "excerpts": [c["text"][:300] for c in unique_sources],
            "count": len(unique_sources)
        }
    
    def build_context(self, chunks: List[Dict[str, Any]], query: str = "") -> str:
        """Build context string from retrieved chunks."""
        # Check if this seems like a financial data query with low relevance results
        financial_keywords = ["financial", "revenue", "sales", "profit", "expenses", 
                            "income", "balance", "results", "budget", "forecast",
                            "margin", "cost", "ebitda", "cash flow", "statement"]
        is_financial_query = any(kw in query.lower() for kw in financial_keywords)
        
        # Check if we have no chunks or all low relevance
        no_good_results = not chunks or all(c.get("relevance_score", 0) < 0.3 for c in chunks)
        
        if no_good_results and is_financial_query:
            return """No relevant financial documents found in the indexed files.

For live financial data, please use:
- Financial Statements page (/financial2) for income statements, balance sheets
- KPI Dashboard (/kpi) for key performance indicators  
- Sales Dashboard (/sales) for sales data and trends

This document chat is for searching company documents, policies, and procedures - not live database data."""
        
        if not chunks:
            return "No relevant documents found."
        
        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            context_parts.append(
                f"[Source {i}: {chunk['file_name']}]\n{chunk['text']}"
            )
        
        return "\n\n---\n\n".join(context_parts)
    
    def format_prompt(self, query: str, context: str) -> str:
        """Format the full prompt with system instructions and context."""
        system_prompt = self.config.SYSTEM_PROMPT.format(context=context)
        return f"{system_prompt}\n\nUSER QUESTION: {query}"
    
    def check_ollama_status(self) -> Dict[str, Any]:
        """Check if Ollama is running and model is available with retry logic."""
        import time
        
        max_retries = 3
        retry_delay = 2  # seconds
        
        for attempt in range(max_retries):
            try:
                response = httpx.get(
                    f"{self.config.OLLAMA_BASE_URL}/api/tags",
                    timeout=5.0
                )
                response.raise_for_status()
                data = response.json()
                
                models = [m["name"] for m in data.get("models", [])]
                model_available = any(
                    self.config.OLLAMA_MODEL in m or m.startswith(self.config.OLLAMA_MODEL)
                    for m in models
                )
                
                return {
                    "status": "online",
                    "models": models,
                    "target_model": self.config.OLLAMA_MODEL,
                    "model_available": model_available
                }
            except Exception as e:
                if attempt < max_retries - 1:
                    logger.warning(f"Ollama check attempt {attempt + 1} failed, retrying in {retry_delay}s...")
                    time.sleep(retry_delay)
                    continue
                logger.error(f"Ollama status check failed after {max_retries} attempts: {e}")
                return {
                    "status": "offline",
                    "error": str(e),
                    "target_model": self.config.OLLAMA_MODEL,
                    "model_available": False
                }
    
    def query(self, query: str, history: Optional[List[Dict[str, str]]] = None) -> Dict[str, Any]:
        """Execute a RAG query and return the full response."""
        # Check if this is a data query that should go to SQL engine
        sql_engine = self._get_sql_engine()
        if sql_engine.detect_data_query(query):
            logger.info(f"Routing query to SQL engine: {query[:50]}...")
            result = sql_engine.execute_data_query(query)
            response_text = sql_engine.generate_response(query, result)
            
            return {
                "answer": response_text,
                "sources": [],
                "data_query": True,
                "sql_result": result if result.get("success") else None,
                "model": "SQL Query Engine"
            }
        
        # Document query - search for relevant chunks
        chunks = self.search(query)
        context = self.build_context(chunks, query)
        
        # Format messages for Ollama
        messages = []
        
        # Add system prompt with context (use dynamic prompt with current date)
        system_prompt = self.config.get_system_prompt().format(context=context)
        messages.append({
            "role": "system",
            "content": system_prompt
        })
        
        # Add history if provided
        if history:
            for msg in history[-6:]:  # Keep last 6 messages for context
                messages.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", "")
                })
        
        # Add current query
        messages.append({
            "role": "user",
            "content": query
        })
        
        # Call Ollama
        try:
            response = httpx.post(
                f"{self.config.OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "messages": messages,
                    "stream": False
                },
                timeout=120.0
            )
            response.raise_for_status()
            data = response.json()
            
            # Deduplicate sources by document and filter by relevance
            unique_sources = self._deduplicate_sources(chunks)
            
            return {
                "answer": data.get("message", {}).get("content", ""),
                "sources": [
                    {
                        "file_name": c["file_name"],
                        "file_path": c.get("file_path", ""),
                        "relevance": round(c["relevance_score"], 3),
                        "excerpt": c["text"][:200] + "..." if len(c["text"]) > 200 else c["text"]
                    }
                    for c in unique_sources
                ],
                "data_query": False,
                "model": self.config.OLLAMA_MODEL
            }
        except httpx.TimeoutException:
            logger.error("Ollama request timed out")
            return {
                "answer": "Request timed out. The model may be loading or the query is too complex.",
                "sources": [],
                "error": "timeout"
            }
        except Exception as e:
            logger.error(f"Ollama query failed: {e}")
            return {
                "answer": f"Error communicating with Ollama: {str(e)}",
                "sources": [],
                "error": str(e)
            }
    
    def _generate_no_match_response(self, query: str, chunks: List[Dict[str, Any]]) -> str:
        """Generate a helpful response when LLM returns nothing."""
        if chunks:
            doc_names = list(set(c.get("file_name", "Unknown") for c in chunks[:3]))
            avg_relevance = sum(c.get("relevance_score", 0) for c in chunks) / len(chunks)
            return (
                f"I found some documents but they don't appear to contain specific information about your query. "
                f"The closest matches (avg {avg_relevance:.0%} relevance) were:\n"
                f"- " + "\n- ".join(doc_names) + "\n\n"
                f"Try rephrasing your question or checking if the relevant documents have been indexed."
            )
        return (
            "I couldn't find any documents matching your query. Try:\n"
            "- Using different keywords\n"
            "- Checking if the documents have been indexed\n"
            "- Asking about a topic covered in the indexed files"
        )
    
    def query_stream(
        self, 
        query: str, 
        history: Optional[List[Dict[str, str]]] = None
    ) -> Generator[Dict[str, Any], None, None]:
        """Execute a RAG query and stream the response."""
        # Check if this is a data query that should go to SQL engine
        sql_engine = self._get_sql_engine()
        if sql_engine.detect_data_query(query):
            logger.info(f"Routing streaming query to SQL engine: {query[:50]}...")
            result = sql_engine.execute_data_query(query)
            response_text = sql_engine.generate_response(query, result)
            
            # Yield sources (empty for SQL queries)
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            # Yield the full response as a single token (since SQL queries are instant)
            yield {
                "type": "token",
                "content": response_text
            }
            
            # Yield completion
            yield {
                "type": "done",
                "model": "SQL Query Engine",
                "data_query": True,
                "sql_result": result if result.get("success") else None
            }
            return
        
        # Document query - search for relevant chunks (retrieve more, filter to best)
        chunks = self.search(query, top_k=15)
        
        # Filter chunks for context: use only top relevant ones
        context_chunks = [c for c in chunks if c.get("relevance_score", 0) >= self.config.MIN_RELEVANCE_THRESHOLD]
        context_chunks = sorted(context_chunks, key=lambda x: x.get("relevance_score", 0), reverse=True)[:5]
        
        context = self.build_context(context_chunks, query)
        
        # Deduplicate sources by document and filter by relevance
        unique_sources = self._deduplicate_sources(chunks)
        
        # Yield sources first
        yield {
            "type": "sources",
            "sources": [
                {
                    "file_name": c["file_name"],
                    "file_path": c.get("file_path", ""),
                    "relevance": round(c["relevance_score"], 3),
                    "excerpt": c["text"][:200] + "..." if len(c["text"]) > 200 else c["text"],
                    "match_type": c.get("match_type", "semantic")
                }
                for c in unique_sources
            ],
            "data_query": False
        }
        
        # Format messages for Ollama (use dynamic prompt with current date)
        messages = []
        system_prompt = self.config.get_system_prompt().format(context=context)
        messages.append({
            "role": "system",
            "content": system_prompt
        })
        
        if history:
            for msg in history[-6:]:
                messages.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", "")
                })
        
        messages.append({
            "role": "user",
            "content": query
        })
        
        # Stream from Ollama
        content_received = False
        try:
            with httpx.stream(
                "POST",
                f"{self.config.OLLAMA_BASE_URL}/api/chat",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "messages": messages,
                    "stream": True
                },
                timeout=120.0
            ) as response:
                response.raise_for_status()
                
                for line in response.iter_lines():
                    if line:
                        try:
                            data = orjson.loads(line)
                            if "message" in data:
                                content = data["message"].get("content", "")
                                if content:
                                    content_received = True
                                    yield {
                                        "type": "token",
                                        "content": content
                                    }
                            
                            if data.get("done", False):
                                # If no content was received, generate a helpful fallback
                                if not content_received:
                                    fallback = self._generate_no_match_response(query, chunks)
                                    yield {
                                        "type": "token",
                                        "content": fallback
                                    }
                                
                                yield {
                                    "type": "done",
                                    "model": self.config.OLLAMA_MODEL,
                                    "data_query": False
                                }
                                break
                        except json.JSONDecodeError:
                            continue
        
        except httpx.TimeoutException:
            yield {
                "type": "error",
                "error": "Request timed out"
            }
        except Exception as e:
            logger.error(f"Streaming query failed: {e}")
            yield {
                "type": "error",
                "error": str(e)
            }
