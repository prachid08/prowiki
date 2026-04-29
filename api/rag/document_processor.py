"""
Document Processor for RAG System

Handles:
- Scanning file shares for documents
- Extracting text from PDFs, Word, Excel, Text files
- Chunking documents with overlap
- Generating embeddings
- Storing in ChromaDB
"""

import os
import logging
import hashlib
import subprocess
import threading
import queue
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor, as_completed, wait, FIRST_COMPLETED
# deque no longer needed - using set for O(1) removal
from rag.orjson_compat import orjson
import time

# Prevent Tesseract from spawning 4 internal OpenMP threads per instance.
# With N OCR workers, this would create 4*N threads fighting for CPU.
# Setting to 1 lets our ThreadPoolExecutor control parallelism cleanly.
os.environ.setdefault('OMP_THREAD_LIMIT', '1')

logger = logging.getLogger(__name__)

# Lazy imports for heavy libraries
_chromadb = None
_chromadb_lock = threading.Lock()
_sentence_transformer = None
_sentence_transformer_lock = threading.Lock()
_ppt_com_lock = threading.Lock()  # Serialize PowerPoint COM automation across threads
_xxhash = None
_xxhash_checked = False


class _Blake2Hash:
    """Drop-in fallback with xxhash-like update/hexdigest methods."""

    def __init__(self, data: bytes = b""):
        self._hasher = hashlib.blake2b(digest_size=8)
        if data:
            self.update(data)

    def update(self, data: bytes):
        self._hasher.update(data)

    def hexdigest(self) -> str:
        return self._hasher.hexdigest()


def _get_xxhash_module():
    global _xxhash, _xxhash_checked
    if not _xxhash_checked:
        _xxhash_checked = True
        try:
            import xxhash as xxhash_module
            _xxhash = xxhash_module
        except Exception as exc:
            logger.warning("[HASH] xxhash unavailable, falling back to hashlib.blake2b: %s", exc)
            _xxhash = None
    return _xxhash


def _create_fast_hasher(data: bytes = b""):
    xxhash_module = _get_xxhash_module()
    if xxhash_module is not None:
        return xxhash_module.xxh64(data)
    return _Blake2Hash(data)


def _fast_hexdigest(data: bytes) -> str:
    return _create_fast_hasher(data).hexdigest()

def get_chromadb():
    global _chromadb
    with _chromadb_lock:
        if _chromadb is None:
            logger.info("[CHROMADB] Starting chromadb import...")
            try:
                import chromadb
                _chromadb = chromadb
                logger.info("[CHROMADB] Import successful")
            except Exception as e:
                logger.error(f"[CHROMADB] Import FAILED: {e}")
                import traceback
                traceback.print_exc()
                raise
    return _chromadb

def get_sentence_transformer():
    global _sentence_transformer
    with _sentence_transformer_lock:
        if _sentence_transformer is None:
            logger.info("[EMBEDDING] Starting model initialization...")
            try:
                from sentence_transformers import SentenceTransformer
                from .config import RAGConfig
                device = "cuda" if RAGConfig.use_gpu() else "cpu"
                logger.info(f"[EMBEDDING] Loading model '{RAGConfig.EMBEDDING_MODEL}' on device: {device}...")
                _sentence_transformer = SentenceTransformer(RAGConfig.EMBEDDING_MODEL, device=device, trust_remote_code=True)
                dim = _sentence_transformer.get_sentence_embedding_dimension()
                logger.info(f"[EMBEDDING] Model loaded successfully. Dimension: {dim}")
                
                # JIT-compile the model for faster inference (PyTorch 2.x+)
                if device == "cuda":
                    try:
                        import torch
                        # Enable TF32 for faster matrix math on Ampere+ / Blackwell GPUs
                        torch.backends.cuda.matmul.allow_tf32 = True
                        torch.backends.cudnn.allow_tf32 = True
                        logger.info("[EMBEDDING] TF32 enabled for faster matrix operations")
                        if hasattr(torch, 'compile'):
                            logger.info("[EMBEDDING] Applying torch.compile() for JIT optimization...")
                            _sentence_transformer.model = torch.compile(_sentence_transformer.model)
                            # Warmup pass to trigger compilation
                            _sentence_transformer.encode(["warmup"], convert_to_numpy=True)
                            # Clear VRAM from compilation artifacts
                            torch.cuda.empty_cache()
                            logger.info("[EMBEDDING] torch.compile() applied successfully")
                    except Exception as compile_err:
                        logger.warning(f"[EMBEDDING] torch.compile() skipped: {compile_err}")
            except Exception as e:
                logger.error(f"[EMBEDDING] CRASH during model load: {e}")
                import traceback
                traceback.print_exc()
                raise
    return _sentence_transformer


class EmbeddingDimensionMismatchError(Exception):
    """Raised when embedding dimension doesn't match collection."""
    pass


