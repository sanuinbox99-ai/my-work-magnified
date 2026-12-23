// MAGNIFIED AI admin page data (Netlify Function). Only accounts with the "admin" role in Netlify Identity get an answer.
// It returns counts only (users, chats, storage, daily usage) and never the content of anyone's chats or files.
import { admin } from "@netlify/identity";
import { getDatabase } from "@netlify/database";
import { LIMITS, json, currentUser, sameOrigin, removeFiles, bytesLimit, forgetActivity, utcDay, KEEP_DAYS } from "../lib/account.mjs";

const isAdmin = (u) => !!u && Array.isArray(u.roles) && u.roles.includes("admin");

async function allUsers() {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const list = await admin.listUsers({ page, perPage: 500 });
    out.push(...list);
    if (list.length < 500) break;
  }
  return out;
}

export default async (req) => {
  const me = await currentUser();
  if (!me) return json({ error: "Sign in to open the admin page.", code: "signed_out" }, 401);
  if (!isAdmin(me)) return json({ error: "This page is only for the site’s admin.", code: "not_admin" }, 403);
  let db;
  try { db = getDatabase(); } catch (e) { console.error("Database unavailable", e.message); return json({ error: "The admin data is temporarily unavailable." }, 503); }

  const parts = new URL(req.url).pathname.replace(/\/+$/, "").split("/").slice(3); // ["users", id] or ["users", id, "ban"]
  try {
    if (parts[0] === "users" && parts[2] === "ban" && (req.method === "POST" || req.method === "DELETE")) {
      if (!sameOrigin(req)) return json({ error: "This request wasn’t allowed." }, 403);
      const id = parts[1];
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Not found." }, 404);
      if (req.method === "DELETE") { await db.sql`DELETE FROM bans WHERE user_id = ${id}`; return json({ ok: true }); } // unban: everything works again
      if (id === me.id) return json({ error: "You can’t ban your own admin account." }, 400);
      let b = {}; try { b = await req.json(); } catch { /* no reason given */ }
      const reason = typeof b.reason === "string" ? b.reason.replace(/\s+/g, " ").trim().slice(0, 200) : "";
      let email = "";
      try { email = (await admin.getUser(id)).email || ""; } catch { return json({ error: "That account wasn’t found." }, 404); }
      await db.sql`INSERT INTO bans (user_id, email, reason, banned_by) VALUES (${id}, ${email}, ${reason || null}, ${me.id})
        ON CONFLICT (user_id) DO UPDATE SET reason = EXCLUDED.reason, banned_by = EXCLUDED.banned_by, banned_at = now()`;
      return json({ ok: true });
    }
    if (req.method === "DELETE" && parts[0] === "users" && parts[1]) { // remove an account together with everything it saved
      if (!sameOrigin(req)) return json({ error: "This request wasn’t allowed." }, 403);
      const id = parts[1];
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Not found." }, 404);
      if (id === me.id) return json({ error: "You can’t delete your own admin account here." }, 400);
      const files = await db.sql`DELETE FROM files WHERE owner = ${id} RETURNING id, has_thumb`;
      await db.sql`DELETE FROM conversations WHERE owner = ${id}`;
      await db.sql`DELETE FROM anime_list WHERE owner = ${id}`;
      await db.sql`DELETE FROM anime_progress WHERE owner = ${id}`;
      await forgetActivity(db, id);
      await removeFiles(id, files);
      await admin.deleteUser(id); // a ban (if any) is kept, so that email is still refused everywhere if it signs up again
      return json({ ok: true });
    }
    if (req.method !== "GET" || parts.length) return json({ error: "Not found." }, 404);

    const today = utcDay();
    const [users, chatRows, fileRows, seenRows, daily, banRows] = await Promise.all([
      allUsers(),
      db.sql`SELECT owner, COUNT(*)::int AS chats, COALESCE(SUM(bytes), 0)::bigint AS bytes, MAX(updated_at) AS last FROM conversations GROUP BY owner`,
      db.sql`SELECT owner, COUNT(*) FILTER (WHERE kind = 'image')::int AS images, COALESCE(SUM(bytes), 0)::bigint AS bytes FROM files GROUP BY owner`,
      db.sql`SELECT owner, MAX(last_seen) AS last FROM daily_users GROUP BY owner`,
      db.sql`SELECT to_char(d, 'YYYY-MM-DD') AS day,
          (SELECT COUNT(*) FROM daily_users WHERE day = d::date)::int AS active_users,
          (SELECT COUNT(*) FROM daily_chats WHERE day = d::date AND is_new)::int AS new_chats,
          (SELECT COUNT(*) FROM daily_chats WHERE day = d::date AND used)::int AS active_chats,
          (SELECT COALESCE(SUM(count), 0) FROM image_usage WHERE day = d::date)::int AS images,
          (SELECT COALESCE(SUM(count), 0) FROM search_usage WHERE day = d::date)::int AS searches
        FROM generate_series(${today}::date - ${KEEP_DAYS - 1}::int, ${today}::date, interval '1 day') AS d ORDER BY d`,
      db.sql`SELECT user_id, email, reason, banned_at FROM bans ORDER BY banned_at DESC`
    ]);
    const bans = new Map(banRows.map((r) => [r.user_id, r]));

    const chats = new Map(chatRows.map((r) => [r.owner, r])), files = new Map(fileRows.map((r) => [r.owner, r]));
    const seen = new Map(seenRows.map((r) => [r.owner, r.last])), weekAgo = Date.now() - 7 * 864e5;
    const list = users.map((u) => {
      const c = chats.get(u.id), f = files.get(u.id), bytes = Number(c ? c.bytes : 0) + Number(f ? f.bytes : 0);
      const ban = bans.get(u.id), signIn = ban && new Date(u.lastSignInAt) > new Date(ban.banned_at) ? null : u.lastSignInAt; // a refused sign-in isn't activity
      const lastActive = [seen.get(u.id), signIn, c && c.last].filter(Boolean).map((x) => new Date(x).getTime()).sort((a, b) => b - a)[0] || null;
      return {
        id: u.id, email: u.email || "", name: u.name || "", provider: u.provider || "email", admin: isAdmin(u),
        created: u.createdAt ? new Date(u.createdAt).getTime() : null, lastActive,
        chats: c ? c.chats : 0, images: f ? f.images : 0, bytes,
        banned: bans.has(u.id), banReason: bans.has(u.id) ? bans.get(u.id).reason || "" : "",
        nearLimit: (c ? c.chats : 0) >= LIMITS.chats * 0.8 || bytes >= bytesLimit(u) * 0.8
      };
    }).sort((a, b) => (b.created || 0) - (a.created || 0));

    return json({
      totals: {
        users: list.length,
        newThisWeek: list.filter((u) => u.created && u.created >= weekAgo).length,
        activeToday: daily[daily.length - 1].active_users,
        chats: list.reduce((n, u) => n + u.chats, 0),
        images: list.reduce((n, u) => n + u.images, 0),
        bytes: list.reduce((n, u) => n + u.bytes, 0),
        nearLimit: list.filter((u) => u.nearLimit).length,
        banned: banRows.length
      },
      bans: banRows.map((r) => ({ id: r.user_id, email: r.email, reason: r.reason || "", at: new Date(r.banned_at).getTime(), deleted: !users.some((u) => u.id === r.user_id) })),
      days: daily.map((r) => ({ day: r.day, newChats: r.new_chats, activeChats: r.active_chats, activeUsers: r.active_users, images: r.images, searches: r.searches })),
      users: list,
      limits: { chats: LIMITS.chats, bytes: LIMITS.bytes },
      me: me.id
    });
  } catch (e) {
    console.error("Admin data error", e.cause?.message || e.message);
    return json({ error: "The admin data couldn’t be loaded. Try again." }, 503);
  }
};

export const config = { path: ["/api/admin", "/api/admin/users/:id", "/api/admin/users/:id/ban"] };
