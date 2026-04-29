// PM2 ecosystem for the DEV environment.
//
// Place/run this file from C:\ProAI-dev. It launches:
//   - proai-dev-backend: FastAPI on port 8001 with its own Chroma index
//   - proai-dev-frontend: Vite dev server on port 8080 with HMR
//
// Ollama is intentionally NOT started here — dev shares the prod Ollama
// instance already managed by C:\ProAI-prod\ecosystem.config.cjs on :11434.
//
// Start with shared PM2 so it survives reboots/logoff:
//   $env:PROAI_PM2_MODE = "shared"
//   cd C:\ProAI-dev
//   pm2 start ecosystem.dev.config.cjs
//   pm2 save

const path = require('path');
const fs = require('fs');

const winPath = path.win32;
const projectRoot = process.env.PROAI_DEV_PROJECT_ROOT || __dirname;
const userProfile = process.env.USERPROFILE || 'C:\\Users\\Public';

// Prefer pythonw.exe (no console window), fall back to python.exe.
const pythonwPath = winPath.join(projectRoot, 'api', 'venv', 'Scripts', 'pythonw.exe');
const pythonPath  = winPath.join(projectRoot, 'api', 'venv', 'Scripts', 'python.exe');
const backendPython = process.env.PROAI_DEV_PYTHONW
  || (fs.existsSync(pythonwPath) ? pythonwPath : pythonPath);

// Run Vite via node directly. PM2 on Windows can't reliably spawn .cmd
// wrappers (npm.cmd) — it throws spawn EINVAL and the app drops out of the
// PM2 list once max_restarts is hit. Invoking node + the vite binary script
// avoids the shim entirely and keeps the dev frontend persistent.
const viteBin = winPath.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');

const salesDocumentsPath = process.env.PROAI_SALES_DOCS_PATH
  || winPath.join(userProfile, 'ProActive Solutions USA, LLC', 'Sales - Documents', 'Sales');
const ragFileSharePaths = process.env.RAG_FILE_SHARE_PATHS
  || ['\\\\SRVFILE01\\Shared', salesDocumentsPath].join(';');

module.exports = {
  apps: [
    {
      name: 'proai-dev-backend',
      script: backendPython,
      args: 'api\\main.py',
      cwd: projectRoot,
      interpreter: 'none',
      env: {
        PROAI_PROJECT_ROOT: projectRoot,
        PYTHONUNBUFFERED: '1',
        PORT: '8001',
        // Isolate dev's vector store from prod
        CHROMA_PERSIST_DIR: winPath.join(projectRoot, 'api', 'rag', 'chroma_db'),
        CHROMA_COLLECTION_NAME: 'company_documents_dev',
        PATH: [
          winPath.join(projectRoot, 'api', 'venv', 'Scripts'),
          winPath.join(projectRoot, 'api', 'venv', 'Lib', 'site-packages', 'torch', 'lib'),
          'C:\\Program Files\\NVIDIA GPU Computing Toolkit\\CUDA\\v12.8\\bin',
          process.env.PATH || ''
        ].join(';'),
        // Same RAG perf knobs as prod (dev shares prod Ollama on :11434)
        RAG_BATCH_SIZE: '1024',
        RAG_MAX_EMBEDDING_BATCH: '200',
        RAG_PARALLEL_WORKERS: '24',
        RAG_PDF_OCR_PAGE_WORKERS: '4',
        RAG_SMB_PREFETCH_ENABLED: 'true',
        RAG_SMB_PREFETCH_WORKERS: '24',
        RAG_PIPELINE_BUFFER_SIZE: '200',
        RAG_PIPELINE_MICRO_BATCH: '50',
        OCR_DPI: '200',
        RAG_FILE_SHARE_PATHS: ragFileSharePaths,
      },
      instances: 1,
      windowsHide: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '6G',
      kill_timeout: 10000,
      max_restarts: 50,
      min_uptime: 10000,
      restart_delay: 5000,
      exp_backoff_restart_delay: 100,
    },
    {
      name: 'proai-dev-frontend',
      script: 'node',
      args: [viteBin, '--host', '--port', '8080'].join(' '),
      cwd: projectRoot,
      interpreter: 'none',
      env: {
        NODE_ENV: 'development',
        CHOKIDAR_USEPOLLING: 'false',
        // Route /api calls from the dev frontend to the dev backend
        VITE_API_PROXY_TARGET: 'http://localhost:8001',
        VITE_HMR_CLIENT_PORT: '8080',
      },
      instances: 1,
      windowsHide: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '2G',
      kill_timeout: 10000,
      max_restarts: 50,
      min_uptime: 10000,
      restart_delay: 3000,
      exp_backoff_restart_delay: 100,
    },
  ],
};
