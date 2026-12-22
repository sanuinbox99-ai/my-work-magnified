// Shared helpers for MAGNIFIED AI accounts: who is signed in (Netlify Identity), storage limits, and files in Netlify Blobs.
import { randomUUID } from "node:crypto";
import { getUser, verifyRequestOrigin } from "@netlify/identity";
import { getStore } from "@netlify/blobs";

export const LIMITS = { chats: 200, bytes: 100 * 1024 * 1024, convBytes: 2 * 1024 * 1024, fileChars: 6 * 1024 * 1024, thumbChars: 160 * 1024 };
// The site's admin (the "admin" role in Netlify Identity, which only the owner can set) gets 1 GB instead of 100 MB.
export const ADMIN_BYTES = 1024 * 1024 * 1024;
export const isAdmin = (u) => !!u && Array.isArray(u.roles) && u.roles.includes("admin");
export const bytesLimit = (u) => (isAdmin(u) ? ADMIN_BYTES : LIMITS.bytes);
const sizeText = (n) => (n >= ADMIN_BYTES ? n / ADMIN_BYTES + " GB" : n / 1048576 + " MB");
export const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
// Strong consistency, so a file can be shown straight after it is uploaded.
export const fileStore = () => getStore({ name: "account-files", consistency: "strong" });
export const fileKey = (owner, id, thumb) => `${owner}/${id}${thumb ? ".thumb" : ""}`;
export const newId = () => randomUUID().replace(/-/g, "");
const DATA_URL = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]+=*)$/;

export async function currentUser() {
  try { const u = await getUser(); return u && u.id ? u : null; } catch (e) { console.error("Identity lookup failed", e.message); return null; }
}
// Cookie-authenticated changes must come from this site's own pages.
export function sameOrigin(req) {
  try { verifyRequestOrigin(req); return true; } catch { return false; }
}
export async function usage(db, owner, maxBytes = LIMITS.bytes) {
  const [r] = await db.sql`SELECT
    (SELECT COUNT(*) FROM conversations WHERE owner = ${owner})::int AS chats,
    ((SELECT COALESCE(SUM(bytes), 0) FROM conversations WHERE owner = ${owner}) + (SELECT COALESCE(SUM(bytes), 0) FROM files WHERE owner = ${owner}))::bigint AS bytes`;
  return { chats: r.chats, bytes: Number(r.bytes), limits: { chats: LIMITS.chats, bytes: maxBytes } };
}
export const fullMsg = (maxBytes = LIMITS.bytes) => `Your account’s storage is full (${sizeText(maxBytes)}). Delete old chats or images to make room.`;

