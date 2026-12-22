// MAGNIFIED AI "Natural voice" (Netlify Function): turns a short piece of an answer into speech with
// Cloudflare Workers AI (Deepgram Aura-1, English). Env vars: CF_ACCOUNT_ID, CF_API_TOKEN (same as image generation).
// It shares Cloudflare's free daily allowance with image generation, so the page falls back to the device voice
// when this fails. Pieces are short and each visitor is rate limited to keep that allowance for everyone.
import { getDatabase } from "@netlify/database";
import { currentUser, isBanned, suspended, signinRequired, track } from "../lib/account.mjs";
const MODEL = "@cf/deepgram/aura-1";
const SPEAKERS = ["asteria", "luna", "stella", "athena", "hera", "orion", "arcas", "perseus", "angus", "orpheus", "helios", "zeus"];
const MAX_CHARS = 600;
const LIMIT = { max: 60, windowMs: 10 * 60 * 1000 }; // per visitor, best effort (resets when the function restarts)
const hits = new Map();
const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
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
  const account = process.env.CF_ACCOUNT_ID, token = process.env.CF_API_TOKEN;
  if (!account || !token) return json({ error: "The natural voice isn’t set up on the server.", code: "setup" }, 500);

  // the voice assistant is for signed-in accounts only; banned accounts are refused
  const user = await currentUser();
  if (!user) return signinRequired("the voice assistant");
  try { if (await isBanned(getDatabase(), user)) return suspended(); }
  catch (e) { console.error("Ban check failed", e.cause?.message || e.message); return json({ error: "The natural voice is temporarily unavailable.", code: "upstream" }, 503); }
  const id = context?.ip || req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (limited(id)) return json({ error: "The natural voice is being used too quickly. Your device voice is used for now.", code: "busy" }, 429);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const text = String(body.text || "").replace(/\s+/g, " ").trim();
  if (!text) return json({ error: "Nothing to say." }, 400);
  if (text.length > MAX_CHARS) return json({ error: "That piece of text is too long to speak." }, 400);
  const speaker = SPEAKERS.includes(body.speaker) ? body.speaker : "asteria";
  await track(context, getDatabase(), user.id);

  let r;
  try {
    r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ text, speaker, encoding: "mp3" })
    });
  } catch (e) {
    console.error("Couldn’t reach Cloudflare", e.message);
    return json({ error: "Couldn’t reach the natural voice service.", code: "network" }, 502);
  }

  const type = r.headers.get("content-type") || "";
  if (r.ok && !type.includes("json")) {
    const audio = await r.arrayBuffer();
    if (audio.byteLength > 100) return new Response(audio, { headers: { "Content-Type": type.startsWith("audio/") ? type : "audio/mpeg", "Cache-Control": "no-store" } });
  }
  const d = await r.json().catch(() => ({}));
  const b64 = d && d.result && (typeof d.result.audio === "string" ? d.result.audio : null);
  if (r.ok && b64) return new Response(Buffer.from(b64, "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });

  const msg = JSON.stringify(d && (d.errors || d)).slice(0, 400);
  console.error("Cloudflare Workers AI speech error", r.status, msg);
  if (/neuron|allocation|quota|daily/i.test(msg) || r.status === 429) return json({ error: "The natural voice has used up today’s free allowance, so your device voice is used until midnight UTC.", code: "allowance" }, 429);
  if (r.status === 401 || r.status === 403 || /auth/i.test(msg)) return json({ error: "The natural voice service rejected the site’s Cloudflare details.", code: "auth" }, 502);
  return json({ error: "The natural voice service returned an error (" + r.status + ").", code: "upstream" }, 502);
};

export const config = { path: "/speak" };
