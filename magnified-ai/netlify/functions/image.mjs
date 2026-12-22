// MAGNIFIED AI image generation (Netlify Function) using Cloudflare Workers AI, FLUX.1 schnell.
// Env vars: CF_ACCOUNT_ID, CF_API_TOKEN (Workers AI permission). Keys stay on the server.
// Each person (identified by a hash of their IP address) can make DAILY_LIMIT images per UTC day.
import { createHash } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { currentUser, saveFile, isBanned, suspended, signinRequired, bytesLimit, track, KEEP_DAYS } from "../lib/account.mjs";

const DAILY_LIMIT = 50;
const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const STYLES = {
  Photoreal: "photorealistic, natural lighting, sharp focus, highly detailed photograph",
  Illustration: "digital illustration, clean lines, vibrant colours, artstation style",
  "3D render": "3D render, octane render, soft studio lighting, high detail",
  Anime: "anime style, cel shading, detailed anime artwork"
};

const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const today = () => new Date().toISOString().slice(0, 10);
const visitorId = (req, context) => {
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  return createHash("sha256").update("magnified-image:" + ip).digest("hex").slice(0, 32);
};

async function used(db, visitor) {
  const [row] = await db.sql`SELECT count FROM image_usage WHERE visitor = ${visitor} AND day = ${today()}`;
  return row ? row.count : 0;
}
// Atomically takes one image from today's allowance. Returns the new count, or null when the limit is reached.
async function reserve(db, visitor) {
  const rows = await db.sql`
    INSERT INTO image_usage (visitor, day, count) VALUES (${visitor}, ${today()}, 1)
    ON CONFLICT (visitor, day) DO UPDATE SET count = image_usage.count + 1
    WHERE image_usage.count < ${DAILY_LIMIT}
    RETURNING count`;
  return rows.length ? rows[0].count : null;
}
async function refund(db, visitor) {
  try { await db.sql`UPDATE image_usage SET count = count - 1 WHERE visitor = ${visitor} AND day = ${today()} AND count > 0`; }
  catch (e) { console.error("Couldn’t refund image count", e.message); }
}

export default async (req, context) => {
  let db;
  try { db = getDatabase(); } catch (e) { console.error("Database unavailable", e.message); return json({ error: "Image generation is temporarily unavailable. Try again later." }, 503); }
  const visitor = visitorId(req, context);
  // image generation is for signed-in accounts only; banned accounts are refused
  const user = await currentUser();
  if (!user) return signinRequired("image generation");
  try { if (await isBanned(db, user)) return suspended(); }
  catch (e) { console.error("Ban check failed", e.cause?.message || e.message); return json({ error: "Image generation is temporarily unavailable. Try again later." }, 503); }

  if (req.method === "GET") {
    try { return json({ limit: DAILY_LIMIT, remaining: Math.max(0, DAILY_LIMIT - (await used(db, visitor))) }); }
    catch (e) { console.error("Usage lookup failed", e.cause?.message || e.message); return json({ error: "Couldn’t check your daily image allowance." }, 503); }
  }
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const account = process.env.CF_ACCOUNT_ID, token = process.env.CF_API_TOKEN;
  if (!account || !token) return json({ error: "Image generation isn’t set up yet (the Cloudflare details are missing on the server)." }, 500);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const prompt = String(body.prompt || "").trim();
  if (!prompt) return json({ error: "Describe the image you want first." }, 400);
  if (prompt.length > 1500) return json({ error: "That description is too long. Keep it under 1,500 characters." }, 400);
  const style = STYLES[body.style] ? body.style : "Photoreal";

  let count;
  try { count = await reserve(db, visitor); }
  catch (e) { console.error("Usage update failed", e.cause?.message || e.message); return json({ error: "Image generation is temporarily unavailable. Try again later." }, 503); }
  if (count === null) return json({ error: `You’ve used all ${DAILY_LIMIT} of today’s images. Your allowance resets at midnight UTC.`, remaining: 0 }, 429);

  await track(context, db, user.id);

  let r, d;
  try {
    r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${MODEL}`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: `${prompt}. ${STYLES[style]}`, steps: 6 })
    });
    d = await r.json().catch(() => ({}));
  } catch (e) {
    console.error("Couldn’t reach Cloudflare", e.message);
    await refund(db, visitor);
    return json({ error: "Couldn’t reach the image service. Check your connection and try again." }, 502);
  }

  const image = d && d.result && d.result.image;
  if (!r.ok || !image) {
    await refund(db, visitor);
    const msg = JSON.stringify(d && (d.errors || d)).slice(0, 400);
    console.error("Cloudflare Workers AI error", r.status, msg);
    let error = "The image service returned an error (" + r.status + "). Try again.";
    if (/neuron|allocation|quota|daily/i.test(msg) || r.status === 429) error = "The site’s free image allowance for today has run out. Try again after midnight UTC.";
    else if (r.status === 401 || r.status === 403 || /auth/i.test(msg)) error = "The image service rejected the site’s Cloudflare details. The site owner needs to check the account ID and API token.";
    else if (/nsfw|safety|flagged/i.test(msg)) error = "That prompt was blocked by the image service’s safety filter. Try describing it differently.";
    return json({ error }, 502);
  }

  if (Math.random() < 0.02) { try { await db.sql`DELETE FROM image_usage WHERE day < ${today()}::date - ${KEEP_DAYS}::int`; } catch { /* cleanup is best effort */ } }
  // Signed-in people keep their images in their account (Netlify Blobs), so they appear on all their devices.
  let saved = null, saveError = null;
  {
    try { const id = await saveFile(db, user.id, { kind: "image", data: "data:image/jpeg;base64," + image, prompt, style }, bytesLimit(user)); saved = { id, url: `/api/files/${id}` }; }
    catch (e) { if (!e.status) console.error("Couldn’t save image to account", e.cause?.message || e.message); saveError = e.status ? e.message : "The image couldn’t be saved to your account, so download it to keep it."; }
  }
  return json({ images: ["data:image/jpeg;base64," + image], style, remaining: Math.max(0, DAILY_LIMIT - count), limit: DAILY_LIMIT, saved, saveError });
};

export const config = { path: "/image" };