// Saves a file (a data URL or text) and its optional thumbnail. Returns the new id, or throws an error with a status.
export async function saveFile(db, owner, { kind, data, thumb, name, conversation, prompt, style }, maxBytes = LIMITS.bytes) {
  if (typeof data !== "string" || !data || data.length > LIMITS.fileChars) throw Object.assign(new Error("That file is too large to save."), { status: 413 });
  if (thumb != null && (typeof thumb !== "string" || thumb.length > LIMITS.thumbChars || !DATA_URL.test(thumb))) thumb = null;
  if (kind === "image" && !DATA_URL.test(data)) throw Object.assign(new Error("That image couldn’t be saved."), { status: 400 });
  const bytes = data.length + (thumb ? thumb.length : 0);
  const u = await usage(db, owner);
  if (u.bytes + bytes > maxBytes) throw Object.assign(new Error(fullMsg(maxBytes)), { status: 413, code: "storage_full" });
  const id = newId(), store = fileStore();
  await store.set(fileKey(owner, id), data);
  if (thumb) await store.set(fileKey(owner, id, true), thumb);
  await db.sql`INSERT INTO files (owner, id, kind, name, conversation, prompt, style, has_thumb, bytes)
    VALUES (${owner}, ${id}, ${kind}, ${name ? String(name).slice(0, 200) : null}, ${conversation ? String(conversation).slice(0, 80) : null},
            ${prompt ? String(prompt).slice(0, 1500) : null}, ${style ? String(style).slice(0, 40) : null}, ${!!thumb}, ${bytes})`;
  return id;
}
export async function removeFiles(owner, rows) {
  const store = fileStore();
  await Promise.all(rows.flatMap((r) => [store.delete(fileKey(owner, r.id)), r.has_thumb ? store.delete(fileKey(owner, r.id, true)) : null].filter(Boolean)))
    .catch((e) => console.error("Couldn’t delete some files", e.message));
}
// Turns a stored data URL into a normal response (so it works as an <img> source and as a download).
export function fileResponse(value, raw) {
  const m = !raw && DATA_URL.exec(value);
  const headers = { "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" };
  if (m) return new Response(Buffer.from(m[2], "base64"), { headers: { ...headers, "Content-Type": m[1] } });
  return new Response(value, { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
}

// ===== bans: checked on the server for every request from a signed-in account =====
// A banned person can still finish signing in, but every request is refused and the app signs them out straight away.
export const suspendedMsg = "This account has been suspended, so it can’t be used on MAGNIFIED AI.";
export const suspended = () => json({ error: suspendedMsg, code: "suspended" }, 403);
export const signinRequired = (what) => json({ error: `Sign in to use ${what}. It’s free.`, code: "signin_required" }, 401);
export async function isBanned(db, user) {
  if (!user) return false;
  const email = String(user.email || "").toLowerCase();
  const rows = await db.sql`SELECT 1 FROM bans WHERE user_id = ${user.id} OR (${email} <> '' AND lower(email) = ${email}) LIMIT 1`;
  return rows.length > 0;
}

// ===== daily activity for the admin page (days are UTC) =====
export const KEEP_DAYS = 14; // days shown on the admin page; daily counts are kept at least this long
export const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
// Notes that a signed-in person used the site today and, when a chat was saved, whether that chat is new or was used today.
// Runs after the answer is sent where possible, and never makes a request fail.
export async function track(context, db, owner, chat) {
  const job = record(db, owner, chat).catch((e) => console.error("Couldn’t record activity", e.cause?.message || e.message));
  if (context && typeof context.waitUntil === "function") context.waitUntil(job); else await job;
}
async function record(db, owner, chat) {
  const day = utcDay();
  await db.sql`INSERT INTO daily_users (day, owner) VALUES (${day}::date, ${owner})
    ON CONFLICT (day, owner) DO UPDATE SET last_seen = now() WHERE daily_users.last_seen < now() - interval '1 minute'`;
  if (chat && (chat.isNew || chat.used)) await db.sql`INSERT INTO daily_chats (day, owner, chat, is_new, used) VALUES (${day}::date, ${owner}, ${chat.id}, ${!!chat.isNew}, ${!!chat.used})
    ON CONFLICT (day, owner, chat) DO UPDATE SET is_new = daily_chats.is_new OR EXCLUDED.is_new, used = daily_chats.used OR EXCLUDED.used`;
  if (Math.random() < 0.02) await pruneActivity(db, day);
}
// Old days are removed, except each person's latest one, which "Last active" still needs.
export async function pruneActivity(db, day = utcDay()) {
  await db.sql`DELETE FROM daily_chats WHERE day < ${day}::date - ${KEEP_DAYS}::int`;
  await db.sql`DELETE FROM daily_users d WHERE d.day < ${day}::date - ${KEEP_DAYS}::int
    AND (d.owner LIKE 'deleted:%' OR EXISTS (SELECT 1 FROM daily_users n WHERE n.owner = d.owner AND n.day > d.day))`;
}
// Keeps the daily totals but cuts the link to the person. When only the saved data is deleted, the account still exists,
// so today's visit keeps its id: otherwise the same person would be counted twice today.
export async function forgetActivity(db, owner, keepToday) {
  const gone = "deleted:" + newId();
  await db.sql`UPDATE daily_chats SET owner = ${gone} WHERE owner = ${owner}`;
  await db.sql`UPDATE daily_users SET owner = ${gone} WHERE owner = ${owner} AND (${!keepToday}::boolean OR day < ${utcDay()}::date)`;
}
