# Hook Generator Backend (Groq)

Small Express server that generates short TikTok hooks via Groq API and returns them to the Canva App frontend.

- Base URL: `http://localhost:8787`
- Endpoints:
  - `POST /api/hook` → body `{ "hint": "Tema: <keyword>" }` → returns `{ "hook": "..." }`
  - `GET /api/status` → health + upstream reachability

## Requirements
- Node.js (v18+ recommended)
- Env file: `.env`
  - `GROQ_API_KEY=YOUR_KEY`
  - `PORT=8787` (optional)

## Run (dev)
1) Install root deps once at repo root: `npm install`
2) Create `.env` in this folder with `GROQ_API_KEY`
3) Start server:
   - `node examples/yukdiorder/hook_generator/backend/server.cjs`
4) Verify:
   - `curl http://localhost:8787/api/status`

## API Usage
- Generate hook (uses keyword from frontend hint):
```
curl -s -X POST http://localhost:8787/api/hook \
  -H "Content-Type: application/json" \
  -d '{"hint":"Tema: cara mengingat Allah"}'
```
Response:
```
{"hook":"..."}
```

## Notes
- Do not commit `.env` (see `.gitignore`).
- Frontend calls `POST /api/hook` and replaces selected text with the returned hook.
- The server uses Groq model `meta-llama/llama-4-maverick-17b-128e-instruct` with a concise prompt and tight token limit for speed.

## Git (subtree) push only backend
If you want to push only this backend to its own repo:
```
# from repo root
git subtree split --prefix=examples/yukdiorder/hook_generator/backend -b backend-split
git push https://github.com/naingood/hook-generator-backend.git backend-split:main
```

