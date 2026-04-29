# Internal `proai` deployment (nginx static build)

`git push` does **not** update what users see at `https://proai`. That host serves files from the directory configured in [`nginx.conf`](../nginx.conf) (currently `C:/ProAI-prod/dist`). You must **build** the Vite app and ensure the output `dist` folder matches that path.

See also: [NGINX_SETUP.md](./NGINX_SETUP.md) for proxy and TLS setup.

### If production UI matches an old dev tree (e.g. `.vscode\proai`)

Nginx reads whatever config file is installed (commonly `C:\nginx\conf\nginx.conf` on Windows). If that file’s `root` still points at a **profile or IDE clone** (under `.vscode`, `.cursor`, etc.), `https://proai` will serve **that** folder’s `dist`—not `C:\ProAI-prod\dist`.

1. Open the **active** nginx config on the server (not only the copy in your repo).
2. Set every SPA `root` under `location /` to **`C:/ProAI-prod/dist`** (same as this repo’s [`nginx.conf`](../nginx.conf)).
3. Run `nginx -t` then `nginx -s reload` (or restart the nginx service).
4. Run `.\scripts\check-prod-dist.ps1 -NginxConf "C:\nginx\conf\nginx.conf"` to confirm nginx and disk agree.

---

## 1. Confirm paths on the server (todo: `confirm-paths`)

On the machine where nginx runs:

1. Open the active nginx config (often copied from repo `nginx.conf`) and find the `location /` block — check the `root` line (e.g. `C:/ProAI-prod/dist`).
2. Confirm that folder exists and contains `index.html` and hashed `.js` assets after a deploy.
3. Confirm **where you run `npm run build`**:
   - Either build **inside** a clone whose `dist` is that same folder (or a copy target), or
   - Build in your dev clone and **copy** `dist\*` into the nginx `root` directory.

Run the helper script from this repo (reports paths and `index.html` timestamp):

```powershell
.\scripts\check-prod-dist.ps1
```

Optional: point at a specific config file:

```powershell
.\scripts\check-prod-dist.ps1 -NginxConf "C:\path\to\nginx.conf"
```

---

## 2. Git branch before production build (todo: `git-branch`)

1. Decide the canonical branch for production (often `main`).
2. Merge feature work (e.g. `dev`) into that branch and **push**.
3. On the build machine, `git fetch` and `git checkout <branch>`, then `git pull` so the working tree matches the commit you intend to ship.
4. Run `npm ci` or `npm install`, then `npm run build`.

If production is built from an old branch or stale clone, the UI will not reflect recent commits even after a “successful” build.

---

## 3. End-to-end drill (todo: `e2e-drill`)

Use this whenever you want to prove the pipeline from commit → `https://proai`.

1. **Visible marker:** After deploy, open the user menu (top right) — the **UI build** line shows the ISO time baked in at `npm run build`. It should change on every new production build.
2. **Build:** From the repo at the desired commit: `npm run build`.
3. **Sync:** Copy the contents of `dist\` into the nginx `root` directory (e.g. `C:\ProAI-prod\dist`), or build directly into that tree if your workflow does that.
4. **Reload:** In the browser, hard refresh (`Ctrl+Shift+R`).
5. **Network check:** DevTools → Network → reload. Confirm `index.html` and JS chunks return **200**; new builds use new hashed filenames — compare to a previous session if needed.

**Contrast with dev:** `http://localhost:8080` (`npm run dev`) shows changes immediately; `https://proai` only changes after the steps above.

---

## 4. Recovering after a Windows user account is deleted

If `https://proai` was previously served from a clone under the deleted account's `%USERPROFILE%` (e.g. `C:\Users\<old>\...\dist`), nginx and PM2 will both be broken until you cut them over to `C:\ProAI-prod`.

1. **Verify build target on disk**
   ```
   dir C:\ProAI-prod\dist\index.html
   ```
   If missing or stale, build from the canonical clone (ideally `C:\ProAI-prod` itself):
   ```
   cd C:\ProAI-prod
   npm ci
   npm run build
   ```
   If you build elsewhere, copy `dist\*` into `C:\ProAI-prod\dist\`.

2. **Repoint the active nginx config**
   ```
   copy /Y C:\ProAI-prod\nginx.conf C:\nginx\conf\nginx.conf
   cd C:\nginx
   nginx -t
   nginx -s reload
   ```
   Then verify nginx is not still resolving a profile path:
   ```
   powershell -ExecutionPolicy Bypass -File C:\ProAI-prod\scripts\check-prod-dist.ps1 ^
     -NginxConf "C:\nginx\conf\nginx.conf" -ExpectedRoot "C:\ProAI-prod\dist"
   ```
   The script exits non-zero (and prints in red) if any `root` is under `%USERPROFILE%`, `.vscode`, `.cursor`, or `AppData`, or if no `root` matches `C:\ProAI-prod\dist`.

3. **Rebuild PM2 state under a surviving account**
   The deleted user's `%USERPROFILE%\.pm2` is gone, so PM2 has no record of `ollama`, `proai-backend`, or `nginx`. From `C:\ProAI-prod`:
   ```
   pm2-recreate-all.bat
   pm2-verify.bat
   ```
   For shared/service mode under a different account, run (elevated) `pm2-service-reinstall.bat`, then in that account: `pm2-recreate.bat shared` and `pm2-verify.bat shared`.

4. **Re-set machine-scope env overrides** that may have only existed on the deleted profile (use `setx /M` from an elevated prompt):
   - `PROAI_PYTHONW`
   - `PROAI_OLLAMA_EXE`
   - `PROAI_SALES_DOCS_PATH`
   - `RAG_FILE_SHARE_PATHS`
   - `PM2_HOME` (shared mode only)

5. **End-to-end check**
   - `curl -k https://proai/health` → `healthy`
   - DevTools → Network on `https://proai/` → hashed JS filenames match `dir C:\ProAI-prod\dist\assets`
   - User menu → **UI build** timestamp matches the `npm run build` you just ran
   - `pm2-status.bat` → all three apps online; none reference the deleted user path

`pm2-prod-deploy.bat` now refuses to deploy if the repo `nginx.conf` does not contain `C:/ProAI-prod/dist`, and warns if the **active** nginx config (`nginx -T`) doesn't either — so future deploys can't silently regress to a profile tree.

---

## 5. Lovable / other hosts

Publishing via Lovable (“Share → Publish”) targets **Lovable’s** hosting, not your internal nginx `proai` host. Treat them as separate release targets.
