// Minimal Express server to proxy Groq API calls
// Load .env from this backend folder
try {
  require("dotenv").config({ path: __dirname + "/.env" });
} catch {}
const express = require("express");
// node-fetch v3 is ESM-only; use dynamic import in CJS
const fetch = (...args) => import("node-fetch").then(({ default: f }) => f(...args));

const app = express();
app.use(express.json());

// CORS (simple) for local development - place BEFORE routes
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const PORT = process.env.PORT || 8787;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!GROQ_API_KEY) {
  console.warn("[backend] WARN: GROQ_API_KEY is not set. Requests will fail.");
}

app.post("/api/hook", async (req, res) => {
  try {
    const userHint = (req.body && req.body.hint) || ""; // e.g. "Tema: <keyword>"
    let keyword = String(userHint || "").trim();
    const prefix = "Tema:";
    if (keyword.toLowerCase().startsWith(prefix.toLowerCase())) {
      keyword = keyword.slice(prefix.length).trim();
    }

    const body = {
      model: "meta-llama/llama-4-maverick-17b-128e-instruct",
      messages: [
        {
          role: "user",
          content:
            "Kamu ahli Copywriting dan Marketing. buatkan hook konten tiktok yang emosional dan clickbait tentang kata kunci. Jumlahnya 1 kalimat pendek. Maksimal 10 kata",
        },
        { role: "user", content: keyword || "umum" },
      ],
      temperature: 0.51,
      max_completion_tokens: 20,
      top_p: 1,
      stream: false,
      stop: null,
    };

    const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const text = await resp.text();
      return res.status(502).json({ error: "upstream_error", detail: text });
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return res.status(500).json({ error: "no_content" });
    }
    return res.json({ hook: content });
  } catch (err) {
    console.error("/api/hook error", err);
    return res.status(500).json({ error: "internal_error" });
  }
});

// GET /api/hook removed; use POST /api/hook instead




// Status endpoint to verify backend and upstream
app.get("/api/status", async (req, res) => {
  const status = {
    ok: true,
    backend: "up",
    groqApiKey: Boolean(GROQ_API_KEY),
    model: "meta-llama/llama-4-maverick-17b-128e-instruct",
  };

  if (!GROQ_API_KEY) {
    status.ok = false;
    return res.status(200).json(status);
  }

  try {
    const pingBody = {
      model: "meta-llama/llama-4-maverick-17b-128e-instruct",
      messages: [{ role: "user", content: "ping" }],
      max_completion_tokens: 5,
      temperature: 0,
      stream: false,
    };
    const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify(pingBody),
    });
    status.upstream = resp.ok ? "reachable" : "error";
    status.ok = resp.ok;
    if (!resp.ok) {
      status.detail = await resp.text();
    }
  } catch (e) {
    status.upstream = "exception";
    status.ok = false;
    status.detail = String(e);
  }

  return res.status(200).json(status);
});

app.listen(PORT, () => {
  console.log(`[backend] listening on http://localhost:${PORT}`);
});
