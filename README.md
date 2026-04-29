# ProWiki (Extracted From ProAI)

This repository is a standalone extraction of the ProWiki feature from the original `proai` codebase.

It currently includes:
- ProWiki frontend route (`/prowiki`) with chat UI
- RAG backend under `api/` (including `/api/rag/*` endpoints)
- Existing utility/config files copied from the source repo

## Local Development

### Backend
```bash
cd api
pip install -r requirements.txt
python main.py
```

### Frontend
```bash
npm install
npm run dev
```

Frontend defaults to `http://localhost:8080` and proxies `/api` requests to `http://localhost:8000`.

## Notes

- This extraction is intentionally conservative: code was copied first, then the frontend was reduced to ProWiki-only routing.
- You can continue pruning unrelated files/components after this baseline extraction.
