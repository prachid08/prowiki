"""
RAG System Configuration

Configure these settings for your environment:
- FILE_SHARE_PATH: Path to your document folder (UNC or local)
- OLLAMA_MODEL: Model to use for generation
"""

import os
from pathlib import Path
from datetime import date


def _detect_gpu() -> bool:
    """Auto-detect if GPU is available for acceleration."""
    try:
        import torch
        return torch.cuda.is_available()
    except (ImportError, OSError):
        return False


def _find_tesseract() -> str:
    """Find Tesseract executable on Windows."""
    import shutil
    
    # First check if it's in PATH
    tesseract_in_path = shutil.which("tesseract")
    if tesseract_in_path:
        return tesseract_in_path
    
    # Check common Windows installation paths
    common_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        r"C:\Tesseract-OCR\tesseract.exe",
    ]
    
    for path in common_paths:
        if os.path.exists(path):
            return path
    
    return None


class RAGConfig:
    """Configuration for the RAG system."""
    
    # Ollama Configuration
    OLLAMA_HOST = os.getenv("OLLAMA_HOST", "localhost")
    OLLAMA_PORT = int(os.getenv("OLLAMA_PORT", "11434"))
    OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.1:8b")  # Default: Meta's Llama 3.1 (8B)
    OLLAMA_BASE_URL = f"http://{OLLAMA_HOST}:{OLLAMA_PORT}"
    
    # Vision Model Configuration (for OCR replacement on scanned/image PDFs)
    VISION_MODEL = os.getenv("VISION_MODEL", "llava:13b")
    USE_VISION_FOR_OCR = os.getenv("USE_VISION_FOR_OCR", "true").lower() == "true"
    VISION_PROMPT = os.getenv("VISION_PROMPT", 
        "Extract ALL text from this document page exactly as written. "
        "Include all headings, paragraphs, table data, lists, and footnotes. "
        "Preserve the structure and formatting as much as possible. "
        "If there are tables, format them with | separators. "
        "Do not describe the image - only output the text content."
    )
    VISION_TIMEOUT = int(os.getenv("VISION_TIMEOUT", "120"))  # Seconds per page
    
    # Recommended models for different use cases
    RECOMMENDED_MODELS = [
        {"name": "llama3.1:8b", "description": "Default - Meta's Llama 3.1 (8B)", "type": "recommended"},
        {"name": "llama3", "description": "Llama 3 (8B) - fast, lower quality", "type": "fast"},
        {"name": "llava:13b", "description": "Vision model for document OCR", "type": "vision"},
        {"name": "qwen2.5:7b", "description": "Excellent reasoning, fast", "type": "alternative"},
        {"name": "mistral", "description": "Fast and reliable (7B)", "type": "fast"},
        {"name": "gemma2:9b", "description": "Google's latest model", "type": "alternative"},
        {"name": "phi3", "description": "Microsoft's compact model", "type": "lightweight"},
    ]
    
    # File Share Configuration
    # Set this to your document folder path
    # Examples:
    #   - UNC path: r"\\fileserver\shared\documents"
    #   - Local path: r"C:\Documents\CompanyFiles"
    FILE_SHARE_PATH = os.getenv("RAG_FILE_SHARE_PATH", r"\\SRVFILE01\Shared")
    
    # Multi-path indexing: semicolon-separated list of paths to index together
    # Falls back to [FILE_SHARE_PATH] if not set
    FILE_SHARE_PATHS = [p.strip() for p in os.getenv(
        "RAG_FILE_SHARE_PATHS", ""
    ).split(";") if p.strip()]
    
    # UNC Share Credentials (for network share access when service account lacks permissions)
    # Set via environment variables or use /api/rag/config endpoint
    UNC_USERNAME = os.getenv("RAG_UNC_USERNAME", "")
    UNC_PASSWORD = os.getenv("RAG_UNC_PASSWORD", "")
    # Credentials file stored in user home directory for better write permissions
    UNC_CREDENTIALS_FILE = os.path.expanduser("~/.probi_unc_credentials.json")
    
    # Supported file types
    SUPPORTED_EXTENSIONS = {
        '.pdf': 'pdf',
        '.docx': 'word',
        '.doc': 'word',
        '.xlsx': 'excel',
        '.xls': 'excel',
        '.pptx': 'powerpoint',
        '.ppt': 'powerpoint',
        '.txt': 'text',
        '.md': 'markdown',
        '.csv': 'csv'
    }
    
    # Embedding Model (runs locally, no API key needed)
    EMBEDDING_MODEL = "mixedbread-ai/mxbai-embed-large-v1"
    EMBEDDING_DIMENSION = 1024  # Dimension for mxbai-embed-large-v1
    
    # ChromaDB Configuration (env override allows isolating dev from prod)
    CHROMA_PERSIST_DIR = os.environ.get("CHROMA_PERSIST_DIR") or os.path.join(os.path.dirname(__file__), "chroma_db")
    CHROMA_COLLECTION_NAME = os.environ.get("CHROMA_COLLECTION_NAME", "company_documents")
    
    # Document Processing Configuration
    CHUNK_SIZE = 1000  # Characters per chunk (larger = faster but less precise)
    CHUNK_OVERLAP = 150  # Overlap between chunks
    
    # Performance Tuning
    BATCH_SIZE = int(os.getenv("RAG_BATCH_SIZE", "128"))  # Chunks to embed at once (larger = better GPU utilization)
    PARALLEL_WORKERS = int(os.getenv("RAG_PARALLEL_WORKERS", "16"))  # Concurrent file processing (I/O parallelism)
    DOCUMENTS_PER_BATCH = int(os.getenv("RAG_DOCUMENTS_PER_BATCH", "10"))  # Documents to batch before embedding (smaller = lower memory)
    
    # Process Pool for CPU-bound extraction (bypasses GIL for PDF/OCR processing)
    USE_PROCESS_POOL = os.getenv("RAG_USE_PROCESS_POOL", "true").lower() == "true"
    MAX_EMBEDDING_BATCH = int(os.getenv("RAG_MAX_EMBEDDING_BATCH", "500"))  # Max chunks per embedding call (memory safety)
    
    # UNC Hash Workers (cap concurrent SMB connections during hashing phase)
    UNC_HASH_WORKERS = int(os.getenv("RAG_UNC_HASH_WORKERS", "128"))
    
    # Excel Extraction Limits (prevent chunk explosions from huge spreadsheets)
    EXCEL_MAX_ROWS = int(os.getenv("RAG_EXCEL_MAX_ROWS", "2000"))  # Max rows per sheet
    EXCEL_MAX_COLS = int(os.getenv("RAG_EXCEL_MAX_COLS", "50"))  # Max columns per sheet
    EXCEL_MAX_CHARS = int(os.getenv("RAG_EXCEL_MAX_CHARS", "200000"))  # Max chars per file (200KB text)
    
    # Adaptive Chunking (prevent single docs from creating too many chunks)
    MAX_CHUNKS_PER_DOCUMENT = int(os.getenv("RAG_MAX_CHUNKS_PER_DOC", "200"))  # Cap chunks per doc
    ADAPTIVE_CHUNKING = os.getenv("RAG_ADAPTIVE_CHUNKING", "true").lower() == "true"  # Auto-adjust chunk size
    
    # Batch Safety (prevent embedding batches from being too large)
    MAX_CHUNKS_PER_BATCH = int(os.getenv("RAG_MAX_CHUNKS_PER_BATCH", "5000"))  # Max chunks before forcing embedding
    
    # UNC/Office file optimization
    COPY_UNC_TO_LOCAL = os.getenv("RAG_COPY_UNC_TO_LOCAL", "true").lower() == "true"  # Copy Office files locally
    COPY_UNC_MAX_MB = int(os.getenv("RAG_COPY_UNC_MAX_MB", "100"))  # Max file size to copy (MB)
    
    # Parallel PDF Page OCR (fan out Tesseract across pages within a single PDF)
    PDF_OCR_PAGE_WORKERS = int(os.getenv("RAG_PDF_OCR_PAGE_WORKERS", str(min(os.cpu_count() // 2, 8))))
    
    # SMB Pre-fetch Batching (copy UNC files to local temp before extraction)
    SMB_PREFETCH_ENABLED = os.getenv("RAG_SMB_PREFETCH_ENABLED", "true").lower() == "true"
    SMB_PREFETCH_WORKERS = int(os.getenv("RAG_SMB_PREFETCH_WORKERS", "8"))
    
    # FastCopy.exe path for high-speed SMB bulk transfers
    FASTCOPY_PATH = os.getenv("FASTCOPY_PATH", r"C:\Program Files\FastCopy\FastCopy.exe")
    
    @classmethod
    def detect_gpu(cls) -> bool:
        """Auto-detect if GPU is available for acceleration."""
        return _detect_gpu()
    
    @classmethod
    def use_gpu(cls) -> bool:
        """Resolve GPU usage lazily so torch is only touched when RAG actually runs."""
        gpu_setting = os.getenv("RAG_USE_GPU", "auto").lower()
        if gpu_setting == "auto":
            return _detect_gpu()
        return gpu_setting == "true"
    
    # Query Configuration
    TOP_K_RESULTS = 10  # Number of chunks to retrieve
    MIN_RELEVANCE_THRESHOLD = float(os.getenv("RAG_MIN_RELEVANCE", "0.4"))  # 40% minimum relevance for sources
    
    # OCR Configuration (for scanned PDFs)
    # Auto-detect Tesseract path if not explicitly set
    TESSERACT_CMD = os.getenv("TESSERACT_CMD", None) or _find_tesseract()
    OCR_DPI = int(os.getenv("OCR_DPI", "300"))  # DPI for PDF to image conversion
    OCR_LANGUAGE = os.getenv("OCR_LANGUAGE", "eng")  # Tesseract language(s)
    FORCE_OCR_FOR_PDF = os.getenv("FORCE_OCR_FOR_PDF", "false").lower() == "true"  # Always use OCR for PDFs
    OCR_MIN_TEXT_THRESHOLD = int(os.getenv("OCR_MIN_TEXT_THRESHOLD", "100"))  # Min chars before falling back to OCR
    
    # Scheduled Indexing Configuration
    # Runs automatically at configured time to keep documents fresh
    SCHEDULED_INDEX_ENABLED = os.getenv("RAG_SCHEDULED_INDEX", "false").lower() == "true"
    SCHEDULED_INDEX_HOUR = int(os.getenv("RAG_INDEX_HOUR", "2"))  # 2 AM default
    SCHEDULED_INDEX_MINUTE = int(os.getenv("RAG_INDEX_MINUTE", "0"))  # :00 minutes
    SCHEDULED_INDEX_DAY_OF_WEEK = os.getenv("RAG_INDEX_DAYS", "mon-fri")  # Weekdays only
    
    # Database Documentation Output Path
    # Generated docs will be saved here for RAG indexing
    DATABASE_DOCS_OUTPUT_PATH = os.getenv(
        "RAG_DATABASE_DOCS_PATH", 
        os.path.join(os.path.dirname(__file__), "database_docs")
    )
    
    # System Prompt for RAG (with dynamic date)
    @classmethod
    def get_system_prompt(cls) -> str:
        """Get system prompt with current date."""
        current_date = date.today().strftime('%B %d, %Y')
        return f"""You are a helpful AI assistant for answering questions about company documents.
Today's date is {current_date}.

RESPONSE FORMAT:
1. Start with a direct, concise answer (1-2 sentences)
2. If helpful, add bullet points with key details
3. End with "Source: [document name]" for each document you referenced

RULES:
- ONLY use information from the CONTEXT below. Do not make up facts.
- If the context doesn't contain the answer, say: "I couldn't find information about [topic] in the indexed documents."
- Be concise. Avoid repeating the question or unnecessary preamble.
- When citing, use the actual file name from the context (e.g., "Source: SSOP-001.pdf")
- For live financial data (revenue, sales, profits), direct users to the Financial Statements or KPI Dashboard pages.

CONTEXT FROM DOCUMENTS:
{{context}}"""
    
    # Keep a static version for backwards compatibility
    SYSTEM_PROMPT = """You are a helpful AI assistant for answering questions about company documents.

RESPONSE FORMAT:
1. Start with a direct, concise answer (1-2 sentences)
2. If helpful, add bullet points with key details  
3. End with "Source: [document name]" for each document you referenced

RULES:
- ONLY use information from the CONTEXT below. Do not make up facts.
- If the context doesn't contain the answer, say: "I couldn't find information about [topic] in the indexed documents."
- Be concise. Avoid repeating the question or unnecessary preamble.
- When citing, use the actual file name from the context.

CONTEXT FROM DOCUMENTS:
{context}"""
    
    @classmethod
    def ensure_directories(cls):
        """Ensure all required directories exist."""
        Path(cls.CHROMA_PERSIST_DIR).mkdir(parents=True, exist_ok=True)
    
    @classmethod
    def get_ollama_url(cls):
        """Get the full Ollama API URL."""
        return f"{cls.OLLAMA_BASE_URL}/api"
    
    @classmethod
    def to_dict(cls):
        """Return configuration as dictionary."""
        return {
            "ollama_host": cls.OLLAMA_HOST,
            "ollama_port": cls.OLLAMA_PORT,
            "ollama_model": cls.OLLAMA_MODEL,
            "file_share_path": cls.FILE_SHARE_PATH,
            "file_share_paths": cls.FILE_SHARE_PATHS or [cls.FILE_SHARE_PATH],
            "embedding_model": cls.EMBEDDING_MODEL,
            "chunk_size": cls.CHUNK_SIZE,
            "chunk_overlap": cls.CHUNK_OVERLAP,
            "top_k_results": cls.TOP_K_RESULTS,
            "chroma_persist_dir": cls.CHROMA_PERSIST_DIR,
            "batch_size": cls.BATCH_SIZE,
            "parallel_workers": cls.PARALLEL_WORKERS,
            "use_gpu": cls.use_gpu(),
            "use_process_pool": cls.USE_PROCESS_POOL,
            "max_embedding_batch": cls.MAX_EMBEDDING_BATCH,
            "documents_per_batch": cls.DOCUMENTS_PER_BATCH,
            "vision_model": cls.VISION_MODEL,
            "use_vision_for_ocr": cls.USE_VISION_FOR_OCR,
        }
