// MAGNIFIED AI chat backend. Runs on Netlify; the API key stays in Netlify's environment variables.
// Env vars: PROVIDER ("gemini" or "groq", default gemini), GEMINI_API_KEY or GROQ_API_KEY, optional MODEL.
const PROVIDERS = {
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_API_KEY", model: "gemini-3.5-flash-lite" },
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "openai/gpt-oss-120b" }
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const p = PROVIDERS[(process.env.PROVIDER || "gemini").toLowerCase()];
  if (!p) return json({ error: "PROVIDER must be gemini or groq." }, 500);
  const key = process.env[p.key];
  if (!key) return json({ error: "Missing " + p.key + " in Netlify environment variables." }, 500);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  const clean = msgs
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
  if (!clean.length) return json({ error: "No messages." }, 400);

  try {
    const r = await fetch(p.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: process.env.MODEL || p.model,
        messages: [{ role: "system", content: "You are MAGNIFIED AI, a helpful, concise assistant. MAGNIFIED AI was created by Piyush Nayak. If asked who created or built you, say Piyush Nayak. If asked what technology powers you, say you run on a Google Gemini model." }, ...clean]
      })
    });
    if (!r.ok) { const t = (await r.text()).slice(0, 300); return json({ reply: "DEBUG provider error " + r.status + ": " + t }); }
    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) return json({ error: "The AI provider sent an empty reply." }, 502);
    return json({ reply });
  } catch {
    return json({ error: "Couldn't reach the AI provider." }, 502);
  }
};

export const config = { path: "/chat" };
