const path = require('path');
const fs = require('fs');

const winPath = path.win32;
const projectRoot = process.env.PROAI_PROJECT_ROOT || __dirname;
const userProfile = process.env.USERPROFILE || 'C:\\Users\\Public';
const ollamaExecutable = process.env.PROAI_OLLAMA_EXE || winPath.join(userProfile, 'AppData', 'Local', 'Programs', 'Ollama', 'ollama.exe');

// Fallback: PROAI_PYTHONW > pythonw.exe > python.exe
const pythonwPath = winPath.join(projectRoot, 'api', 'venv', 'Scripts', 'pythonw.exe');
const pythonPath = winPath.join(projectRoot, 'api', 'venv', 'Scripts', 'python.exe');
const backendPython = process.env.PROAI_PYTHONW
  || (fs.existsSync(pythonwPath) ? pythonwPath : pythonPath);
const salesDocumentsPath = process.env.PROAI_SALES_DOCS_PATH || winPath.join(userProfile, 'ProActive Solutions USA, LLC', 'Sales - Documents', 'Sales');
const ragFileSharePaths = process.env.RAG_FILE_SHARE_PATHS || ['\\\\SRVFILE01\\Shared', salesDocumentsPath].join(';');

module.exports = {
  apps: [
    {
      name: 'ollama',
      script: ollamaExecutable,
      args: 'serve',
      interpreter: 'none',
      env: {
        OLLAMA_HOST: '0.0.0.0:11434',
        OLLAMA_ORIGINS: '*',
        OLLAMA_NUM_PARALLEL: '4'
      },
      instances: 1,
      windowsHide: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '8G',
      kill_timeout: 15000,
      max_restarts: 50,
      min_uptime: 10000,
      restart_delay: 3000,
      exp_backoff_restart_delay: 100
    },
    {
      name: 'proai-backend',
      script: backendPython,
      args: 'api\\main.py',
      cwd: projectRoot,
      interpreter: 'none',
      env: {
        PROAI_PROJECT_ROOT: projectRoot,
        PYTHONUNBUFFERED: '1',
        PATH: [
          winPath.join(projectRoot, 'api', 'venv', 'Scripts'),
          winPath.join(projectRoot, 'api', 'venv', 'Lib', 'site-packages', 'torch', 'lib'),
          'C:\\Program Files\\NVIDIA GPU Computing Toolkit\\CUDA\\v12.8\\bin',
          process.env.PATH || ''
        ].join(';'),
        RAG_BATCH_SIZE: '1024',
        RAG_MAX_EMBEDDING_BATCH: '200',
        RAG_PARALLEL_WORKERS: '24',
        RAG_PDF_OCR_PAGE_WORKERS: '4',
        RAG_SMB_PREFETCH_ENABLED: 'true',
        RAG_SMB_PREFETCH_WORKERS: '24',
        RAG_PIPELINE_BUFFER_SIZE: '200',
        RAG_PIPELINE_MICRO_BATCH: '50',
        OCR_DPI: '200',
        RAG_FILE_SHARE_PATHS: ragFileSharePaths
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
      cron_restart: '0 3 * * *'
    },
    {
      name: 'nginx',
      script: 'C:\\nginx\\nginx.exe',
      args: '-p C:\\nginx',
      interpreter: 'none',
      instances: 1,
      windowsHide: true,
      autorestart: true,
      watch: false,
      max_restarts: 50,
      min_uptime: 5000,
      restart_delay: 3000,
      exp_backoff_restart_delay: 100
    }
  ]
};