class DocumentProcessor:
    """Processes documents for RAG indexing."""
    
    # Lock to serialize ChromaDB writes (SQLite doesn't handle concurrent writes)
    _chroma_write_lock = threading.Lock()
    
    def __init__(self):
        from .config import RAGConfig
        self.config = RAGConfig
        self.config.ensure_directories()
        
        # Initialize ChromaDB
        chromadb = get_chromadb()
        self.chroma_client = chromadb.PersistentClient(path=self.config.CHROMA_PERSIST_DIR)
        self.collection = self.chroma_client.get_or_create_collection(
            name=self.config.CHROMA_COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"}
        )
        
        # Metadata storage
        self.metadata_file = os.path.join(self.config.CHROMA_PERSIST_DIR, "metadata.json")
        self.metadata = self._load_metadata()
        
        logger.info(f"DocumentProcessor initialized with {self.collection.count()} documents")
    
    def _load_metadata(self) -> Dict[str, Any]:
        """Load metadata from file."""
        if os.path.exists(self.metadata_file):
            with open(self.metadata_file, 'rb') as f:
                return orjson.loads(f.read())
        return {"files": {}, "last_indexed": None, "embedding_model": None, "embedding_dimension": None}
    
    def _save_metadata(self):
        """Save metadata to file."""
        with open(self.metadata_file, 'wb') as f:
            f.write(orjson.dumps(self.metadata, option=orjson.OPT_INDENT_2 | orjson.OPT_NON_STR_KEYS))
    
    def _get_embedding_dimension(self) -> int:
        """Get the actual embedding dimension from the current model."""
        model = get_sentence_transformer()
        test_embedding = model.encode(["test"], convert_to_numpy=True)
        return test_embedding.shape[1]
    
    def _check_embedding_compatibility(self) -> Dict[str, Any]:
        """
        Check if current embedding model is compatible with existing collection.
        Returns dict with 'compatible' bool and details.
        """
        current_model = self.config.EMBEDDING_MODEL
        current_dim = self._get_embedding_dimension()
        
        stored_model = self.metadata.get("embedding_model")
        stored_dim = self.metadata.get("embedding_dimension")
        
        result = {
            "compatible": True,
            "current_model": current_model,
            "current_dimension": current_dim,
            "stored_model": stored_model,
            "stored_dimension": stored_dim,
            "collection_count": self.collection.count()
        }
        
        # If collection is empty, no compatibility issue
        if self.collection.count() == 0:
            return result
        
        # If metadata has dimension info, compare
        if stored_dim and stored_dim != current_dim:
            result["compatible"] = False
            result["error"] = (
                f"Embedding dimension mismatch: Collection expects {stored_dim}-dim embeddings "
                f"(from model '{stored_model}'), but current model '{current_model}' produces {current_dim}-dim. "
                f"Reset the index to use the new model."
            )
            return result
        
        # Try a probe insert to detect Chroma-level mismatch (for legacy collections without metadata)
        if stored_dim is None and self.collection.count() > 0:
            try:
                import numpy as np
                probe_id = "__dimension_probe__"
                probe_embedding = np.zeros((1, current_dim), dtype=np.float32)
                self.collection.add(
                    ids=[probe_id],
                    embeddings=probe_embedding.tolist(),
                    documents=["probe"]
                )
                # Success - delete probe
                self.collection.delete(ids=[probe_id])
            except Exception as e:
                error_str = str(e)
                if "expecting embedding with dimension" in error_str.lower():
                    # Extract expected dimension from error
                    import re
                    match = re.search(r'dimension of (\d+)', error_str)
                    expected_dim = int(match.group(1)) if match else "unknown"
                    result["compatible"] = False
                    result["stored_dimension"] = expected_dim
                    result["error"] = (
                        f"Embedding dimension mismatch: Collection expects {expected_dim}-dim embeddings, "
                        f"but current model '{current_model}' produces {current_dim}-dim. "
                        f"Reset the index to use the new model."
                    )
        
        return result
    
    def _get_file_hash(self, file_path: str) -> str:
        """Generate hash of file for change detection using xxHash with size-based optimization."""
        try:
            file_size = os.path.getsize(file_path)
            
            # Small files (< 1MB): Read entire file in one syscall - faster for network I/O
            if file_size < 1_048_576:
                with open(file_path, 'rb') as f:
                    return _fast_hexdigest(f.read())
            
            # Large files: Use streaming with 256KB chunks to avoid memory issues
            hasher = _create_fast_hasher()
            with open(file_path, 'rb') as f:
                while chunk := f.read(262144):  # 256KB chunks (fewer syscalls)
                    hasher.update(chunk)
            return hasher.hexdigest()
        except Exception:
            return ""
    
    def _hash_documents_parallel_streaming(self, documents: List[Dict], num_workers: int = 256):
        """
        Hash all documents in parallel with continuous pipeline - no idle time.
        Uses set for O(1) removal and FIRST_COMPLETED to keep all workers busy.
        Eliminates getsize() call - reads up to 1MB directly to halve network round-trips.
        """
        hashes = {}
        total = len(documents)
        processed = 0
        last_yield_count = 0
        yield_interval = max(500, total // 400)
        
        # Load cached mtime/hash for incremental skip
        cached_files = self.metadata.get("files", {})
        skipped = 0
        
        # Detect UNC path and use more workers for SMB
        sample_path = documents[0]["path"] if documents else ""
        if sample_path.startswith("\\\\"):
            from .config import RAGConfig
            num_workers = RAGConfig.UNC_HASH_WORKERS
            logger.info(f"UNC path detected, using {num_workers} workers for SMB")
        
        def hash_file(doc):
            path = doc["path"]
            doc_mtime = doc.get("mtime")
            doc_size = doc.get("size")
            
            # Use mtime+size as change detection key (no file read needed!)
            if doc_mtime is not None and doc_size is not None:
                change_key = f"{int(doc_mtime)}_{doc_size}"
                
                # Check if unchanged from cache
                if path in cached_files:
                    cached = cached_files[path]
                    cached_key = cached.get("change_key") or (
                        f"{int(cached.get('mtime'))}_{cached.get('size')}" 
                        if cached.get("mtime") and cached.get("size") else None
                    )
                    if cached_key == change_key:
                        return path, change_key, True  # Skipped - unchanged
                
                return path, change_key, False  # New or changed file
            
            # Fallback: if mtime/size missing, do actual hash (rare case)
            try:
                with open(path, 'rb') as f:
                    data = f.read(1_048_576)
                    if len(data) < 1_048_576:
                        return path, _fast_hexdigest(data), False
                    else:
                        hasher = _create_fast_hasher(data)
                        while chunk := f.read(262144):
                            hasher.update(chunk)
                        return path, hasher.hexdigest(), False
            except Exception:
                return path, "", False
        
        with ThreadPoolExecutor(max_workers=num_workers) as executor:
            pending = set()  # O(1) add/remove instead of deque
            doc_iter = iter(documents)
            
            # Initial fill - keep 2x workers in flight for continuous processing
            for _ in range(min(num_workers * 2, total)):
                try:
                    doc = next(doc_iter)
                    future = executor.submit(hash_file, doc)
                    pending.add(future)
                except StopIteration:
                    break
            
            # Process as completed, immediately submit new ones
            while pending:
                done, pending = wait(pending, return_when=FIRST_COMPLETED)
                
                for future in done:
                    path, file_hash, was_skipped = future.result()
                    hashes[path] = file_hash
                    processed += 1
                    if was_skipped:
                        skipped += 1
                    
                    # Submit next file immediately to keep workers busy
                    try:
                        doc = next(doc_iter)
                        new_future = executor.submit(hash_file, doc)
                        pending.add(new_future)
                    except StopIteration:
                        pass
                    
                    # Yield progress at intervals
                    if processed - last_yield_count >= yield_interval or processed == total:
                        last_yield_count = processed
                        yield {
                            "type": "hash_progress",
                            "hashed": processed,
                            "total": total,
                            "skipped": skipped,
                            "current_file": os.path.basename(path),
                            "percent": round(processed / total * 100, 1) if total > 0 else 0
                        }
        
        # Yield final result
        yield {"type": "hash_result", "hashes": hashes, "skipped": skipped}
    
    def _hash_documents_parallel(self, documents: List[Dict], num_workers: int = 256) -> Dict[str, str]:
        """
        Hash all documents in parallel for fast change detection.
        Returns dict mapping file_path -> hash.
        Uses ThreadPoolExecutor with high worker count for I/O-bound network operations.
        """
        hashes = {}
        
        def hash_file(doc):
            path = doc["path"]
            try:
                return path, self._get_file_hash(path)
            except Exception as e:
                logger.warning(f"Failed to hash {path}: {e}")
                return path, ""
        
        with ThreadPoolExecutor(max_workers=num_workers) as executor:
            futures = {executor.submit(hash_file, doc): doc for doc in documents}
            for future in as_completed(futures):
                path, file_hash = future.result()
                hashes[path] = file_hash
        
        return hashes
    
    def _normalize_path(self, path: str) -> str:
        """
        Normalize a file path, handling UNC paths properly.
        - Preserves leading \\\\ for UNC paths
        - Collapses doubled backslashes in the middle of the path
        - Converts forward slashes to backslashes on Windows
        """
        if not path:
            return path
        
        # Replace forward slashes with backslashes
        normalized = path.replace('/', '\\')
        
        # Check if it's a UNC path (starts with \\)
        is_unc = normalized.startswith('\\\\')
        
        if is_unc:
            # Remove leading \\\\ temporarily
            rest = normalized[2:]
            # Collapse any doubled backslashes in the rest
            while '\\\\' in rest:
                rest = rest.replace('\\\\', '\\')
            normalized = '\\\\' + rest
        else:
            # For local paths, just collapse doubled backslashes
            while '\\\\' in normalized:
                normalized = normalized.replace('\\\\', '\\')
        
        logger.debug(f"Path normalized: '{path}' -> '{normalized}'")
        return normalized
    
    def _load_saved_credentials(self) -> tuple:
        """Load saved UNC credentials from file."""
        import base64
        creds_file = os.path.expanduser("~/.probi_unc_credentials.json")
        try:
            if os.path.exists(creds_file):
                with open(creds_file, 'rb') as f:
                    data = orjson.loads(f.read())
                username = data.get("username", "")
                password = base64.b64decode(data.get("password", "")).decode()
                if username and password:
                    logger.info(f"[UNC] Loaded saved credentials for user: {username}")
                    return username, password
        except Exception as e:
            logger.warning(f"Could not load saved credentials: {e}")
        return "", ""
    
    def _connect_unc_share(self, path: str, username: str = None, password: str = None) -> Dict[str, Any]:
        """
        Connect to a UNC share using provided credentials.
        Uses 'net use' command on Windows.
        
        Args:
            path: UNC path (e.g., \\\\server\\share\\folder)
            username: Domain\\username or username
            password: Password for the account
            
        Returns:
            Dict with 'connected' (bool) and 'error' (str) if failed
        """
        result = {"connected": False, "error": None, "share": None}
        
        # Only process UNC paths
        if not path or not path.startswith("\\\\"):
            result["connected"] = True  # Not a UNC path, skip
            result["error"] = "Not a UNC path, skipping connection"
            return result
        
        # Extract share root from path (e.g., \\server\share from \\server\share\folder\subfolder)
        parts = path.replace("\\\\", "").split("\\")
        if len(parts) >= 2:
            share_root = f"\\\\{parts[0]}\\{parts[1]}"
        else:
            result["error"] = f"Invalid UNC path format: {path}"
            return result
        
        result["share"] = share_root
        
        # Use provided credentials, fall back to saved file, then to config
        unc_user = username or self.config.UNC_USERNAME
        unc_pass = password or self.config.UNC_PASSWORD
        
        # If still no credentials, try loading from saved file
        if not unc_user or not unc_pass:
            saved_user, saved_pass = self._load_saved_credentials()
            unc_user = unc_user or saved_user
            unc_pass = unc_pass or saved_pass
        
        if not unc_user or not unc_pass:
            # No credentials configured, try direct access
            logger.info(f"No UNC credentials configured, attempting direct access to {share_root}")
            result["connected"] = True
            result["error"] = "No credentials configured, using current user context"
            return result
        
        try:
            # First, try to disconnect any existing connection (ignore errors)
            subprocess.run(
                ["net", "use", share_root, "/delete", "/y"],
                capture_output=True,
                timeout=10
            )
            
            # Connect with credentials
            logger.info(f"Connecting to UNC share {share_root} as {unc_user}")
            cmd = ["net", "use", share_root, f"/user:{unc_user}", unc_pass]
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            
            if proc.returncode == 0:
                logger.info(f"Successfully connected to {share_root}")
                result["connected"] = True
            else:
                error_msg = proc.stderr.strip() or proc.stdout.strip() or f"net use failed with code {proc.returncode}"
                logger.error(f"Failed to connect to {share_root}: {error_msg}")
                result["error"] = error_msg
                
        except subprocess.TimeoutExpired:
            result["error"] = f"Connection to {share_root} timed out"
            logger.error(result["error"])
        except Exception as e:
            result["error"] = f"Error connecting to {share_root}: {str(e)}"
            logger.error(result["error"])
        
        return result
    
    def _scandir_recursive(self, path: str):
        """
        Recursively scan directories using os.scandir() for efficiency.
        Uses deque for iterative traversal (avoids recursion limits).
        
        Yields DirEntry objects for all files.
        """
        from collections import deque
        dirs_to_process = deque([path])
        
        while dirs_to_process:
            current_dir = dirs_to_process.popleft()
            try:
                with os.scandir(current_dir) as it:
                    for entry in it:
                        try:
                            if entry.is_dir(follow_symlinks=False):
                                # Skip hidden directories
                                if not entry.name.startswith('.'):
                                    dirs_to_process.append(entry.path)
                            else:
                                yield entry
                        except OSError as e:
                            logger.warning(f"Cannot access {entry.path}: {e}")
            except PermissionError as e:
                logger.warning(f"Cannot access directory {current_dir}: {e}")
            except OSError as e:
                logger.warning(f"Error scanning {current_dir}: {e}")
    
    def _scandir_parallel(self, root_path: str, num_workers: int = 16):
        """
        Parallel directory scanner using work queue pattern.
        Scans multiple directories concurrently for faster UNC/network performance.
        
        Yields:
            - ("dir", dir_path) for each directory scanned
            - ("file", DirEntry) for each matching file found
        """
        from queue import Queue, Empty
        from threading import Lock
        import threading
        
        dir_queue = Queue()
        dir_queue.put(root_path)
        results = Queue()
        active_workers = [0]
        lock = Lock()
        done = threading.Event()
        queued_dirs = [1]  # Track total dirs queued
        
        def worker():
            while not done.is_set():
                try:
                    dir_path = dir_queue.get(timeout=0.05)
                except Empty:
                    continue
                
                with lock:
                    active_workers[0] += 1
                
                try:
                    with os.scandir(dir_path) as it:
                        for entry in it:
                            try:
                                if entry.is_dir(follow_symlinks=False):
                                    if not entry.name.startswith('.'):
                                        dir_queue.put(entry.path)
                                        with lock:
                                            queued_dirs[0] += 1
                                else:
                                    if entry.name.startswith('~$'):
                                        continue
                                    ext = os.path.splitext(entry.name)[1].lower()
                                    if ext in self.config.SUPPORTED_EXTENSIONS:
                                        results.put(("file", entry))
                            except OSError:
                                pass
                    results.put(("dir", dir_path))
                except (PermissionError, OSError) as e:
                    logger.warning(f"Cannot scan {dir_path}: {e}")
                finally:
                    dir_queue.task_done()
                    with lock:
                        active_workers[0] -= 1
        
        # Start worker threads
        threads = [threading.Thread(target=worker, daemon=True) for _ in range(num_workers)]
        for t in threads:
            t.start()
        
        # Yield results as they come in
        empty_cycles = 0
        while True:
            try:
                result = results.get(timeout=0.1)
                empty_cycles = 0
                yield result
            except Empty:
                empty_cycles += 1
                # Check if done: queue empty, no active workers, and several empty result cycles
                with lock:
                    if dir_queue.empty() and active_workers[0] == 0 and empty_cycles >= 3:
                        break
        
        done.set()
        for t in threads:
            t.join(timeout=0.5)
    
    def scan_documents(self, path: Optional[str] = None, unc_username: str = None, unc_password: str = None) -> Dict[str, Any]:
        """
        Scan directory for supported documents.
        Returns a dict with documents list and any scan errors.
        
        Args:
            path: Optional path override
            unc_username: Optional UNC username for network share authentication
            unc_password: Optional UNC password for network share authentication
        """
        # Resolve paths to scan (supports semicolon-delimited multi-path strings)
        if path:
            paths_to_scan = [p.strip() for p in path.split(';') if p.strip()]
        else:
            paths_to_scan = self.config.FILE_SHARE_PATHS or [self.config.FILE_SHARE_PATH]
        
        documents = []
        scan_errors = []
        unc_connection = None
        
        for raw_path in paths_to_scan:
            scan_path = self._normalize_path(raw_path)
            logger.info(f"Scanning for documents in: {scan_path} (raw input: {raw_path})")
            
            # Try to connect to UNC share if it's a network path
            if scan_path.startswith("\\\\"):
                unc_connection = self._connect_unc_share(scan_path, unc_username, unc_password)
                if not unc_connection["connected"] and unc_connection["error"] and "No credentials" not in unc_connection["error"]:
                    scan_errors.append(f"UNC connection failed: {unc_connection['error']}")
            
            if not os.path.exists(scan_path):
                error_msg = f"Path does not exist or is not accessible: {scan_path}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
                continue
            
            if not os.path.isdir(scan_path):
                error_msg = f"Path is not a directory: {scan_path}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
                continue
            
            try:
                for entry in self._scandir_recursive(scan_path):
                    if entry.name.startswith('~$'):
                        continue
                    ext = os.path.splitext(entry.name)[1].lower()
                    if ext in self.config.SUPPORTED_EXTENSIONS:
                        try:
                            stat = entry.stat()
                            documents.append({
                                "path": entry.path,
                                "name": entry.name,
                                "extension": ext,
                                "type": self.config.SUPPORTED_EXTENSIONS[ext],
                                "size": stat.st_size,
                                "modified": datetime.fromtimestamp(stat.st_mtime).isoformat()
                            })
                        except OSError as e:
                            error_msg = f"Could not access file {entry.path}: {e}"
                            logger.warning(error_msg)
                            scan_errors.append(error_msg)
            except Exception as e:
                error_msg = f"Error scanning documents in {scan_path}: {e}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
        
        logger.info(f"Found {len(documents)} documents across {len(paths_to_scan)} paths, {len(scan_errors)} errors")
        return {"documents": documents, "errors": scan_errors, "unc_connection": unc_connection}
    
    def scan_documents_streaming(self, path: Optional[str] = None, unc_username: str = None, unc_password: str = None):
        """
        Generator that streams scan progress as directories are walked.
        
        Yields:
            - type: "scan_start" - initial event with path info
            - type: "scan_dir" - each directory being scanned
            - type: "scan_progress" - periodic file count updates
            - type: "scan_complete" - final summary with all documents
        """
        # Resolve paths to scan (supports semicolon-delimited multi-path strings)
        if path:
            # Split semicolon-delimited string into list, trim whitespace, ignore empty
            paths_to_scan = [p.strip() for p in path.split(';') if p.strip()]
        else:
            paths_to_scan = self.config.FILE_SHARE_PATHS or [self.config.FILE_SHARE_PATH]
        
        documents = []
        scan_errors = []
        unc_connection = None
        dirs_scanned = 0
        last_progress_count = 0
        
        logger.info(f"[Streaming Scan] Starting scan of {len(paths_to_scan)} path(s)")
        
        for scan_idx, raw_path in enumerate(paths_to_scan):
            scan_path = self._normalize_path(raw_path)
            
            # Yield start event per path
            yield {"type": "scan_start", "path": scan_path, "path_index": scan_idx + 1, "total_paths": len(paths_to_scan)}
            
            # Try to connect to UNC share if it's a network path
            if scan_path.startswith("\\\\"):
                unc_connection = self._connect_unc_share(scan_path, unc_username, unc_password)
                if not unc_connection["connected"] and unc_connection["error"] and "No credentials" not in unc_connection["error"]:
                    scan_errors.append(f"UNC connection failed: {unc_connection['error']}")
            
            # Check path accessibility
            if not os.path.exists(scan_path):
                error_msg = f"Path does not exist or is not accessible: {scan_path}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
                continue
            
            if not os.path.isdir(scan_path):
                error_msg = f"Path is not a directory: {scan_path}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
                continue
            
            try:
                for event_type, data in self._scandir_parallel(scan_path, num_workers=16):
                    if event_type == "dir":
                        dirs_scanned += 1
                        yield {
                            "type": "scan_dir",
                            "directory": os.path.basename(data) or data,
                            "dirs_scanned": dirs_scanned,
                            "files_found": len(documents)
                        }
                    elif event_type == "file":
                        entry = data
                        if entry.name.startswith('~$'):
                            continue
                        ext = os.path.splitext(entry.name)[1].lower()
                        try:
                            stat = entry.stat()
                            documents.append({
                                "path": entry.path,
                                "name": entry.name,
                                "extension": ext,
                                "type": self.config.SUPPORTED_EXTENSIONS[ext],
                                "size": stat.st_size,
                                "mtime": stat.st_mtime,
                            })
                        except OSError:
                            pass
                        
                        if len(documents) - last_progress_count >= 100:
                            last_progress_count = len(documents)
                            yield {
                                "type": "scan_progress",
                                "files_found": len(documents),
                                "current_file": entry.name,
                                "dirs_scanned": dirs_scanned
                            }
            except Exception as e:
                error_msg = f"Error scanning documents in {scan_path}: {e}"
                logger.error(error_msg)
                scan_errors.append(error_msg)
        
        logger.info(f"[Streaming Scan] Complete: {len(documents)} documents across {len(paths_to_scan)} paths, {dirs_scanned} dirs, {len(scan_errors)} errors")
        
        # Yield final scan complete with all documents
        yield {
            "type": "scan_complete",
            "total": len(documents),
            "documents": documents,
            "scan_errors": scan_errors,
            "dirs_scanned": dirs_scanned,
            "unc_connection": unc_connection
        }
    
    def extract_text(self, file_path: str) -> tuple:
        """Extract text from a document. Returns (text, failure_reason) tuple.
        failure_reason is None on success, or a diagnostic string on failure."""
        ext = os.path.splitext(file_path)[1].lower()
        
        try:
            if ext == '.pdf':
                return self._extract_pdf(file_path)
            elif ext in ['.docx', '.doc']:
                text = self._extract_word(file_path)
                return (text, None) if text else ("", "Word: no text extracted")
            elif ext in ['.xlsx', '.xls']:
                text = self._extract_excel(file_path)
                return (text, None) if text else ("", "Excel: no text extracted")
            elif ext == '.pptx':
                text = self._extract_pptx(file_path)
                return (text, None) if text else ("", "PowerPoint: no text extracted")
            elif ext == '.ppt':
                text, ppt_reason = self._extract_ppt_legacy(file_path)
                return (text, None) if text else ("", ppt_reason or "Legacy PPT: unknown failure")
            elif ext in ['.txt', '.md', '.csv']:
                text = self._extract_text(file_path)
                return (text, None) if text else ("", "Text file: empty or unreadable")
            else:
                logger.warning(f"Unsupported file type: {ext}")
                return ("", f"unsupported file type: {ext}")
        except Exception as e:
            logger.error(f"Error extracting text from {file_path}: {e}")
            return ("", f"exception: {e}")
    
    def _get_local_path(self, file_path: str) -> tuple:
        """
        If file_path is a UNC path, copy to temp and return (temp_path, True).
        Otherwise return (file_path, False).
        The boolean indicates if cleanup is needed.
        """
        import tempfile
        import shutil
        
        # Check if UNC path (starts with \\)
        if file_path.startswith('\\\\'):
            try:
                # Create temp file with same extension
                ext = os.path.splitext(file_path)[1]
                temp_fd, temp_path = tempfile.mkstemp(suffix=ext)
                os.close(temp_fd)
                
                # Copy network file to local temp
                shutil.copy2(file_path, temp_path)
                logger.info(f"Copied UNC file to temp: {file_path} -> {temp_path}")
                return temp_path, True
            except Exception as e:
                logger.error(f"Failed to copy UNC file {file_path}: {e}")
                raise
        
        return file_path, False
    
    def _fast_copy_batch(self, file_pairs: list, dest_dir: str) -> dict:
        """
        Use FastCopy.exe to bulk-copy files from UNC to local SSD.
        Returns {original_unc_path: local_path} or None if FastCopy unavailable.
        """
        import subprocess
        
        fastcopy_exe = self.config.FASTCOPY_PATH
        
        if not os.path.exists(fastcopy_exe):
            logger.info("[PREFETCH] FastCopy not found at %s, falling back to shutil", fastcopy_exe)
            return None
        
        # Build command with positional source args (FastCopy doesn't support /filelist=)
        cmd = [
            fastcopy_exe,
            '/cmd=noexist_only',
            '/speed=full',
            '/log=FALSE',
            '/auto_close',
        ]
        for src_path, _ in file_pairs:
            cmd.append(src_path)
        cmd.append(f'/to={dest_dir}\\')
        
        try:
            result = subprocess.run(cmd, capture_output=True, timeout=300,
                                       creationflags=subprocess.CREATE_NO_WINDOW)
            stdout_msg = result.stdout.decode(errors='replace').strip()
            stderr_msg = result.stderr.decode(errors='replace').strip()
            if stdout_msg:
                logger.info(f"[PREFETCH] FastCopy stdout: {stdout_msg[:500]}")
            if result.returncode != 0:
                logger.warning(f"[PREFETCH] FastCopy returned {result.returncode}: {stderr_msg}")
        except subprocess.TimeoutExpired:
            logger.warning("[PREFETCH] FastCopy timed out after 300s")
        except Exception as e:
            logger.warning(f"[PREFETCH] FastCopy failed: {e}")
            return None
        
        # Build path map by walking dest_dir recursively
        # FastCopy preserves full source directory tree, so files won't be flat in dest_dir
        landed_files = {}
        for root, _, files in os.walk(dest_dir):
            for f in files:
                landed_files.setdefault(f, []).append(os.path.join(root, f))
        
        path_map = {}
        for src_path, fname in file_pairs:
            candidates = landed_files.get(fname, [])
            if len(candidates) == 1:
                path_map[src_path] = candidates[0]
            elif len(candidates) > 1:
                # Match by parent folder name from source path
                src_parent = os.path.basename(os.path.dirname(src_path))
                for c in candidates:
                    if src_parent in c:
                        path_map[src_path] = c
                        break
                else:
                    path_map[src_path] = candidates[0]
        
        logger.info(f"[PREFETCH] FastCopy copied {len(path_map)}/{len(file_pairs)} files")
        return path_map

    def _prefetch_unc_batch(self, documents: List[Dict]) -> Dict[str, str]:
        """
        Pre-fetch a batch of UNC files to local temp directory.
        Tries FastCopy bulk transfer first, falls back to threaded shutil.copy2.
        Returns mapping of original_path -> temp_path.
        """
        import tempfile
        import shutil
        
        if not self.config.SMB_PREFETCH_ENABLED:
            return {}
        
        unc_docs = [d for d in documents if d["path"].startswith("\\\\")]
        if not unc_docs:
            return {}
        
        temp_dir = tempfile.mkdtemp(prefix="proai_prefetch_")
        path_map = {}
        
        # Prepare file pairs: (source_unc_path, basename_for_dest)
        file_pairs = []
        for doc in unc_docs:
            src = doc["path"]
            fname = os.path.basename(src)
            file_pairs.append((src, fname))
        
        t0 = time.time()
        
        # --- Stage 1: Try FastCopy bulk transfer ---
        fc_result = self._fast_copy_batch(file_pairs, temp_dir)
        if fc_result:
            path_map.update(fc_result)
        
        # --- Stage 2: Fallback for any files FastCopy missed (or all if unavailable) ---
        missed = [(src, fname) for src, fname in file_pairs if src not in path_map]
        if missed:
            logger.info(f"[PREFETCH] Copying {len(missed)} remaining files with shutil ({len(path_map)} already done via FastCopy)")
            
            def copy_one(pair):
                src, fname = pair
                try:
                    # Use hash for unique filename to avoid collisions in shutil fallback
                    ext = os.path.splitext(src)[1]
                    hashed_fname = _fast_hexdigest(src.encode()) + ext
                    dst = os.path.join(temp_dir, hashed_fname)
                    shutil.copy2(src, dst)
                    return src, dst
                except Exception as e:
                    logger.warning(f"[PREFETCH] Failed to copy {src}: {e}")
                    return src, None
            
            workers = min(self.config.SMB_PREFETCH_WORKERS, len(missed))
            with ThreadPoolExecutor(max_workers=workers) as pool:
                for src, dst in pool.map(copy_one, missed):
                    if dst:
                        path_map[src] = dst
        
        elapsed = round(time.time() - t0, 2)
        failures = len(unc_docs) - len(path_map)
        
        # Determine which method was used
        prefetch_method = "fastcopy" if fc_result else "shutil"
        logger.info(f"[PREFETCH] Pre-fetched {len(path_map)}/{len(unc_docs)} files in {elapsed}s ({failures} failures, falling back to direct UNC)")
        
        # Store temp_dir reference for cleanup
        path_map["__temp_dir__"] = temp_dir
        path_map["__prefetch_method__"] = prefetch_method
        path_map["__prefetch_elapsed__"] = elapsed
        path_map["__prefetch_files__"] = len(path_map)
        path_map["__prefetch_total__"] = len(unc_docs)
        return path_map
    
    def _extract_text_with_vision(self, local_path: str, original_path: str) -> str:
        """
        Extract text from PDF pages using LLaVA vision model via Ollama.
        Renders each page as an image and sends to the vision model for text extraction.
        Pages are processed in parallel using ThreadPoolExecutor.
        
        Args:
            local_path: Local path to PDF file (may be temp copy)
            original_path: Original path for logging
            
        Returns:
            Extracted text from all pages, or empty string if vision fails
        """
        try:
            import fitz  # PyMuPDF
            import base64
            import httpx
            
            vision_model = self.config.VISION_MODEL
            ollama_url = f"{self.config.OLLAMA_BASE_URL}/api/generate"
            timeout = self.config.VISION_TIMEOUT
            
            doc = fitz.open(local_path)
            total_pages = len(doc)
            
            logger.info(f"[VISION] Processing {total_pages} pages with {vision_model} (parallel={self.config.PDF_OCR_PAGE_WORKERS}): {original_path}")
            
            # Phase 1+2: Render and process pages in chunks to cap memory
            zoom = 200 / 72
            matrix = fitz.Matrix(zoom, zoom)
            CHUNK_SIZE = 20
            
            def vision_page(args):
                page_idx, img_bytes = args
                t0 = time.time()
                try:
                    img_b64 = base64.b64encode(img_bytes).decode("utf-8")
                    payload = {
                        "model": vision_model,
                        "prompt": self.config.VISION_PROMPT,
                        "images": [img_b64],
                        "stream": False,
                        "options": {
                            "temperature": 0.1,
                            "num_predict": 4096,
                        }
                    }
                    with httpx.Client(timeout=timeout) as client:
                        resp = client.post(ollama_url, json=payload)
                        resp.raise_for_status()
                        result = resp.json()
                    
                    page_text = result.get("response", "").strip()
                    elapsed = round(time.time() - t0, 2)
                    if page_text:
                        logger.debug(f"[VISION] Page {page_idx+1}/{total_pages}: {len(page_text)} chars in {elapsed}s")
                    else:
                        logger.warning(f"[VISION] Page {page_idx+1}/{total_pages}: empty response in {elapsed}s")
                    return page_idx, page_text
                except httpx.TimeoutException:
                    logger.warning(f"[VISION] Timeout on page {page_idx+1}/{total_pages} of {original_path}")
                    return page_idx, ""
                except Exception as e:
                    logger.warning(f"[VISION] Failed page {page_idx+1}/{total_pages} of {original_path}: {e}")
                    return page_idx, ""
            
            workers = min(self.config.PDF_OCR_PAGE_WORKERS, total_pages)
            results = [None] * total_pages
            
            for chunk_start in range(0, total_pages, CHUNK_SIZE):
                chunk_end = min(chunk_start + CHUNK_SIZE, total_pages)
                logger.debug(f"[VISION] Rendering pages {chunk_start+1}-{chunk_end}/{total_pages}")
                
                # Render this chunk's pages to PNG bytes
                page_images = []
                for i in range(chunk_start, chunk_end):
                    page = doc[i]
                    pix = page.get_pixmap(matrix=matrix)
                    page_images.append((i, pix.tobytes("png")))
                
                # Process chunk in parallel
                if workers <= 1:
                    for page_idx, img_bytes in page_images:
                        _, text = vision_page((page_idx, img_bytes))
                        results[page_idx] = text
                else:
                    with ThreadPoolExecutor(max_workers=workers) as pool:
                        for page_idx, text in pool.map(vision_page, page_images):
                            results[page_idx] = text
                
                # Discard chunk images to free memory
                del page_images
            
            doc.close()
            
            text_parts = []
            for i, text in enumerate(results):
                if text:
                    text_parts.append(f"[Page {i+1}]\n{text}")
            
            result_text = "\n\n".join(text_parts)
            logger.info(f"[VISION] Extracted {len(result_text)} chars from {total_pages} pages: {original_path}")
            return result_text
            
        except ImportError as e:
            logger.error(f"[VISION] Missing dependency: {e}")
            return ""
        except Exception as e:
            logger.error(f"[VISION] Failed for {original_path}: {e}")
            return ""
    
    def _is_vision_available(self) -> bool:
        """Check if the vision model is available in Ollama."""
        try:
            import httpx
            with httpx.Client(timeout=5) as client:
                resp = client.get(f"{self.config.OLLAMA_BASE_URL}/api/tags")
                if resp.status_code == 200:
                    models = [m["name"] for m in resp.json().get("models", [])]
                    # Check for exact match or base name match
                    target = self.config.VISION_MODEL
                    return any(target in m or m.startswith(target.split(":")[0]) for m in models)
        except Exception:
            pass
        return False

    def _extract_pdf(self, file_path: str) -> tuple:
        """
        Extract text from PDF using a multi-stage approach:
        1. If FORCE_OCR_FOR_PDF is enabled, go straight to OCR
        2. Try PyMuPDF for native text extraction
        3. If no/minimal text found, try Tesseract OCR
        4. Fall back to LLaVA vision model (if available)
        
        Handles UNC network paths by copying to local temp first.
        Returns (text, failure_reason) tuple.
        """
        local_path = None
        needs_cleanup = False
        failures = []
        
        try:
            # Handle UNC paths by copying locally
            local_path, needs_cleanup = self._get_local_path(file_path)
            
            # If force OCR is enabled, skip native extraction
            if self.config.FORCE_OCR_FOR_PDF:
                logger.info(f"Force OCR enabled, using OCR for PDF: {file_path}")
                text = self._extract_pdf_with_ocr_internal(local_path, file_path)
                if text and text.strip():
                    return (text, None)
                return ("", "force_ocr: Tesseract returned no text")
            
            text_parts = []
            
            # Stage 1: Try native text extraction with PyMuPDF
            try:
                import fitz  # PyMuPDF
                
                doc = fitz.open(local_path)
                for i, page in enumerate(doc):
                    page_text = page.get_text("text")
                    if page_text and page_text.strip():
                        text_parts.append(f"[Page {i+1}]\n{page_text}")
                doc.close()
                
                total_text = "\n\n".join(text_parts)
                if len(total_text.strip()) > self.config.OCR_MIN_TEXT_THRESHOLD:
                    logger.info(f"PDF extracted with PyMuPDF ({len(total_text)} chars): {file_path}")
                    return (total_text, None)
                else:
                    failures.append(f"PyMuPDF: only {len(total_text.strip())} chars (threshold {self.config.OCR_MIN_TEXT_THRESHOLD})")
                    logger.info(f"PyMuPDF yielded minimal text ({len(total_text.strip())} chars), trying vision/OCR: {file_path}")
            except ImportError:
                failures.append("PyMuPDF: not installed")
                logger.error("PyMuPDF not installed. Run: pip install PyMuPDF")
            except Exception as e:
                failures.append(f"PyMuPDF: {e}")
                logger.warning(f"PyMuPDF extraction failed for {file_path}: {e}")
            
            # Stage 2: Try Tesseract OCR (fast, handles 95%+ of scanned PDFs)
            logger.info(f"Using Tesseract OCR for PDF (scanned or image-based): {file_path}")
            ocr_text = ""
            try:
                ocr_text = self._extract_pdf_with_ocr_internal(local_path, file_path)
                if len(ocr_text.strip()) > self.config.OCR_MIN_TEXT_THRESHOLD:
                    logger.info(f"PDF extracted with Tesseract OCR ({len(ocr_text)} chars): {file_path}")
                    return (ocr_text, None)
                else:
                    failures.append(f"Tesseract: only {len(ocr_text.strip())} chars")
                    logger.info(f"Tesseract OCR yielded minimal text ({len(ocr_text.strip())} chars): {file_path}")
            except Exception as e:
                failures.append(f"Tesseract: {e}")
                logger.warning(f"Tesseract OCR failed for {file_path}: {e}")
            
            # Stage 3: LLaVA vision fallback (only for problem docs where PyMuPDF AND Tesseract failed)
            if self.config.USE_VISION_FOR_OCR:
                try:
                    if self._is_vision_available():
                        logger.warning(f"[VISION FALLBACK] Document required vision model: {file_path}")
                        vision_text = self._extract_text_with_vision(local_path, file_path)
                        if len(vision_text.strip()) > self.config.OCR_MIN_TEXT_THRESHOLD:
                            logger.info(f"[VISION FALLBACK] PDF extracted with vision model ({len(vision_text)} chars): {file_path}")
                            return (vision_text, None)
                        else:
                            failures.append(f"Vision: only {len(vision_text.strip())} chars")
                            logger.warning(f"[VISION FALLBACK] Vision also yielded minimal text ({len(vision_text.strip())} chars): {file_path}")
                    else:
                        failures.append(f"Vision: model '{self.config.VISION_MODEL}' not available")
                        logger.info(f"Vision model '{self.config.VISION_MODEL}' not available, skipping vision fallback: {file_path}")
                except Exception as e:
                    failures.append(f"Vision: {e}")
                    logger.warning(f"[VISION FALLBACK] Vision extraction failed for {file_path}: {e}")
            else:
                failures.append("Vision: disabled")
            
            # Return whatever we got (OCR text even if minimal, or empty string)
            failure_reason = "; ".join(failures) if failures else "unknown"
            return (ocr_text, failure_reason)
        
        finally:
            # Clean up temp file if we created one
            if needs_cleanup and local_path and os.path.exists(local_path):
                try:
                    os.remove(local_path)
                    logger.debug(f"Cleaned up temp file: {local_path}")
                except Exception as e:
                    logger.warning(f"Failed to clean up temp file {local_path}: {e}")
    
    def _extract_pdf_with_ocr(self, file_path: str) -> str:
        """
        Extract text from PDF using Tesseract OCR.
        Handles UNC paths by copying to local temp first.
        
        Args:
            file_path: Path to PDF file
        
        Returns:
            Extracted text from all pages
        """
        local_path = None
        needs_cleanup = False
        
        try:
            # Handle UNC paths by copying locally
            local_path, needs_cleanup = self._get_local_path(file_path)
            return self._extract_pdf_with_ocr_internal(local_path, file_path)
        finally:
            # Clean up temp file if we created one
            if needs_cleanup and local_path and os.path.exists(local_path):
                try:
                    os.remove(local_path)
                    logger.debug(f"Cleaned up temp file: {local_path}")
                except Exception as e:
                    logger.warning(f"Failed to clean up temp file {local_path}: {e}")
    
    def _extract_pdf_with_ocr_internal(self, local_path: str, original_path: str) -> str:
        """
        Internal OCR extraction using a local file path.
        Uses PyMuPDF for page-to-image conversion (no Poppler needed).
        Pages are OCR'd in parallel using ThreadPoolExecutor for ~4x speedup.
        
        Args:
            local_path: Local path to PDF file (may be temp copy)
            original_path: Original path for logging purposes
        
        Returns:
            Extracted text from all pages
        """
        try:
            import fitz  # PyMuPDF
            import pytesseract
            from PIL import Image
            import io
            
            # Configure Tesseract path if specified
            if self.config.TESSERACT_CMD:
                pytesseract.pytesseract.tesseract_cmd = self.config.TESSERACT_CMD
            else:
                try:
                    pytesseract.get_tesseract_version()
                except pytesseract.TesseractNotFoundError:
                    logger.error(
                        "Tesseract not found. Install from: "
                        "https://github.com/UB-Mannheim/tesseract/wiki "
                        "or set TESSERACT_CMD environment variable"
                    )
                    return ""
            
            dpi = self.config.OCR_DPI
            lang = self.config.OCR_LANGUAGE
            zoom = dpi / 72
            matrix = fitz.Matrix(zoom, zoom)
            
            doc = fitz.open(local_path)
            total_pages = len(doc)
            
            logger.info(f"OCR processing {total_pages} pages at {dpi} DPI (parallel={self.config.PDF_OCR_PAGE_WORKERS}): {original_path}")
            
            # Phase 1+2: Render and OCR pages in chunks to cap memory (~50-100MB vs 500MB-2GB)
            CHUNK_SIZE = 20
            
            def ocr_page(args):
                page_idx, img_bytes = args
                t0 = time.time()
                try:
                    img = Image.open(io.BytesIO(img_bytes))
                    page_text = pytesseract.image_to_string(img, lang=lang, config='--psm 6')
                    elapsed = round(time.time() - t0, 2)
                    logger.debug(f"OCR page {page_idx+1}/{total_pages} done in {elapsed}s")
                    return page_idx, page_text.strip() if page_text else ""
                except Exception as e:
                    logger.warning(f"OCR failed for page {page_idx+1} of {original_path}: {e}")
                    return page_idx, ""
            
            workers = min(self.config.PDF_OCR_PAGE_WORKERS, total_pages)
            results = [None] * total_pages
            
            for chunk_start in range(0, total_pages, CHUNK_SIZE):
                chunk_end = min(chunk_start + CHUNK_SIZE, total_pages)
                logger.debug(f"OCR rendering pages {chunk_start+1}-{chunk_end}/{total_pages}")
                
                # Render this chunk's pages to PNG bytes
                page_images = []
                for i in range(chunk_start, chunk_end):
                    page = doc[i]
                    pix = page.get_pixmap(matrix=matrix)
                    page_images.append((i, pix.tobytes("png")))
                
                # OCR chunk in parallel (Tesseract is a subprocess, releases GIL)
                if workers <= 1 or total_pages <= 1:
                    for page_idx, img_bytes in page_images:
                        _, text = ocr_page((page_idx, img_bytes))
                        results[page_idx] = text
                else:
                    with ThreadPoolExecutor(max_workers=workers) as pool:
                        for page_idx, text in pool.map(ocr_page, page_images):
                            results[page_idx] = text
                
                # Discard chunk images to free memory
                del page_images
            
            doc.close()
            
            text_parts = []
            for i, text in enumerate(results):
                if text:
                    text_parts.append(f"[Page {i+1}]\n{text}")
            
            result = "\n\n".join(text_parts)
            logger.info(f"OCR extracted {len(result)} chars from {total_pages} pages: {original_path}")
            return result
            
        except ImportError as e:
            missing = str(e)
            if "fitz" in missing or "PyMuPDF" in missing:
                logger.error("PyMuPDF not installed. Run: pip install PyMuPDF")
            elif "tesseract" in missing or "pytesseract" in missing:
                logger.error("pytesseract not installed. Run: pip install pytesseract")
                logger.error("Also ensure Tesseract OCR is installed on the system")
            else:
                logger.error(f"OCR dependency missing: {e}")
            return ""
        except Exception as e:
            logger.error(f"OCR extraction failed for {original_path}: {e}")
            return ""
    
    def _extract_pdf_ocr_only(self, file_path: str) -> str:
        """
        Force OCR extraction on PDF (skip native text extraction).
        Useful for ensuring consistent output or when native extraction gives poor results.
        Can be called directly for specific files that need OCR.
        """
        return self._extract_pdf_with_ocr(file_path)
    
    def _extract_word(self, file_path: str) -> str:
        """Extract text from Word document (.docx and .doc)."""
        ext = os.path.splitext(file_path)[1].lower()
        
        if ext == '.doc':
            # Try docx2txt first for .doc files (better quality)
            try:
                import docx2txt
                text = docx2txt.process(file_path)
                if text and len(text.strip()) > 50:
                    logger.info(f"Successfully extracted .doc file using docx2txt: {file_path}")
                    return text.strip()
            except Exception as e:
                logger.warning(f"docx2txt failed for {file_path}: {e}")
            
            # Fallback: try basic binary extraction
            try:
                with open(file_path, 'rb') as f:
                    content = f.read()
                text = content.decode('utf-8', errors='ignore')
                import re
                text = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]', ' ', text)
                text = re.sub(r'\s+', ' ', text)
                if len(text.strip()) > 100:
                    logger.info(f"Extracted .doc file using fallback binary method: {file_path}")
                    return text.strip()
                logger.warning(f"Could not extract meaningful content from .doc file: {file_path}")
                return ""
            except Exception as e:
                logger.error(f"Failed to extract from .doc file: {e}")
                return ""
        
        # .docx handling
        try:
            from docx import Document
            doc = Document(file_path)
            
            # Extract paragraphs
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            
            # Extract table content (forms, grids, structured data)
            for table in doc.tables:
                for row in table.rows:
                    row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_text:
                        parts.append(" | ".join(row_text))
            
            # Extract headers and footers
            for section in doc.sections:
                if section.header and section.header.paragraphs:
                    for p in section.header.paragraphs:
                        if p.text.strip():
                            parts.append(p.text.strip())
                if section.footer and section.footer.paragraphs:
                    for p in section.footer.paragraphs:
                        if p.text.strip():
                            parts.append(p.text.strip())
            
            return "\n\n".join(parts)
        except ImportError:
            logger.error("python-docx not installed. Run: pip install python-docx")
            return ""
        except Exception as e:
            logger.warning(f"Failed to extract .docx {file_path}: {e}")
            return ""
    
    def _extract_excel(self, file_path: str) -> str:
        """Extract text from Excel file (.xlsx and .xls) with limits to prevent chunk explosions."""
        ext = os.path.splitext(file_path)[1].lower()
        
        if ext == '.xls':
            return self._extract_xls_legacy(file_path)
        
        # Get limits from config
        max_rows = self.config.EXCEL_MAX_ROWS
        max_cols = self.config.EXCEL_MAX_COLS
        max_chars = self.config.EXCEL_MAX_CHARS
        
        local_path = file_path
        needs_cleanup = False
        
        try:
            # Copy UNC files locally for faster random I/O
            if file_path.startswith('\\\\') and self.config.COPY_UNC_TO_LOCAL:
                try:
                    file_size_mb = os.path.getsize(file_path) / (1024 * 1024)
                    if file_size_mb <= self.config.COPY_UNC_MAX_MB:
                        local_path, needs_cleanup = self._get_local_path(file_path)
                except Exception as e:
                    logger.warning(f"Could not copy Excel file locally: {e}")
            
            import openpyxl
            # Use read_only=True for much faster loading and lower memory
            wb = openpyxl.load_workbook(local_path, data_only=True, read_only=True)
            text_parts = []
            total_chars = 0
            truncated = False
            
            for sheet_name in wb.sheetnames:
                if truncated:
                    break
                    
                sheet = wb[sheet_name]
                text_parts.append(f"[Sheet: {sheet_name}]")
                row_count = 0
                
                for row in sheet.iter_rows(values_only=True, max_col=max_cols):
                    # Skip truly empty rows (all None or empty string)
                    if not any(cell not in (None, "", " ") for cell in row):
                        continue
                    
                    # Trim trailing empty cells
                    row_values = list(row)
                    while row_values and row_values[-1] in (None, "", " "):
                        row_values.pop()
                    
                    if not row_values:
                        continue
                    
                    row_text = " | ".join(str(cell) if cell not in (None, "") else "" for cell in row_values)
                    row_text = row_text.strip()
                    
                    if row_text and row_text != "|":
                        text_parts.append(row_text)
                        total_chars += len(row_text) + 1  # +1 for newline
                        row_count += 1
                    
                    # Check limits
                    if row_count >= max_rows:
                        text_parts.append(f"[TRUNCATED: exceeded {max_rows} rows limit]")
                        truncated = True
                        break
                    
                    if total_chars >= max_chars:
                        text_parts.append(f"[TRUNCATED: exceeded {max_chars} chars limit]")
                        truncated = True
                        break
            
            wb.close()
            result = "\n".join(text_parts)
            if truncated:
                logger.info(f"Excel truncated at {total_chars} chars: {file_path}")
            return result
            
        except ImportError:
            logger.error("openpyxl not installed. Run: pip install openpyxl")
            return ""
        except Exception as e:
            logger.error(f"Error extracting from Excel file {file_path}: {e}")
            return ""
        finally:
            if needs_cleanup and local_path != file_path and os.path.exists(local_path):
                try:
                    os.remove(local_path)
                except Exception:
                    pass
    
    def _extract_xls_legacy(self, file_path: str) -> str:
        """Extract text from legacy .xls Excel files with limits."""
        max_rows = self.config.EXCEL_MAX_ROWS
        max_cols = self.config.EXCEL_MAX_COLS
        max_chars = self.config.EXCEL_MAX_CHARS
        
        try:
            import xlrd
            wb = xlrd.open_workbook(file_path)
            text_parts = []
            total_chars = 0
            truncated = False
            
            for sheet in wb.sheets():
                if truncated:
                    break
                    
                text_parts.append(f"[Sheet: {sheet.name}]")
                cols_to_read = min(sheet.ncols, max_cols)
                rows_to_read = min(sheet.nrows, max_rows)
                
                for row_idx in range(rows_to_read):
                    row = [str(sheet.cell_value(row_idx, col)) for col in range(cols_to_read)]
                    
                    # Skip empty rows
                    if not any(cell.strip() for cell in row):
                        continue
                    
                    # Trim trailing empty cells
                    while row and not row[-1].strip():
                        row.pop()
                    
                    if not row:
                        continue
                    
                    row_text = " | ".join(row).strip()
                    if row_text and row_text != "|":
                        text_parts.append(row_text)
                        total_chars += len(row_text) + 1
                    
                    if total_chars >= max_chars:
                        text_parts.append(f"[TRUNCATED: exceeded {max_chars} chars limit]")
                        truncated = True
                        break
                
                if sheet.nrows > max_rows:
                    text_parts.append(f"[TRUNCATED: exceeded {max_rows} rows limit]")
                    truncated = True
            
            result = "\n".join(text_parts)
            if truncated:
                logger.info(f"XLS truncated at {total_chars} chars: {file_path}")
            return result
            
        except ImportError:
            logger.error("xlrd not installed. Run: pip install xlrd")
            return ""
        except Exception as e:
            logger.error(f"Error extracting from .xls file {file_path}: {e}")
            return ""
    
    def _extract_ppt_legacy(self, file_path: str) -> tuple:
        """Extract text from legacy .ppt files by converting to .pptx via PowerPoint COM automation.
        
        Returns (text, reason) tuple. reason is None on success, diagnostic string on failure.
        Uses a process-level lock to serialize COM access across threads.
        Falls back to olefile binary parsing if PowerPoint is unavailable or conversion fails.
        """
        import tempfile
        import shutil
        
        com_reason = None
        
        # --- Attempt 1: Convert to .pptx via PowerPoint COM automation ---
        try:
            import pythoncom
            import win32com.client
        except ImportError:
            com_reason = "pywin32_missing: pywin32 not installed in this Python environment"
            logger.info(f"[PPT-COM] {com_reason}")
            # Skip straight to olefile fallback
            return self._extract_ppt_olefile_fallback(file_path, com_reason)
        
        tmp_dir = None
        # Serialize all PowerPoint COM operations across threads
        with _ppt_com_lock:
            try:
                pythoncom.CoInitialize()
                ppt_app = None
                presentation = None
                try:
                    # Always work from a local temp copy to avoid UNC/SMB quirks
                    tmp_dir = tempfile.mkdtemp(prefix="ppt_convert_")
                    src_copy = os.path.join(tmp_dir, os.path.basename(file_path))
                    shutil.copy2(file_path, src_copy)
                    
                    base_name = os.path.splitext(os.path.basename(file_path))[0]
                    pptx_path = os.path.join(tmp_dir, base_name + ".pptx")
                    
                    ppt_app = win32com.client.DispatchEx("PowerPoint.Application")
                    ppt_app.DisplayAlerts = False
                    
                    # Open the local .ppt copy (ReadOnly, no window)
                    abs_src = os.path.abspath(src_copy)
                    presentation = ppt_app.Presentations.Open(
                        abs_src,
                        ReadOnly=True,
                        Untitled=False,
                        WithWindow=False
                    )
                    
                    # Save as .pptx (file format 24 = ppSaveAsOpenXMLPresentation)
                    abs_pptx = os.path.abspath(pptx_path)
                    presentation.SaveAs(abs_pptx, 24)
                    presentation.Close()
                    presentation = None
                    
                    if os.path.exists(pptx_path):
                        text = self._extract_pptx(pptx_path)
                        if text:
                            logger.info(f"[PPT-COM] Successfully converted and extracted: {file_path}")
                            return (text, None)
                        else:
                            com_reason = "converted_but_empty: PowerPoint converted file but no text found (image-only slides likely)"
                            logger.warning(f"[PPT-COM] {com_reason}: {file_path}")
                    else:
                        com_reason = "com_saveas_failed: PowerPoint SaveAs produced no output file"
                        logger.warning(f"[PPT-COM] {com_reason}: {file_path}")
                finally:
                    try:
                        if presentation:
                            presentation.Close()
                    except Exception:
                        pass
                    try:
                        if ppt_app:
                            ppt_app.Quit()
                    except Exception:
                        pass
                    try:
                        pythoncom.CoUninitialize()
                    except Exception:
                        pass
                    if tmp_dir:
                        shutil.rmtree(tmp_dir, ignore_errors=True)
            except Exception as e:
                err_msg = str(e)[:200]
                if "PowerPoint" in err_msg or "ProgID" in err_msg or "Class not registered" in err_msg:
                    com_reason = f"powerpoint_not_available: {err_msg}"
                elif "Open" in err_msg:
                    com_reason = f"com_open_failed: {err_msg}"
                elif "SaveAs" in err_msg:
                    com_reason = f"com_saveas_failed: {err_msg}"
                else:
                    com_reason = f"com_error: {err_msg}"
                logger.warning(f"[PPT-COM] {com_reason} | file: {file_path}")
                # Clean up on exception path
                if tmp_dir:
                    shutil.rmtree(tmp_dir, ignore_errors=True)
        
        # --- Attempt 2: Fallback to olefile binary parsing ---
        return self._extract_ppt_olefile_fallback(file_path, com_reason)
    
    def _extract_ppt_olefile_fallback(self, file_path: str, com_reason: str = None) -> tuple:
        """Olefile binary parsing fallback for .ppt files. Returns (text, reason) tuple."""
        try:
            import olefile
            if not olefile.isOleFile(file_path):
                reason = com_reason or "ole_fallback_empty: not a valid OLE file"
                return ("", reason)
            ole = olefile.OleFileIO(file_path)
            if ole.exists('PowerPoint Document'):
                stream = ole.openstream('PowerPoint Document')
                data = stream.read()
                stream.close()
                text_parts = []
                i = 0
                while i < len(data):
                    if i + 8 <= len(data):
                        rec_type = int.from_bytes(data[i+2:i+4], 'little')
                        rec_len = int.from_bytes(data[i+4:i+8], 'little')
                        if rec_type == 0x0FA8 and 0 < rec_len < 100000 and i + 8 + rec_len <= len(data):
                            text = data[i+8:i+8+rec_len].decode('latin-1', errors='ignore').strip()
                            if text and len(text) > 1:
                                text_parts.append(text)
                            i += 8 + rec_len
                            continue
                        elif rec_type == 0x0FA0 and 0 < rec_len < 200000 and i + 8 + rec_len <= len(data):
                            try:
                                text = data[i+8:i+8+rec_len].decode('utf-16-le', errors='ignore').strip()
                                if text and len(text) > 1:
                                    text_parts.append(text)
                            except Exception:
                                pass
                            i += 8 + rec_len
                            continue
                    i += 1
                ole.close()
                if text_parts:
                    logger.info(f"[PPT-OLE] Extracted via olefile fallback: {file_path}")
                    return ("\n\n".join(text_parts), None)
                reason = com_reason or "ole_fallback_empty: OLE stream found but no text records"
                return ("", reason)
            ole.close()
            reason = com_reason or "ole_fallback_empty: no 'PowerPoint Document' stream in OLE file"
            return ("", reason)
        except ImportError:
            reason = com_reason or "ole_missing: olefile not installed"
            logger.debug(f"[PPT-OLE] {reason}")
            return ("", reason)
        except Exception as e:
            reason = com_reason or f"ole_error: {str(e)[:200]}"
            logger.warning(f"[PPT-OLE] fallback failed for {file_path}: {e}")
            return ("", reason)

    def _extract_pptx(self, file_path: str) -> str:
        """Extract text from modern .pptx PowerPoint files."""
        try:
            from pptx import Presentation
            prs = Presentation(file_path)
            text_parts = []
            for slide_num, slide in enumerate(prs.slides, 1):
                text_parts.append(f"[Slide {slide_num}]")
                for shape in slide.shapes:
                    if hasattr(shape, "text") and shape.text.strip():
                        text_parts.append(shape.text)
            return "\n\n".join(text_parts)
        except ImportError:
            logger.error("python-pptx not installed. Run: pip install python-pptx")
            return ""
        except Exception as e:
            logger.error(f"Error extracting from PowerPoint file {file_path}: {e}")
            return ""
    
    def _extract_text(self, file_path: str) -> str:
        """Extract text from plain text file."""
        encodings = ['utf-8', 'latin-1', 'cp1252']
        for encoding in encodings:
            try:
                with open(file_path, 'r', encoding=encoding) as f:
                    return f.read()
            except UnicodeDecodeError:
                continue
        return ""
    
    def chunk_text(self, text: str, file_name: str, adaptive: bool = None) -> List[Dict[str, Any]]:
        """Split text into overlapping chunks with optional adaptive sizing."""
        if not text.strip():
            return []
        
        use_adaptive = adaptive if adaptive is not None else self.config.ADAPTIVE_CHUNKING
        max_chunks = self.config.MAX_CHUNKS_PER_DOCUMENT
        
        chunk_size = self.config.CHUNK_SIZE
        overlap = self.config.CHUNK_OVERLAP
        
        # Adaptive chunking: if text is too large, increase chunk size
        if use_adaptive and len(text) > 0:
            estimated_chunks = len(text) / (chunk_size - overlap)
            if estimated_chunks > max_chunks:
                # Calculate new chunk size to fit within max_chunks
                # Formula: text_len / (chunk_size - overlap) = max_chunks
                # So: chunk_size = text_len / max_chunks + overlap
                new_chunk_size = int(len(text) / max_chunks) + overlap
                new_overlap = min(overlap, new_chunk_size // 10)  # 10% overlap for large chunks
                logger.info(f"Adaptive chunking for {file_name}: {int(estimated_chunks)} -> ~{max_chunks} chunks (size {chunk_size} -> {new_chunk_size})")
                chunk_size = new_chunk_size
                overlap = new_overlap
        
        chunks = []
        start = 0
        chunk_id = 0
        
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end]
            
            # Try to break at sentence or word boundary
            if end < len(text):
                last_period = chunk_text.rfind('.')
                last_newline = chunk_text.rfind('\n')
                break_point = max(last_period, last_newline)
                
                if break_point > chunk_size * 0.7:
                    chunk_text = chunk_text[:break_point + 1]
                    end = start + break_point + 1
            
            if chunk_text.strip():
                chunks.append({
                    "text": chunk_text.strip(),
                    "chunk_id": chunk_id,
                    "file_name": file_name,
                    "start_char": start,
                    "end_char": end
                })
                chunk_id += 1
            
            start = end - overlap
            if start < 0:
                start = 0
            if end >= len(text):
                break
            
            # Safety cap (should rarely hit with adaptive chunking)
            if chunk_id >= max_chunks * 2:
                logger.warning(f"Hard cap reached for {file_name}: {chunk_id} chunks")
                break
        
        return chunks
    
    def generate_embeddings(self, texts: List[str]):
        """Generate embeddings for a list of texts with GPU acceleration if available.
        
        Returns numpy arrays directly (not Python lists) for memory efficiency.
        Handles large batches by splitting into sub-batches to prevent memory issues.
        """
        import numpy as np
        
        if not texts:
            return np.array([])
        
        model = get_sentence_transformer()
        batch_size = self.config.BATCH_SIZE
        max_batch = self.config.MAX_EMBEDDING_BATCH
        
        # If batch is very large, split into sub-batches for memory safety
        if len(texts) > max_batch:
            logger.info(f"Splitting {len(texts)} texts into sub-batches of {max_batch}")
            all_embeddings = []
            for i in range(0, len(texts), max_batch):
                sub_batch = texts[i:i + max_batch]
                sub_embeddings = model.encode(
                    sub_batch,
                    convert_to_numpy=True,
                    batch_size=batch_size,
                    show_progress_bar=False,
                    normalize_embeddings=True
                ).astype(np.float16)
                all_embeddings.append(sub_embeddings)
            return np.vstack(all_embeddings)
        
        # Normal case: single batch - return numpy array directly (no .tolist()!)
        embeddings = model.encode(
            texts, 
            convert_to_numpy=True, 
            batch_size=batch_size,
            show_progress_bar=False,
            normalize_embeddings=True
        ).astype(np.float16)
        return embeddings
    
    def generate_embeddings_streaming(self, texts: List[str]):
        """
        Generator that yields progress while generating embeddings.
        Yields dict with chunks_done, chunks_total, and embeddings when complete.
        """
        import numpy as np
        
        if not texts:
            yield {"type": "embedding_complete", "embeddings": np.array([]), "chunks_done": 0, "chunks_total": 0}
            return
        
        model = get_sentence_transformer()
        batch_size = self.config.BATCH_SIZE
        max_batch = self.config.MAX_EMBEDDING_BATCH
        total_chunks = len(texts)
        
        yield {"type": "embedding_start", "chunks_total": total_chunks}
        
        start_time = time.time()
        all_embeddings = []
        chunks_done = 0
        
        # Process in sub-batches
        sub_batch_size = min(max_batch, 500)  # Yield progress every 500 chunks max
        
        for i in range(0, len(texts), sub_batch_size):
            sub_batch = texts[i:i + sub_batch_size]
            sub_embeddings = model.encode(
                sub_batch,
                convert_to_numpy=True,
                batch_size=batch_size,
                show_progress_bar=False,
                normalize_embeddings=True
            ).astype(np.float16)
            all_embeddings.append(sub_embeddings)
            chunks_done += len(sub_batch)
            
            # Calculate speed and ETA
            elapsed = time.time() - start_time
            chunks_per_sec = chunks_done / elapsed if elapsed > 0 else 0
            remaining = total_chunks - chunks_done
            eta_seconds = remaining / chunks_per_sec if chunks_per_sec > 0 else 0
            
            yield {
                "type": "embedding_progress",
                "chunks_done": chunks_done,
                "chunks_total": total_chunks,
                "chunks_per_second": round(chunks_per_sec, 1),
                "eta_seconds": round(eta_seconds, 1)
            }
        
        # Return final embeddings
        final_embeddings = np.vstack(all_embeddings) if all_embeddings else np.array([])
        yield {
            "type": "embedding_complete",
            "embeddings": final_embeddings,
            "chunks_done": chunks_done,
            "chunks_total": total_chunks
        }
    
    def index_document(self, file_path: str, force: bool = False) -> Dict[str, Any]:
        """Index a single document."""
        file_name = os.path.basename(file_path)
        file_hash = self._get_file_hash(file_path)
        
        # Check if already indexed and unchanged
        if not force and file_path in self.metadata["files"]:
            if self.metadata["files"][file_path].get("change_key") == file_hash:
                logger.info(f"Skipping unchanged file: {file_name}")
                return {"status": "skipped", "reason": "unchanged"}
        
        # Remove old chunks for this file
        self._remove_file_chunks(file_path)
        
        # Extract text
        text, failure_reason = self.extract_text(file_path)
        if not text:
            reason = f"no_text_extracted: {failure_reason}" if failure_reason else "no_text_extracted"
            return {"status": "error", "reason": reason}
        
        # Create chunks
        chunks = self.chunk_text(text, file_name)
        if not chunks:
            return {"status": "error", "reason": "no_chunks_created"}
        
        # Generate embeddings
        chunk_texts = [c["text"] for c in chunks]
        embeddings = self.generate_embeddings(chunk_texts)
        
        # Store in ChromaDB
        ids = [f"{file_hash}_{i}" for i in range(len(chunks))]
        metadatas = [
            {
                "file_path": file_path,
                "file_name": file_name,
                "chunk_id": c["chunk_id"],
                "start_char": c["start_char"],
                "end_char": c["end_char"]
            }
            for c in chunks
        ]
        
        with self._chroma_write_lock:
            self.collection.add(
                ids=ids,
                embeddings=embeddings,
                documents=chunk_texts,
                metadatas=metadatas
            )
        
        # Update metadata with change_key for fast re-indexing
        self.metadata["files"][file_path] = {
            "change_key": file_hash,
            "chunks": len(chunks),
            "indexed_at": datetime.now().isoformat()
        }
        self._save_metadata()
        
        logger.info(f"Indexed {file_name}: {len(chunks)} chunks")
        return {"status": "success", "chunks": len(chunks)}
    
    def _remove_file_chunks(self, file_path: str):
        """Remove all chunks for a file from the collection (thread-safe)."""
        try:
            with self._chroma_write_lock:
                # Get all chunks for this file
                results = self.collection.get(
                    where={"file_path": file_path}
                )
                if results["ids"]:
                    self.collection.delete(ids=results["ids"])
                    logger.info(f"Removed {len(results['ids'])} chunks for {file_path}")
        except Exception as e:
            logger.warning(f"Error removing chunks: {e}")
    
    def index_all(self, path: Optional[str] = None, force: bool = False, workers: Optional[int] = None, unc_username: str = None, unc_password: str = None) -> Dict[str, Any]:
        """
        Index all documents in the configured path.
        
        Args:
            path: Optional path override
            force: Force re-indexing of unchanged files
            workers: Number of parallel workers (default from config)
            unc_username: Optional UNC username for network share authentication
            unc_password: Optional UNC password for network share authentication
        """
        num_workers = workers or self.config.PARALLEL_WORKERS
        
        results = {
            "total": 0,
            "indexed": 0,
            "skipped": 0,
            "errors": 0,
            "details": [],
            "unc_connection": None
        }
        
        scan_result = self.scan_documents(path, unc_username, unc_password)
        results["unc_connection"] = scan_result.get("unc_connection")
        documents = scan_result.get("documents", [])
        scan_errors = scan_result.get("errors", [])
        
        results["total"] = len(documents)
        results["errors"] = len(scan_errors)
        results["scan_errors"] = scan_errors
        results["workers_used"] = num_workers
        
        # Add scan errors to details
        for err in scan_errors:
            results["details"].append({
                "file": "(scan)",
                "status": "error",
                "reason": err
            })
        
        if not documents:
            self.metadata["last_indexed"] = datetime.now().isoformat()
            self._save_metadata()
            return results
        
        # Use ThreadPoolExecutor for parallel processing
        logger.info(f"Starting parallel indexing with {num_workers} workers for {len(documents)} documents")
        
        def process_document(doc):
            """Process a single document and return result."""
            try:
                result = self.index_document(doc["path"], force=force)
                return {"file": doc["name"], **result}
            except Exception as e:
                return {"file": doc["name"], "status": "error", "reason": str(e)}
        
        with ThreadPoolExecutor(max_workers=num_workers) as executor:
            # Submit all documents for processing
            future_to_doc = {executor.submit(process_document, doc): doc for doc in documents}
            
            # Collect results as they complete
            for future in as_completed(future_to_doc):
                doc = future_to_doc[future]
                try:
                    result = future.result()
                    if result["status"] == "success":
                        results["indexed"] += 1
                    elif result["status"] == "skipped":
                        results["skipped"] += 1
                    else:
                        results["errors"] += 1
                    results["details"].append(result)
                except Exception as e:
                    results["errors"] += 1
                    results["details"].append({
                        "file": doc["name"],
                        "status": "error",
                        "reason": str(e)
                    })
        
        self.metadata["last_indexed"] = datetime.now().isoformat()
        self._save_metadata()
        
        logger.info(f"Parallel indexing complete: {results['indexed']} indexed, {results['skipped']} skipped, {results['errors']} errors")
        return results
    
    def index_all_streaming(self, path: Optional[str] = None, force: bool = False, unc_username: str = None, unc_password: str = None):
        """
        Optimized generator that indexes documents with batched embeddings for better throughput.
        Uses parallel text extraction + cross-document embedding batching for 5-20x speedup.
        Now includes ProcessPoolExecutor for CPU-bound PDF/OCR extraction.
        
        Yields:
            Dict with progress info after each document:
            - type: "scan_complete" | "progress" | "complete"
            - For scan_complete: total document count
            - For progress: current, total, file, status, reason, chunks, docs_per_second, eta_seconds
            - For complete: final summary with timing
        """
        results = {
            "total": 0,
            "indexed": 0,
            "skipped": 0,
            "errors": 0,
            "unc_connection": None
        }
        
        # Timing for performance metrics
        index_start_time = time.time()
        
        # Stream scan progress to client
        documents = []
        scan_errors = []
        dirs_scanned = 0
        
        for scan_event in self.scan_documents_streaming(path, unc_username, unc_password):
            if scan_event["type"] == "scan_complete":
                # Extract final scan data
                documents = scan_event.get("documents", [])
                scan_errors = scan_event.get("scan_errors", [])
                dirs_scanned = scan_event.get("dirs_scanned", 0)
                results["unc_connection"] = scan_event.get("unc_connection")
                results["total"] = len(documents)
                results["errors"] = len(scan_errors)
                
                # Yield scan complete with optimization info
                yield {
                    "type": "scan_complete",
                    "total": len(documents),
                    "scan_errors": scan_errors,
                    "dirs_scanned": dirs_scanned,
                    "optimization": {
                        "batch_size": self.config.BATCH_SIZE,
                        "workers": self.config.PARALLEL_WORKERS,
                        "gpu_enabled": self.config.use_gpu(),
                        "docs_per_batch": self.config.DOCUMENTS_PER_BATCH,
                        "process_pool": self.config.USE_PROCESS_POOL
                    }
                }
            else:
                # Forward scan progress events to client
                yield scan_event
        
        if not documents:
            self.metadata["last_indexed"] = datetime.now().isoformat()
            self._save_metadata()
            yield {
                "type": "complete",
                "total": 0,
                "indexed": 0,
                "skipped": 0,
                "errors": len(scan_errors),
                "scan_errors": scan_errors,
                "elapsed_seconds": round(time.time() - index_start_time, 2)
            }
            return
        
        # PREFLIGHT CHECK: Verify embedding dimension compatibility before proceeding
        yield {"type": "preflight_check", "message": "Checking embedding model compatibility..."}
        
        compat_check = self._check_embedding_compatibility()
        if not compat_check["compatible"]:
            error_msg = compat_check.get("error", "Embedding dimension mismatch")
            logger.error(f"Preflight check failed: {error_msg}")
            yield {
                "type": "error",
                "error": error_msg,
                "error_type": "embedding_dimension_mismatch",
                "current_model": compat_check.get("current_model"),
                "current_dimension": compat_check.get("current_dimension"),
                "stored_dimension": compat_check.get("stored_dimension"),
                "action_required": "Reset the index to use the new embedding model"
            }
            return
        
        # Update metadata with current embedding model info
        self.metadata["embedding_model"] = compat_check["current_model"]
        self.metadata["embedding_dimension"] = compat_check["current_dimension"]
        self._save_metadata()
        
        # Phase 0: Parallel pre-hash for fast change detection
        docs_per_batch = self.config.DOCUMENTS_PER_BATCH
        num_workers = self.config.PARALLEL_WORKERS
        use_process_pool = self.config.USE_PROCESS_POOL
        
        yield {
            "type": "hash_start",
            "total": len(documents),
            "message": "Checking files for changes..."
        }
        
        hash_start = time.time()
        # Use high worker count for I/O-bound hashing over network
        hash_workers = min(num_workers * 4, 256)
        
        # Stream hashing progress
        file_hashes = {}
        for event in self._hash_documents_parallel_streaming(documents, hash_workers):
            if event.get("type") == "hash_progress":
                yield event  # Forward progress to caller
            elif event.get("type") == "hash_result":
                file_hashes = event["hashes"]
        
        hash_elapsed = round(time.time() - hash_start, 2)
        
        # Filter to only changed/new documents
        if not force:
            unchanged_count = 0
            changed_docs = []
            for doc in documents:
                path = doc["path"]
                file_hash = file_hashes.get(path, "")
                cached_hash = self.metadata["files"].get(path, {}).get("change_key", "")
                
                if file_hash and file_hash == cached_hash:
                    unchanged_count += 1
                    results["skipped"] += 1
                else:
                    doc["_hash"] = file_hash  # Attach hash for later use
                    changed_docs.append(doc)
            
            yield {
                "type": "hash_complete",
                "total": len(documents),
                "unchanged": unchanged_count,
                "changed": len(changed_docs),
                "elapsed_seconds": hash_elapsed,
                "hashes_per_second": round(len(documents) / hash_elapsed, 1) if hash_elapsed > 0 else 0
            }
            
            documents = changed_docs  # Only process changed docs
        else:
            # Force mode: attach hashes but don't filter
            for doc in documents:
                doc["_hash"] = file_hashes.get(doc["path"], "")
            
            yield {
                "type": "hash_complete",
                "total": len(documents),
                "unchanged": 0,
                "changed": len(documents),
                "elapsed_seconds": hash_elapsed,
                "force_mode": True,
                "hashes_per_second": round(len(documents) / hash_elapsed, 1) if hash_elapsed > 0 else 0
            }
        
        # If all files unchanged, we're done
        if not documents:
            self.metadata["last_indexed"] = datetime.now().isoformat()
            self._save_metadata()
            yield {
                "type": "complete",
                "total": results["total"],
                "indexed": 0,
                "skipped": results["skipped"],
                "errors": results["errors"],
                "elapsed_seconds": round(time.time() - index_start_time, 2)
            }
            return
        
        processed_count = 0
        
        def extract_and_chunk(doc):
            """Extract text and create chunks for a document (no embedding yet).
            Includes retry logic with backoff for transient SMB/network errors.
            Uses pre-fetched local path if available (from SMB pre-fetch)."""
            # Use pre-fetched local path if available, otherwise original path
            file_path = doc.get("_local_path") or doc["path"]
            file_name = doc["name"]
            # Use pre-computed hash if available, otherwise compute it
            file_hash = doc.get("_hash") or self._get_file_hash(doc["path"])
            
            max_retries = 3
            last_error = None
            
            for attempt in range(max_retries):
                try:
                    text, failure_reason = self.extract_text(file_path)
                    if not text:
                        reason = f"no_text_extracted: {failure_reason}" if failure_reason else "no_text_extracted"
                        return {"doc": doc, "status": "error", "reason": reason, "chunks": [], "hash": file_hash}
                    
                    # Create chunks
                    chunks = self.chunk_text(text, file_name)
                    if not chunks:
                        return {"doc": doc, "status": "error", "reason": "no_chunks_created", "chunks": [], "hash": file_hash}
                    
                    return {"doc": doc, "status": "pending", "chunks": chunks, "hash": file_hash}
                except (OSError, RuntimeError) as e:
                    # Transient SMB/network/rendering/OCR error - retry with backoff
                    last_error = e
                    if attempt < max_retries - 1:
                        backoff = (attempt + 1) * 0.5  # 0.5s, 1s
                        logger.warning(f"Transient error on {file_name} (attempt {attempt + 1}/{max_retries}), retrying in {backoff}s: {e}")
                        time.sleep(backoff)
                    else:
                        logger.error(f"Transient error on {file_name} after {max_retries} attempts: {e}")
                except Exception as e:
                    return {"doc": doc, "status": "error", "reason": str(e), "chunks": [], "hash": ""}
            
            return {"doc": doc, "status": "error", "reason": f"Failed after {max_retries} retries: {last_error}", "chunks": [], "hash": ""}
        
        def calculate_metrics(processed: int, total: int, start_time: float):
            """Calculate processing speed and ETA."""
            elapsed = time.time() - start_time
            if elapsed > 0 and processed > 0:
                docs_per_sec = processed / elapsed
                remaining = total - processed
                eta_seconds = remaining / docs_per_sec if docs_per_sec > 0 else 0
                return round(docs_per_sec, 2), round(eta_seconds, 1)
            return 0, 0
        
        def process_batch_streaming(batch_docs):
            """
            Generator that processes a batch with streaming progress.
            Yields embedding and storage progress events.
            """
            # Collect all chunks from all pending documents
            all_chunks = []
            chunk_to_doc = []  # Track which doc each chunk belongs to
            
            for doc_info in batch_docs:
                if doc_info["status"] == "pending":
                    for chunk in doc_info["chunks"]:
                        all_chunks.append(chunk)
                        chunk_to_doc.append(doc_info)
            
            if not all_chunks:
                return
            
            total_chunks = len(all_chunks)
            docs_in_batch = len([d for d in batch_docs if d["status"] == "pending"])
            
            yield {
                "type": "embedding_start",
                "docs_in_batch": docs_in_batch,
                "chunks_total": total_chunks
            }
            
            # Generate embeddings with streaming progress
            all_texts = [c["text"] for c in all_chunks]
            all_embeddings = None
            
            for embed_event in self.generate_embeddings_streaming(all_texts):
                if embed_event["type"] == "embedding_progress":
                    yield {
                        "type": "embedding_progress",
                        "chunks_done": embed_event["chunks_done"],
                        "chunks_total": embed_event["chunks_total"],
                        "chunks_per_second": embed_event.get("chunks_per_second", 0),
                        "eta_seconds": embed_event.get("eta_seconds", 0)
                    }
                elif embed_event["type"] == "embedding_complete":
                    all_embeddings = embed_event["embeddings"]
            
            if all_embeddings is None or len(all_embeddings) == 0:
                return
            
            # Now store each document's chunks with their embeddings
            embed_idx = 0
            doc_idx = 0
            
            for doc_info in batch_docs:
                if doc_info["status"] == "pending":
                    doc = doc_info["doc"]
                    chunks = doc_info["chunks"]
                    file_hash = doc_info["hash"]
                    doc_idx += 1
                    
                    yield {
                        "type": "storage_progress",
                        "doc_name": doc["name"],
                        "doc_index": doc_idx,
                        "docs_in_batch": docs_in_batch,
                        "chunks": len(chunks)
                    }
                    
                    # Remove old chunks for this file
                    self._remove_file_chunks(doc["path"])
                    
                    # Get this doc's embeddings
                    doc_embeddings = all_embeddings[embed_idx:embed_idx + len(chunks)]
                    embed_idx += len(chunks)
                    
                    # Store in ChromaDB
                    ids = [f"{file_hash}_{i}" for i in range(len(chunks))]
                    chunk_texts = [c["text"] for c in chunks]
                    metadatas = [
                        {
                            "file_path": doc["path"],
                            "file_name": doc["name"],
                            "chunk_id": c["chunk_id"],
                            "start_char": c["start_char"],
                            "end_char": c["end_char"]
                        }
                        for c in chunks
                    ]
                    
                    try:
                        with self._chroma_write_lock:
                            self.collection.add(
                                ids=ids,
                                embeddings=doc_embeddings,
                                documents=chunk_texts,
                                metadatas=metadatas
                            )
                    except Exception as add_error:
                        error_str = str(add_error).lower()
                        if "expecting embedding with dimension" in error_str:
                            raise EmbeddingDimensionMismatchError(
                                f"Embedding dimension mismatch detected during insert: {add_error}. "
                                f"Reset the index to use the current embedding model."
                            )
                        raise
                    
                    # Update metadata with change_key for fast re-indexing
                    self.metadata["files"][doc["path"]] = {
                        "change_key": file_hash,
                        "chunks": len(chunks),
                        "indexed_at": datetime.now().isoformat()
                    }
                    
                    doc_info["status"] = "success"
                    doc_info["chunk_count"] = len(chunks)
            
            self._save_metadata()
            
            yield {
                "type": "batch_complete",
                "docs_in_batch": docs_in_batch,
                "chunks_total": total_chunks
            }
        
        # Choose executor based on config - ProcessPool for CPU-bound extraction, Thread for I/O
        # ProcessPoolExecutor bypasses GIL for CPU-intensive PDF/OCR extraction
        ExecutorClass = ProcessPoolExecutor if use_process_pool else ThreadPoolExecutor
        executor_name = "ProcessPool" if use_process_pool else "ThreadPool"
        
        logger.info(f"Starting parallel indexing with {executor_name} ({num_workers} workers) for {len(documents)} documents")
        
        # Pre-flight check: verify Tesseract is available
        pdf_count = sum(1 for d in documents if d.get("name", "").lower().endswith(".pdf"))
        if pdf_count > 0:
            try:
                result = subprocess.run(["tesseract", "--version"], capture_output=True, text=True, timeout=10)
                if result.returncode == 0:
                    tesseract_version = result.stdout.split('\n')[0] if result.stdout else "unknown"
                    logger.info(f"[PREFLIGHT] Tesseract available: {tesseract_version} ({pdf_count} PDFs to process)")
                    yield {"type": "log", "message": f"Tesseract OCR available: {tesseract_version}"}
                else:
                    logger.warning(f"[PREFLIGHT] Tesseract returned non-zero exit code: {result.returncode}")
                    yield {"type": "warning", "message": f"Tesseract OCR may not work correctly (exit code {result.returncode}). PDFs may fail extraction."}
            except FileNotFoundError:
                logger.error("[PREFLIGHT] Tesseract is NOT installed or not in PATH")
                yield {"type": "warning", "message": "⚠️ Tesseract OCR is NOT installed or not in PATH. All scanned PDFs will fail text extraction. Install: https://github.com/tesseract-ocr/tesseract"}
            except Exception as e:
                logger.warning(f"[PREFLIGHT] Tesseract check failed: {e}")
                yield {"type": "warning", "message": f"Could not verify Tesseract OCR availability: {e}"}
        
        # =====================================================================
        # CONTINUOUS PRODUCER-CONSUMER PIPELINE
        # Producer thread: prefetches + extracts documents into a queue
        # Consumer (main thread): accumulates chunks, fires GPU embedding
        # Result: GPU never waits for extraction; extraction never waits for GPU
        # =====================================================================
        
        PIPELINE_BUFFER_SIZE = int(os.getenv("RAG_PIPELINE_BUFFER_SIZE", "20"))
        MICRO_BATCH_SIZE = int(os.getenv("RAG_PIPELINE_MICRO_BATCH", "5"))
        max_embedding_batch = self.config.MAX_EMBEDDING_BATCH
        
        doc_queue = queue.Queue(maxsize=PIPELINE_BUFFER_SIZE)
        producer_events = []  # Thread-safe list for progress events from producer
        producer_events_lock = threading.Lock()
        producer_error = [None]  # Mutable container for fatal producer error
        producer_done = threading.Event()
        
        def extraction_producer():
            """Background thread: prefetch + extract docs in micro-batches, push to queue.
            
            Uses double-buffered prefetch: while the current micro-batch is being
            extracted, the NEXT micro-batch is being prefetched from the SMB share
            in a separate thread. This overlaps network I/O with CPU-bound extraction
            and eliminates idle time on both sides.
            """
            try:
                with ThreadPoolExecutor(max_workers=num_workers) as extract_executor:
                    # Build all micro-batches upfront
                    batches = [documents[i:i+MICRO_BATCH_SIZE] for i in range(0, len(documents), MICRO_BATCH_SIZE)]
                    if not batches:
                        return
                    
                    # Double-buffer: use a single-thread executor for prefetch overlap
                    prefetch_executor = ThreadPoolExecutor(max_workers=1)
                    
                    # Kick off the FIRST prefetch immediately
                    next_prefetch_future = prefetch_executor.submit(self._prefetch_unc_batch, batches[0])
                    logger.info(f"[PIPELINE-PRODUCER] Double-buffered prefetch: {len(batches)} micro-batches of up to {MICRO_BATCH_SIZE}")
                    
                    for batch_idx, micro_batch in enumerate(batches):
                        # Check cancellation
                        if _indexing_cancelled and _indexing_cancelled[0]:
                            logger.info("[PIPELINE-PRODUCER] Cancelled, stopping extraction")
                            break
                        
                        # Wait for THIS batch's prefetch to complete
                        prefetch_map = next_prefetch_future.result()
                        
                        # Immediately start prefetching the NEXT batch (overlap with extraction)
                        if batch_idx + 1 < len(batches):
                            next_prefetch_future = prefetch_executor.submit(self._prefetch_unc_batch, batches[batch_idx + 1])
                        
                        temp_dir = prefetch_map.pop("__temp_dir__", None)
                        
                        # Capture prefetch event
                        prefetch_method = prefetch_map.pop("__prefetch_method__", None)
                        prefetch_elapsed = prefetch_map.pop("__prefetch_elapsed__", None)
                        prefetch_files = prefetch_map.pop("__prefetch_files__", None)
                        prefetch_total = prefetch_map.pop("__prefetch_total__", None)
                        if prefetch_method:
                            with producer_events_lock:
                                producer_events.append({
                                    "type": "prefetch_complete",
                                    "method": prefetch_method,
                                    "files_copied": prefetch_files or 0,
                                    "files_total": prefetch_total or 0,
                                    "elapsed": prefetch_elapsed or 0
                                })
                        
                        # Inject local paths
                        for doc in micro_batch:
                            local = prefetch_map.get(doc["path"])
                            if local:
                                doc["_local_path"] = local
                        
                        # Parallel extraction within micro-batch
                        futures = {extract_executor.submit(extract_and_chunk, doc): doc for doc in micro_batch}
                        
                        try:
                            for future in as_completed(futures, timeout=120):
                                if _indexing_cancelled and _indexing_cancelled[0]:
                                    break
                                    
                                doc = futures[future]
                                try:
                                    result = future.result(timeout=30)
                                except TimeoutError:
                                    result = {
                                        "doc": doc,
                                        "status": "error",
                                        "reason": "extraction timeout (60s)",
                                        "chunks": [],
                                        "hash": ""
                                    }
                                    logger.warning(f"[EXTRACTION] {doc.get('name', 'unknown')} timed out after 60s")
                                except Exception as e:
                                    result = {
                                        "doc": doc,
                                        "status": "error",
                                        "reason": str(e),
                                        "chunks": [],
                                        "hash": ""
                                    }
                                    logger.warning(f"[EXTRACTION] {doc.get('name', 'unknown')} failed: {e}")
                                
                                # Log error results for diagnostics
                                if result.get("status") == "error":
                                    logger.warning(f"[EXTRACTION-RESULT] {doc.get('name', 'unknown')}: {result.get('reason', 'unknown')}")
                                
                                # Push extraction progress event
                                with producer_events_lock:
                                    producer_events.append({
                                        "type": "extraction_progress",
                                        "file": doc["name"],
                                        "status": "extracted" if result.get("status") == "pending" else result.get("status", "error"),
                                        "chunks": len(result.get("chunks", [])),
                                        "batch_position": 0,
                                        "batch_size": len(micro_batch)
                                    })
                                
                                # Push result to queue (blocks if full = backpressure)
                                doc_queue.put(result)
                                
                        except TimeoutError:
                            logger.warning(f"[PIPELINE-PRODUCER] Micro-batch timeout at batch {batch_idx}")
                            for future, doc in futures.items():
                                if not future.done():
                                    future.cancel()
                                    doc_queue.put({
                                        "doc": doc,
                                        "status": "error",
                                        "reason": "Extraction timeout (>5 min)",
                                        "chunks": [],
                                        "hash": ""
                                    })
                        
                        # Cleanup prefetch temp dir
                        if temp_dir:
                            try:
                                import shutil
                                shutil.rmtree(temp_dir, ignore_errors=True)
                            except Exception:
                                pass
                        
                        # Clean _local_path
                        for doc in micro_batch:
                            doc.pop("_local_path", None)
                    
                    # Shutdown prefetch executor
                    prefetch_executor.shutdown(wait=False)
                    
            except Exception as e:
                logger.error(f"[PIPELINE-PRODUCER] Fatal error: {e}")
                producer_error[0] = e
            finally:
                doc_queue.put(None)  # Sentinel: producer is done
                producer_done.set()
        
        # Track cancellation flag for producer thread access
        _indexing_cancelled = [False]
        
        try:
            # Yield extraction_start so frontend knows total docs
            yield {
                "type": "extraction_start",
                "total_docs": len(documents)
            }
            
            # Start producer thread
            producer_thread = threading.Thread(target=extraction_producer, daemon=True)
            producer_thread.start()
            
            logger.info(f"[PIPELINE] Started producer-consumer pipeline: buffer={PIPELINE_BUFFER_SIZE}, micro_batch={MICRO_BATCH_SIZE}, embed_threshold={max_embedding_batch}")
            
            # Yield pipeline status
            yield {
                "type": "pipeline_status",
                "active": True,
                "buffer_size": PIPELINE_BUFFER_SIZE,
                "buffer_depth": 0
            }
            
            # Consumer: accumulate chunks, fire embedding when threshold reached
            chunk_buffer = []  # List of doc results with pending chunks
            total_buffered_chunks = 0
            producer_finished = False
            last_pipeline_yield = time.time()
            
            while True:
                # Drain producer events first
                with producer_events_lock:
                    pending_events = list(producer_events)
                    producer_events.clear()
                for event in pending_events:
                    yield event
                
                # Try to pull from queue
                try:
                    result = doc_queue.get(timeout=0.1)
                except queue.Empty:
                    # Check if producer is done and queue is empty
                    if producer_done.is_set() and doc_queue.empty():
                        producer_finished = True
                    if producer_finished:
                        break
                    continue
                
                if result is None:
                    # Sentinel received
                    producer_finished = True
                else:
                    if result.get("status") == "pending":
                        chunk_buffer.append(result)
                        total_buffered_chunks += len(result.get("chunks", []))
                    else:
                        # Error/skipped doc - yield progress immediately
                        processed_count += 1
                        status = result["status"]
                        if status == "skipped":
                            results["skipped"] += 1
                        else:
                            results["errors"] += 1
                        
                        docs_per_sec, eta_seconds = calculate_metrics(
                            processed_count, len(documents), index_start_time
                        )
                        yield {
                            "type": "progress",
                            "current": processed_count,
                            "total": len(documents),
                            "file": result["doc"]["name"],
                            "status": status,
                            "reason": result.get("reason"),
                            "chunks": 0,
                            "docs_per_second": docs_per_sec,
                            "eta_seconds": eta_seconds
                        }
                
                # Periodically yield pipeline status
                now = time.time()
                if now - last_pipeline_yield > 2.0:
                    last_pipeline_yield = now
                    yield {
                        "type": "pipeline_status",
                        "active": True,
                        "buffer_size": PIPELINE_BUFFER_SIZE,
                        "buffer_depth": doc_queue.qsize()
                    }
                
                # Fire embedding when we have enough chunks or producer is done
                should_embed = (
                    total_buffered_chunks >= max_embedding_batch or
                    (producer_finished and total_buffered_chunks > 0)
                )
                
                if should_embed and chunk_buffer:
                    # Split into sub-batches if too large
                    max_chunks_per_batch = self.config.MAX_CHUNKS_PER_BATCH
                    
                    if total_buffered_chunks > max_chunks_per_batch:
                        sub_batches = []
                        current_sub = []
                        current_chunks = 0
                        for r in chunk_buffer:
                            r_chunks = len(r["chunks"])
                            if current_chunks + r_chunks > max_chunks_per_batch and current_sub:
                                sub_batches.append(current_sub)
                                current_sub = [r]
                                current_chunks = r_chunks
                            else:
                                current_sub.append(r)
                                current_chunks += r_chunks
                        if current_sub:
                            sub_batches.append(current_sub)
                    else:
                        sub_batches = [chunk_buffer]
                    
                    for sub_batch in sub_batches:
                        try:
                            for batch_event in process_batch_streaming(sub_batch):
                                yield batch_event
                        except EmbeddingDimensionMismatchError as e:
                            logger.error(f"Embedding dimension mismatch - stopping indexing: {e}")
                            _indexing_cancelled[0] = True
                            yield {
                                "type": "error",
                                "error": str(e),
                                "error_type": "embedding_dimension_mismatch",
                                "action_required": "Reset the index to use the current embedding model"
                            }
                            producer_thread.join(timeout=5)
                            return
                        except Exception as e:
                            logger.error(f"Batch embedding failed: {e}")
                            for r in sub_batch:
                                r["status"] = "error"
                                r["reason"] = f"Batch embedding failed: {str(e)}"
                    
                    # Yield progress for each doc in buffer
                    for result in chunk_buffer:
                        processed_count += 1
                        status = result["status"]
                        
                        if status == "success":
                            results["indexed"] += 1
                        elif status == "skipped":
                            results["skipped"] += 1
                        else:
                            results["errors"] += 1
                        
                        docs_per_sec, eta_seconds = calculate_metrics(
                            processed_count, len(documents), index_start_time
                        )
                        yield {
                            "type": "progress",
                            "current": processed_count,
                            "total": len(documents),
                            "file": result["doc"]["name"],
                            "status": status,
                            "reason": result.get("reason"),
                            "chunks": result.get("chunk_count", len(result.get("chunks", []))),
                            "docs_per_second": docs_per_sec,
                            "eta_seconds": eta_seconds
                        }
                    
                    # Reset buffer
                    chunk_buffer = []
                    total_buffered_chunks = 0
                    
                    # Memory cleanup (every 5th flush to reduce overhead)
                    if not hasattr(self, '_flush_counter'):
                        self._flush_counter = 0
                    self._flush_counter += 1
                    if self._flush_counter % 5 == 0:
                        import gc
                        gc.collect()
                        try:
                            import torch
                            if torch.cuda.is_available():
                                torch.cuda.empty_cache()
                        except Exception:
                            pass
                
                # If producer is done and buffer is empty, we're finished
                if producer_finished and not chunk_buffer:
                    break
            
            # Final pipeline status
            yield {
                "type": "pipeline_status",
                "active": False,
                "buffer_size": PIPELINE_BUFFER_SIZE,
                "buffer_depth": 0
            }
            
            # Check for producer errors
            if producer_error[0]:
                raise producer_error[0]
            
            # Wait for producer thread to finish cleanly
            producer_thread.join(timeout=10)
        except Exception as e:
            logger.error(f"Error during parallel indexing: {e}")
            results["errors"] += 1
        
        self.metadata["last_indexed"] = datetime.now().isoformat()
        self._save_metadata()
        
        # Final timing
        total_elapsed = round(time.time() - index_start_time, 2)
        final_rate = round(results["total"] / total_elapsed, 2) if total_elapsed > 0 else 0
        
        logger.info(f"Optimized streaming indexing complete: {results['indexed']} indexed, {results['skipped']} skipped, {results['errors']} errors in {total_elapsed}s ({final_rate} docs/sec)")
        
        yield {
            "type": "complete",
            "total": results["total"],
            "indexed": results["indexed"],
            "skipped": results["skipped"],
            "errors": results["errors"],
            "elapsed_seconds": total_elapsed,
            "docs_per_second": final_rate
        }
    
    def test_path(self, path: Optional[str] = None, unc_username: str = None, unc_password: str = None) -> Dict[str, Any]:
        """
        Test if a path is accessible and summarize its contents.
        Useful for diagnosing permission/path issues before indexing.
        
        Args:
            path: Optional path override
            unc_username: Optional UNC username for network share authentication
            unc_password: Optional UNC password for network share authentication
        """
        raw_path = path or self.config.FILE_SHARE_PATH
        normalized_path = self._normalize_path(raw_path)
        
        result = {
            "raw_path": raw_path,
            "normalized_path": normalized_path,
            "exists": False,
            "is_directory": False,
            "readable": False,
            "file_count": 0,
            "supported_count": 0,
            "extension_summary": {},
            "sample_files": [],
            "errors": [],
            "unc_connection": None
        }
        
        # Try to connect to UNC share if it's a network path
        if normalized_path.startswith("\\\\"):
            unc_connection = self._connect_unc_share(normalized_path, unc_username, unc_password)
            result["unc_connection"] = unc_connection
            if not unc_connection["connected"] and unc_connection["error"] and "No credentials" not in unc_connection["error"]:
                result["errors"].append(f"UNC connection failed: {unc_connection['error']}")
        
        try:
            result["exists"] = os.path.exists(normalized_path)
            if not result["exists"]:
                result["errors"].append(f"Path does not exist: {normalized_path}")
                return result
            
            result["is_directory"] = os.path.isdir(normalized_path)
            if not result["is_directory"]:
                result["errors"].append(f"Path is not a directory: {normalized_path}")
                return result
            
            # Try to list directory contents
            try:
                entries = os.listdir(normalized_path)
                result["readable"] = True
            except PermissionError as e:
                result["errors"].append(f"Permission denied reading directory: {e}")
                return result
            except OSError as e:
                result["errors"].append(f"Error reading directory: {e}")
                return result
            
            # Walk and count files (with limit to prevent hanging on large shares)
            extension_counts = {}
            sample_supported = []
            max_files_to_count = 500  # Limit to prevent hanging on large network shares
            
            def handle_error(err: OSError):
                result["errors"].append(f"Cannot access {err.filename}: {err.strerror}")
            
            files_counted = 0
            for root, dirs, files in os.walk(normalized_path, onerror=handle_error):
                dirs[:] = [d for d in dirs if not d.startswith('.')]
                
                for file in files:
                    result["file_count"] += 1
                    files_counted += 1
                    ext = os.path.splitext(file)[1].lower()
                    extension_counts[ext] = extension_counts.get(ext, 0) + 1
                    
                    if ext in self.config.SUPPORTED_EXTENSIONS:
                        result["supported_count"] += 1
                        if len(sample_supported) < 10:
                            sample_supported.append(os.path.join(root, file))
                    
                    # Stop after max files to prevent hanging
                    if files_counted >= max_files_to_count:
                        result["scan_limited"] = True
                        result["scan_limit"] = max_files_to_count
                        break
                
                if files_counted >= max_files_to_count:
                    break
            
            # Sort extensions by count
            result["extension_summary"] = dict(
                sorted(extension_counts.items(), key=lambda x: x[1], reverse=True)[:20]
            )
            result["sample_files"] = sample_supported
            
        except Exception as e:
            result["errors"].append(f"Unexpected error: {str(e)}")
        
        return result
    
    def clear_index(self):
        """Clear all indexed documents."""
        try:
            # Delete and recreate collection
            self.chroma_client.delete_collection(self.config.CHROMA_COLLECTION_NAME)
            self.collection = self.chroma_client.create_collection(
                name=self.config.CHROMA_COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"}
            )
            
            # Clear metadata
            self.metadata = {"files": {}, "last_indexed": None}
            self._save_metadata()
            
            logger.info("Index cleared")
            return {"status": "success"}
        except Exception as e:
            logger.error(f"Error clearing index: {e}")
            return {"status": "error", "reason": str(e)}
    
    def get_status(self) -> Dict[str, Any]:
        """Get indexing status."""
        return {
            "indexed_documents": len(self.metadata.get("files", {})),
            "total_chunks": self.collection.count(),
            "last_indexed": self.metadata.get("last_indexed"),
            "file_share_path": self.config.FILE_SHARE_PATH,
            "file_share_paths": self.config.FILE_SHARE_PATHS or [self.config.FILE_SHARE_PATH],
            "status": "ready"
        }
    
    def get_documents(self) -> List[Dict[str, Any]]:
        """Get list of indexed documents."""
        documents = []
        for path, info in self.metadata.get("files", {}).items():
            documents.append({
                "path": path,
                "name": os.path.basename(path),
                "chunks": info.get("chunks", 0),
                "indexed_at": info.get("indexed_at")
            })
        return documents
    
    def keyword_search(self, query: str, top_k: int = 10) -> List[Dict[str, Any]]:
        """
        Search for documents containing exact keywords.
        Useful for entity names, product codes, and proper nouns.
        """
        import re
        
        # Extract likely entities (capitalized words, multi-word phrases)
        entities = self._extract_entities(query)
        
        if not entities:
            return []
        
        # Get all document chunks from ChromaDB
        try:
            all_chunks = self.collection.get(include=["documents", "metadatas"])
        except Exception as e:
            logger.error(f"Error retrieving chunks for keyword search: {e}")
            return []
        
        if not all_chunks["documents"]:
            return []
        
        matches = []
        seen_ids = set()
        
        for i, doc_text in enumerate(all_chunks["documents"]):
            doc_lower = doc_text.lower()
            chunk_id = all_chunks["ids"][i]
            
            if chunk_id in seen_ids:
                continue
            
            # Check for entity matches
            for entity in entities:
                if entity.lower() in doc_lower:
                    seen_ids.add(chunk_id)
                    matches.append({
                        "id": chunk_id,
                        "text": doc_text,
                        "file_name": all_chunks["metadatas"][i].get("file_name", "Unknown"),
                        "file_path": all_chunks["metadatas"][i].get("file_path", ""),
                        "chunk_id": all_chunks["metadatas"][i].get("chunk_id", 0),
                        "relevance_score": 0.85,  # High relevance for exact match
                        "match_type": "keyword",
                        "matched_entity": entity
                    })
                    break
        
        logger.info(f"Keyword search found {len(matches)} matches for entities: {entities}")
        return matches[:top_k]
    
    def _extract_entities(self, query: str) -> List[str]:
        """Extract potential entity names from query."""
        import re
        entities = []
        
        # Remove common question words
        cleaned = re.sub(r'^(tell me about|what is|who is|show me|find|search for|look up)\s+', '', query, flags=re.IGNORECASE)
        
        # Multi-word capitalized phrases (e.g., "Bel Gioioso Cheese")
        cap_phrases = re.findall(r'[A-Z][a-zA-Z]*(?:\s+[A-Z][a-zA-Z]*)+', query)
        entities.extend(cap_phrases)
        
        # Single capitalized words (not common words)
        common_words = {'I', 'A', 'The', 'This', 'That', 'What', 'Who', 'How', 'When', 'Where', 'Why', 'Is', 'Are', 'Was', 'Were', 'Can', 'Could', 'Would', 'Should', 'Do', 'Does', 'Did', 'Tell', 'Me', 'About', 'Find', 'Show', 'Search', 'Look'}
        words = query.split()
        for i, word in enumerate(words):
            # Remove punctuation for checking
            clean_word = re.sub(r'[^\w]', '', word)
            if clean_word and clean_word[0].isupper() and clean_word not in common_words:
                entities.append(clean_word)
        
        # Also include quoted phrases if any
        quoted = re.findall(r'"([^"]+)"', query)
        entities.extend(quoted)
        
        # If query is short and looks like an entity name, include cleaned version
        if len(cleaned.split()) <= 4 and cleaned:
            entities.append(cleaned.strip())
        
        # Deduplicate while preserving order
        seen = set()
        unique_entities = []
        for e in entities:
            if e.lower() not in seen:
                seen.add(e.lower())
                unique_entities.append(e)
        
        return unique_entities
