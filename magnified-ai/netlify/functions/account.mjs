// MAGNIFIED AI account storage (Netlify Function). Signed-in people (Netlify Identity) keep their chats in Netlify Database
// and their attachments and generated images in Netlify Blobs, so everything appears on all their devices.
// Limits per person: 200 chats and 100 MB in total.
import { getDatabase } from "@netlify/database";
import { LIMITS, json, currentUser, sameOrigin, usage, saveFile, removeFiles, fileStore, fileKey, fileResponse, fullMsg, isBanned, suspended, bytesLimit, track, forgetActivity, utcDay } from "../lib/account.mjs";

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const THUMB_URL = /^\/api\/files\/[a-f0-9]{32}\/thumb$/;
const THUMB_DATA = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

// Keeps only the message fields the page uses, so stored chats stay small and safe to show again.
function cleanMessages(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(-500).map((m) => {
    if (!m || typeof m !== "object") return null;
    const o = { role: m.role === "user" ? "user" : "ai", text: str(m.text, 400000) };
    if (m.err === true) o.err = true;
    if (m.stopped === true) o.stopped = true;
    if (m.web === true) o.web = true;
    if (Array.isArray(m.src)) o.src = m.src.slice(0, 8).filter((x) => x && typeof x.url === "string" && /^https?:\/\//.test(x.url)).map((x) => ({ title: str(x.title, 200), url: str(x.url, 600) }));
    if (Array.isArray(m.att) && o.role === "user") o.att = m.att.slice(0, 12).filter((a) => a && typeof a === "object").map((a) => {
      const x = { kind: ["image", "pdf", "text"].includes(a.kind) ? a.kind : "text", name: str(a.name, 200) || "file", size: Number.isFinite(a.size) ? a.size : 0 };
      if (a.trunc === true) x.trunc = true;
      if (typeof a.file === "string" && /^[a-f0-9]{32}$/.test(a.file)) x.file = a.file;
      if (typeof a.thumb === "string" && (THUMB_URL.test(a.thumb) || (a.thumb.length <= LIMITS.thumbChars && THUMB_DATA.test(a.thumb)))) x.thumb = a.thumb;
      return x;
    });
    return o;
  }).filter(Boolean);
}
const row = (r) => ({ id: r.id, title: r.title, voice: r.voice, renamed: r.renamed, titled: r.titled, ts: new Date(r.updated_at).getTime(), msgs: r.messages });

export default async (req, context) => {
  const user = await currentUser();
  if (!user) return json({ error: "Sign in to use your saved chats.", code: "signed_out" }, 401);
  if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "This request wasn’t allowed." }, 403);
  let db;
  try { db = getDatabase(); } catch (e) { console.error("Database unavailable", e.message); return json({ error: "Your saved chats are temporarily unavailable." }, 503); }
  try { if (await isBanned(db, user)) return suspended(); }
  catch (e) { console.error("Ban check failed", e.cause?.message || e.message); return json({ error: "Your saved chats are temporarily unavailable." }, 503); }
  const owner = user.id, maxBytes = bytesLimit(user), url = new URL(req.url), parts = url.pathname.replace(/\/+$/, "").split("/").slice(2); // ["convs", id] | ["files", id, "thumb"] | ["account"]
  const [area, id, extra] = parts;
  if (id !== undefined && !ID.test(id)) return json({ error: "Not found." }, 404);

  try {
    if (area === "account") {
      if (req.method === "GET") return json({ usage: await usage(db, owner, maxBytes) });
      if (req.method === "DELETE") { // "Delete all my data"
        const files = await db.sql`DELETE FROM files WHERE owner = ${owner} RETURNING id, has_thumb`;
        await db.sql`DELETE FROM conversations WHERE owner = ${owner}`;
        await db.sql`DELETE FROM anime_list WHERE owner = ${owner}`;
        await db.sql`DELETE FROM anime_progress WHERE owner = ${owner}`;
        await forgetActivity(db, owner, true);
        await removeFiles(owner, files);
        return json({ ok: true });
      }
    }

    if (area === "convs") {
      if (!id && req.method === "GET") { // the page asks for this whenever someone opens it or comes back to it
        await track(context, db, owner);
        const rows = await db.sql`SELECT id, title, voice, renamed, titled, messages, updated_at FROM conversations WHERE owner = ${owner} ORDER BY updated_at DESC LIMIT ${LIMITS.chats}`;
        return json({ convs: rows.map(row), usage: await usage(db, owner, maxBytes) });
      }
      if (id && req.method === "PUT") {
        let b; try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
        const msgs = cleanMessages(b && b.msgs);
        if (!msgs) return json({ error: "Invalid request." }, 400);
        const body = JSON.stringify(msgs), bytes = body.length;
        if (bytes > LIMITS.convBytes) return json({ error: "This chat is too long to save. Start a new chat.", code: "chat_too_big" }, 413);
        const [have] = await db.sql`SELECT bytes FROM conversations WHERE owner = ${owner} AND id = ${id}`;
        const u = await usage(db, owner, maxBytes);
        if (!have && u.chats >= LIMITS.chats) return json({ error: `Your account already has ${LIMITS.chats} saved chats, the most it can keep. Delete old chats to save new ones.`, code: "chat_limit" }, 409);
        if (u.bytes - (have ? have.bytes : 0) + bytes > maxBytes) return json({ error: fullMsg(maxBytes), code: "storage_full" }, 413);
        const ts = Number.isFinite(b.ts) ? new Date(Math.min(b.ts, Date.now() + 60000)) : new Date();
        const title = str(b.title, 120).trim() || "New chat";
        await db.sql`INSERT INTO conversations (owner, id, title, voice, renamed, titled, messages, bytes, updated_at)
          VALUES (${owner}, ${id}, ${title}, ${b.voice === true}, ${b.renamed === true}, ${b.titled === true}, ${body}::jsonb, ${bytes}, ${ts})
          ON CONFLICT (owner, id) DO UPDATE SET title = EXCLUDED.title, voice = EXCLUDED.voice, renamed = EXCLUDED.renamed, titled = EXCLUDED.titled,
            messages = EXCLUDED.messages, bytes = EXCLUDED.bytes, updated_at = EXCLUDED.updated_at`;
        // a chat moved in from the browser, or only renamed, keeps its older time and doesn't count as used today
        await track(context, db, owner, { id, isNew: !have, used: utcDay(ts) >= utcDay() || Date.now() - ts < 600000 });
        // attachments of messages that were edited away are no longer needed
        const keep = JSON.stringify(msgs.flatMap((m) => (m.att || []).map((x) => x.file).filter(Boolean)));
        const unused = await db.sql`DELETE FROM files WHERE owner = ${owner} AND conversation = ${id} AND kind = 'attachment'
          AND id NOT IN (SELECT jsonb_array_elements_text(${keep}::jsonb)) RETURNING id, has_thumb`;
        if (unused.length) await removeFiles(owner, unused);
        return json({ ok: true });
      }
      if (id && req.method === "DELETE") {
        await db.sql`DELETE FROM conversations WHERE owner = ${owner} AND id = ${id}`;
        const files = await db.sql`DELETE FROM files WHERE owner = ${owner} AND conversation = ${id} AND kind = 'attachment' RETURNING id, has_thumb`;
        await removeFiles(owner, files);
        return json({ ok: true });
      }
    }

    if (area === "files") {
      if (!id && req.method === "GET") { // saved generated images, newest first
        const rows = await db.sql`SELECT id, prompt, style, created_at FROM files WHERE owner = ${owner} AND kind = 'image' ORDER BY created_at DESC LIMIT 200`;
        return json({ images: rows.map((r) => ({ id: r.id, prompt: r.prompt || "", style: r.style || "", ts: new Date(r.created_at).getTime() })), usage: await usage(db, owner, maxBytes) });
      }
      if (!id && req.method === "POST") { // a chat attachment, or a generated image made before signing in
        let b; try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
        const kind = b && b.kind === "image" ? "image" : "attachment";
        const fid = await saveFile(db, owner, { kind, data: b.data, thumb: b.thumb, name: b.name, conversation: b.conversation, prompt: b.prompt, style: b.style }, maxBytes);
        const [r] = await db.sql`SELECT has_thumb FROM files WHERE owner = ${owner} AND id = ${fid}`;
        return json({ id: fid, url: `/api/files/${fid}`, thumb: r && r.has_thumb ? `/api/files/${fid}/thumb` : null, usage: await usage(db, owner, maxBytes) });
      }
      if (id && req.method === "GET") {
        if (extra && extra !== "thumb") return json({ error: "Not found." }, 404);
        const [r] = await db.sql`SELECT has_thumb FROM files WHERE owner = ${owner} AND id = ${id}`;
        if (!r || (extra && !r.has_thumb)) return json({ error: "That file isn’t available any more." }, 404);
        const v = await fileStore().get(fileKey(owner, id, !!extra));
        if (v == null) return json({ error: "That file isn’t available any more." }, 404);
        return fileResponse(v, url.searchParams.get("raw") === "1");
      }
      if (id && !extra && req.method === "DELETE") {
        const files = await db.sql`DELETE FROM files WHERE owner = ${owner} AND id = ${id} RETURNING id, has_thumb`;
        await removeFiles(owner, files);
        return json({ ok: true });
      }
    }
  } catch (e) {
    if (e.status) return json({ error: e.message, code: e.code }, e.status);
    console.error("Account storage error", e.cause?.message || e.message);
    return json({ error: "Your saved chats are temporarily unavailable. Try again." }, 503);
  }
  return json({ error: "Not found." }, 404);
};

export const config = { path: ["/api/account", "/api/convs", "/api/convs/:id", "/api/files", "/api/files/:id", "/api/files/:id/thumb"] };
