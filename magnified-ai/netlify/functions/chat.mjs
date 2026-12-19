// MAGNIFIED AI chat backend (Netlify Function). API keys stay in Netlify environment variables.
// Env vars: PROVIDER ("gemini" or "groq", default gemini), GEMINI_API_KEY or GROQ_API_KEY, optional MODEL.
const PROVIDERS = {
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_API_KEY", model: "gemini-3.5-flash-lite", engine: "a Google Gemini model" },
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "openai/gpt-oss-120b", engine: "an open model hosted by Groq" }
};
const LIMIT = { max: 30, windowMs: 10 * 60 * 1000 }; // per visitor, best effort (resets when the function restarts)
const hits = new Map();

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
function limited(id) {
  const now = Date.now();
  const recent = (hits.get(id) || []).filter((t) => now - t < LIMIT.windowMs);
  if (recent.length >= LIMIT.max) { hits.set(id, recent); return true; }
  recent.push(now); hits.set(id, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const name = (process.env.PROVIDER || "gemini").toLowerCase();
  const p = PROVIDERS[name];
  if (!p) return json({ error: "The server is misconfigured (PROVIDER)." }, 500);
  const key = process.env[p.key];
  if (!key) return json({ error: "The server is missing its AI key." }, 500);

  const id = context?.ip || req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (limited(id)) return json({ error: "You’re sending messages too quickly. Please wait a few minutes and try again." }, 429);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  const clean = msgs
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  if (!clean.length || clean[clean.length - 1].role !== "user") return json({ error: "No message to answer." }, 400);
  if (clean.reduce((n, m) => n + m.content.length, 0) > 30000) return json({ error: "The conversation is too long. Start a new chat." }, 400);

  const system = "You are MAGNIFIED AI, a helpful, concise assistant. MAGNIFIED AI was created by Piyush Nayak. If asked who created or built you, say Piyush Nayak. If asked what technology powers you, say you run on " + p.engine + ". Use Markdown when it helps, and put code in fenced code blocks with a language name.";

  let upstream;
  try {
    upstream = await fetch(p.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ model: process.env.MODEL || p.model, stream: true, messages: [{ role: "system", content: system }, ...clean] })
    });
  } catch {
    return json({ error: "Couldn’t reach the AI provider." }, 502);
  }
  if (!upstream.ok) {
    const status = upstream.status;
    console.error("AI provider error", status, (await upstream.text()).slice(0, 300));
    return json({ error: status === 429 ? "The AI is busy right now (daily or per-minute limit reached). Try again later." : "The AI provider returned an error (" + status + ")." }, 502);
  }

  const enc = new TextEncoder(), dec = new TextDecoder();
  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body.getReader();
      let buf = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop();
          for (const line of lines) {
            const l = line.trim();
            if (!l.startsWith("data:")) continue;
            const d = l.slice(5).trim();
            if (!d || d === "[DONE]") continue;
            try { const t = JSON.parse(d).choices?.[0]?.delta?.content; if (t) controller.enqueue(enc.encode(t)); } catch { /* skip partial line */ }
          }
        }
      } catch {
        controller.enqueue(enc.encode("\n\n[The connection was interrupted.]"));
      }
      controller.close();
    }
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
};

export const config = { path: "/chat" };
