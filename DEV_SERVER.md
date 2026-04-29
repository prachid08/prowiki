# 24/7 Dev Server (C:\ProAI-dev)

Runs a hot-reloading dev environment alongside prod on the same Windows host,
managed by the same shared PM2 service so it survives reboots and logoff.

## Port map

| Service             | Port    | Folder                |
|---------------------|---------|-----------------------|
| prod backend        | 8000    | C:\ProAI-prod\api     |
| prod nginx          | 80/443  | C:\ProAI-prod\dist    |
| ollama (shared)     | 11434   | (managed by prod)     |
| **dev backend**     | 8001    | C:\ProAI-dev\api      |
| **dev frontend**    | 8080    | C:\ProAI-dev (Vite)   |

Browse dev at `http://localhost:8080` on the server, or
`http://<server-name>:8080` from another machine on the LAN.

## One-time setup

1. Pull this repo to `C:\ProAI-dev` (separate checkout from `C:\ProAI-prod`).
2. From `C:\ProAI-dev`:
   ```powershell
   npm install
   py -3.12 -m venv api\venv
   api\venv\Scripts\python.exe -m pip install -r api\requirements.txt
   ```
3. Confirm shared PM2 is the active mode (set up via `pm2-service-setup.bat`):
   ```powershell
   $env:PROAI_PM2_MODE = "shared"
   .\pm2-status.bat shared
   ```

## Start the dev apps

```powershell
$env:PROAI_PM2_MODE = "shared"
cd C:\ProAI-dev
pm2 start ecosystem.dev.config.cjs
pm2 save
```

`pm2 save` is critical — it writes the dev apps into the shared dump so the
PM2 Windows service resurrects them on reboot.

## Verify

```powershell
.\pm2-status.bat shared
curl http://localhost:8001/api/debug/runtime -UseBasicParsing
start http://localhost:8080
```

You should see 5 PM2 processes online (ollama, proai-backend, nginx,
proai-dev-backend, proai-dev-frontend) and the dev site loading at :8080
with HMR active.

## Daily workflow

- Edit code in `C:\ProAI-dev` → browser auto-reloads (frontend changes) or
  uvicorn restarts (PM2 restarts the backend on file changes only if you
  enable `watch: true` — currently off; restart manually with
  `pm2 restart proai-dev-backend`).
- Pull latest: `cd C:\ProAI-dev; git pull` — Vite picks up frontend changes
  automatically. For backend changes run `pm2 restart proai-dev-backend`.
- Check logs: `pm2 logs proai-dev-frontend` or `pm2 logs proai-dev-backend`.

## Isolation notes

- **Chroma**: dev uses its own vector store at
  `C:\ProAI-dev\api\rag\chroma_db` and a separate collection name
  (`company_documents_dev`) — re-indexing in dev cannot touch prod.
- **Ollama**: shared with prod on :11434. Saves ~20 GB GPU memory. If you
  ever need an isolated Ollama for dev, add a second app to
  `ecosystem.dev.config.cjs` on a different `OLLAMA_HOST` port.
- **Database (SQL Server / SAP B1)**: same connection strings as prod unless
  you create a `C:\ProAI-dev\api\.env` with overrides. Be careful with
  writes from dev against prod data sources.

## Stop / restart

```powershell
pm2 stop proai-dev-frontend proai-dev-backend
pm2 restart proai-dev-frontend proai-dev-backend
pm2 delete proai-dev-frontend proai-dev-backend   # remove from PM2
pm2 save                                          # persist after delete
```
