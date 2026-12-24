// Entertainment > Anime (Netlify Function): the catalogue for the visitor's country, one show with its episodes,
// My List and watch progress for signed-in people, and the admin's review list.
import { getDatabase } from "@netlify/database";
import { json, currentUser, sameOrigin, isBanned, suspended, isAdmin } from "../lib/account.mjs";
import { CHANNELS, LANGS, RULES } from "../lib/anime-parse.mjs";
import { requestSync } from "../lib/anime-sync.mjs";
import { PICKS, PICK, whereFor, groupArt, details } from "../lib/anime-sources.mjs";
import { GROUPS, IDS } from "../lib/anime-ids.mjs";

const SHOW = /^[a-z0-9-]{2,90}$/, VIDEO = /^[A-Za-z0-9_-]{11}$/, ITEM = /^(?:\d{1,3}-\d{1,4}(?:\.5)?|[A-Za-z0-9_-]{11})$/;
const cached = (body) => Response.json(body, { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600", Vary: "Cookie" } }); // Vary: signing out also ends the browser's copy
// where a show's poster is: a block number, -1 when AniList doesn't have the show, nothing for shows newer than the list of ids
const block = (id) => { const x = IDS.get(id); return x && (x.al ? x.group : -1); };
const num = (x) => (x === null ? null : Number(x));
const country = (context) => { const c = String(context?.geo?.country?.code || "").toUpperCase(); return /^[A-Z]{2}$/.test(c) ? c : ""; };
// The rules that let this country watch. An unknown country only gets videos without limits.
async function regionsFor(db, c) {
  const rows = await db.sql`SELECT id FROM anime_regions WHERE (allowed IS NULL OR ${c} = ANY(allowed)) AND (blocked IS NULL OR (${c} <> '' AND NOT ${c} = ANY(blocked)))`;
  return rows.map((r) => r.id);
}

async function catalogue(db, req, context) {
  const [sync] = await db.sql`SELECT state, finished_at, failed_at, error, rules, finished_at < now() - interval '26 hours' AS late, finished_at < now() - interval '29 days' AS old FROM anime_sync WHERE id = 1`;
  const changed = !!sync.finished_at && sync.rules !== RULES;
  if (!sync.finished_at || sync.late || changed) { // no list yet, the daily update was missed, or a deploy brought new channels
    const start = requestSync(db, new URL(req.url).origin, false, changed);
    if (sync.finished_at && context?.waitUntil) context.waitUntil(start); else await start;
  }
  if (!sync.finished_at || sync.old) { // YouTube's details may not be kept longer than 30 days without a refresh
    const [now] = await db.sql`SELECT state, error FROM anime_sync WHERE id = 1`;
    return json({ status: now.state === "idle" ? "failed" : "preparing" });
  }
  const c = country(context), regions = await regionsFor(db, c), R = JSON.stringify(regions);
  const [shows, fresh] = await Promise.all([
    db.sql`WITH v AS (SELECT * FROM anime_videos WHERE region IN (SELECT jsonb_array_elements_text(${R}::jsonb)::int)),
      agg AS (SELECT show_id, array_agg(DISTINCT lang) AS langs, COUNT(DISTINCT (season, episode)) FILTER (WHERE kind = 'episode')::int AS eps,
          COUNT(DISTINCT season) FILTER (WHERE kind = 'episode')::int AS seasons, COUNT(*) FILTER (WHERE kind = 'full')::int AS fulls,
          MAX(views) AS views, MAX(published) AS latest, COALESCE(SUM(views / (EXTRACT(EPOCH FROM now() - published) / 86400 + 2)) FILTER (WHERE published > now() - interval '45 days'), 0)::int AS trend
        FROM v GROUP BY show_id),
      art AS (SELECT DISTINCT ON (show_id) show_id, id FROM v ORDER BY show_id, (kind = 'full') DESC, (lang <> 'zh-sub') DESC, (kind = 'episode') DESC, season, episode, published)
      SELECT s.id, s.title, s.title_zh, s.tags, s.featured, LEFT(s.story, 260) AS story, agg.*, art.id AS art FROM anime_shows s JOIN agg ON agg.show_id = s.id JOIN art ON art.show_id = s.id WHERE s.active`,
    // newest episodes: one card per show and language group, so one busy show doesn't fill the row
    db.sql`SELECT * FROM (SELECT DISTINCT ON (show_id) show_id, id, season, episode, lang, published FROM anime_videos
        WHERE kind = 'episode' AND lang <> 'zh-sub' AND published > now() - interval '60 days' AND region IN (SELECT jsonb_array_elements_text(${R}::jsonb)::int)
        ORDER BY show_id, published::date DESC, (lang = 'hi-dub') DESC, published DESC) x ORDER BY published DESC LIMIT 30`
  ]);
  return (changed ? json : cached)({
    status: "ready", updating: changed || undefined, country: c, picks: PICKS.map((p) => ({ id: p.id, t: p.title, g: p.tags, w: whereFor(p, c), x: block(p.id), m: p.more || undefined })), updated: new Date(sync.finished_at).getTime(), langs: LANGS,
    shows: shows.map((s) => ({ id: s.id, x: block(s.id), t: s.title, z: s.title_zh || undefined, g: s.tags, f: s.featured ?? undefined, s: s.story || undefined, l: s.langs, e: s.eps, n: s.seasons, u: s.fulls || undefined, v: Number(s.views), d: new Date(s.latest).getTime(), r: s.trend, a: s.art })),
    fresh: fresh.map((x) => ({ id: x.show_id, v: x.id, s: x.season, e: num(x.episode), l: x.lang, d: new Date(x.published).getTime() }))
  });
}

// Posters, ratings and stories from AniList, kept for a while on Netlify's CDN. When AniList doesn't answer, the page simply works without them.
const shared = (body, secs) => Response.json(body, { headers: { "Cache-Control": "public, max-age=3600", "Netlify-CDN-Cache-Control": `public, durable, max-age=${secs}, stale-while-revalidate=86400`, "Netlify-Vary": "query=none" } });
async function fromAniList(work, secs) {
  try { return shared(await work(), secs); } catch (e) { console.error("AniList unavailable", e.message); return json({ found: false, where: {} }); }
}
async function info(db, id) {
  const [s] = PICK.has(id) ? [PICK.get(id)] : await db.sql`SELECT title FROM anime_shows WHERE id = ${id}`;
  return s ? fromAniList(() => details(id, s.title), 259200) : json({ error: "This anime isn’t in the list." }, 404);
}

async function show(db, context, id) {
  const pick = PICK.get(id), where = pick ? whereFor(pick, country(context)) : {};
  const [s] = await db.sql`SELECT id, title, title_zh, story, tags FROM anime_shows WHERE id = ${id}`;
  if (!s && pick) return cached({ id, title: pick.title, zh: "", story: "", tags: pick.tags, channels: {}, where, videos: [] }); // not on the channels at all
  if (!s) return json({ error: "This anime isn’t in the list." }, 404);
  const R = JSON.stringify(await regionsFor(db, country(context)));
  const rows = await db.sql`SELECT id, channel, kind, season, episode, episode_end, running, part, lang, label, secs, published, embeddable FROM anime_videos
    WHERE show_id = ${id} AND region IN (SELECT jsonb_array_elements_text(${R}::jsonb)::int) ORDER BY season, episode, part, published`;
  return cached({
    id: s.id, title: s.title, zh: s.title_zh, story: s.story, tags: s.tags, where,
    channels: Object.fromEntries(Object.entries(CHANNELS).map(([k, c]) => [k, { name: c.name, handle: c.handle, rank: c.rank }])),
    videos: rows.map((r) => ({ v: r.id, c: r.channel, k: r.kind, s: r.season, e: num(r.episode), to: num(r.episode_end) ?? undefined, r: num(r.running) ?? undefined, p: r.part ?? undefined, l: r.lang, n: r.label || undefined, d: r.secs, at: new Date(r.published).getTime(), x: r.embeddable ? undefined : 1 }))
  });
}

/* ===== signed-in people ===== */
const cleanItems = (list) => (Array.isArray(list) ? list : []).slice(0, 300).filter((p) => p && SHOW.test(p.show) && ITEM.test(p.item)).map((p) => {
  const int = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x)) || 0));
  return { show: p.show, item: p.item, lang: LANGS[p.lang] ? p.lang : "", position: int(p.position, 200000), duration: int(p.duration, 200000), done: p.done === true, at: new Date(Math.min(Number(p.at) || Date.now(), Date.now())).toISOString() };
});
async function mine(db, user) {
  const [list, progress] = await Promise.all([
    db.sql`SELECT show_id, added_at FROM anime_list WHERE owner = ${user.id} ORDER BY added_at DESC LIMIT 500`,
    db.sql`SELECT show_id, item, lang, position, duration, done, updated_at FROM anime_progress WHERE owner = ${user.id} ORDER BY updated_at DESC LIMIT 2000`
  ]);
  return { user: { name: user.name || user.email || "", admin: isAdmin(user) }, list: list.map((r) => ({ show: r.show_id, at: new Date(r.added_at).getTime() })),
    progress: progress.map((r) => ({ show: r.show_id, item: r.item, lang: r.lang, position: r.position, duration: r.duration, done: r.done, at: new Date(r.updated_at).getTime() })) };
}
async function saveProgress(db, owner, items) {
  // the same episode twice in one request would make the insert fail: the newest one counts
  const rows = [...new Map(items.sort((a, b) => (a.at < b.at ? -1 : 1)).map((p) => [p.show + " " + p.item, p])).values()];
  if (rows.length) await db.sql`INSERT INTO anime_progress (owner, show_id, item, lang, position, duration, done, updated_at)
    SELECT ${owner}, show, item, lang, position, duration, done, at FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS x(show text, item text, lang text, position int, duration int, done boolean, at timestamptz)
    ON CONFLICT (owner, show_id, item) DO UPDATE SET lang = EXCLUDED.lang, position = EXCLUDED.position, duration = EXCLUDED.duration, done = EXCLUDED.done, updated_at = EXCLUDED.updated_at
      WHERE EXCLUDED.updated_at >= anime_progress.updated_at`;
}
async function addToList(db, owner, ids) {
  const [{ n }] = await db.sql`SELECT COUNT(*)::int AS n FROM anime_list WHERE owner = ${owner}`;
  const ok = ids.filter((x) => typeof x === "string" && SHOW.test(x)).slice(0, Math.max(0, 500 - n));
  if (ok.length) await db.sql`INSERT INTO anime_list (owner, show_id) SELECT ${owner}, x FROM jsonb_array_elements_text(${JSON.stringify(ok)}::jsonb) AS x
    WHERE x IN (SELECT id FROM anime_shows) OR x IN (SELECT jsonb_array_elements_text(${JSON.stringify([...PICK.keys()])}::jsonb)) ON CONFLICT DO NOTHING`;
}

/* ===== admin ===== */
async function adminArea(db, req, parts) {
  if (req.method === "GET" && !parts.length) {
    const [[sync], review, decided] = await Promise.all([
      db.sql`SELECT state, finished_at, failed_at, error, videos, shows FROM anime_sync WHERE id = 1`,
      db.sql`SELECT r.id, r.channel, r.title, r.secs FROM anime_review r WHERE NOT EXISTS (SELECT 1 FROM anime_overrides o WHERE o.id = r.id) ORDER BY r.published DESC LIMIT 300`,
      db.sql`SELECT id, action, show_title, season, episode, lang, title FROM anime_overrides ORDER BY created_at DESC LIMIT 300`
    ]);
    return json({ sync: { state: sync.state, finished: sync.finished_at && new Date(sync.finished_at).getTime(), failed: sync.failed_at && new Date(sync.failed_at).getTime(), error: sync.error, videos: sync.videos, shows: sync.shows },
      review: review.map((r) => ({ id: r.id, channel: CHANNELS[r.channel]?.name || "", title: r.title, secs: r.secs })), decided: decided.map((r) => ({ ...r, episode: num(r.episode) })), langs: LANGS });
  }
  if (req.method === "POST" && parts[0] === "sync") return json({ started: await requestSync(db, new URL(req.url).origin, true) });
  if (parts[0] === "video" && VIDEO.test(parts[1] || "")) {
    const id = parts[1];
    if (req.method === "DELETE") { await db.sql`DELETE FROM anime_overrides WHERE id = ${id}`; return json({ ok: true }); }
    if (req.method === "PUT") {
      let b; try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
      const place = b.action === "place", title = String(b.title || "").slice(0, 200), show = String(b.show || "").replace(/\s+/g, " ").trim().slice(0, 200);
      if (!place && b.action !== "hide") return json({ error: "Invalid request." }, 400);
      if (place && show.length < 2) return json({ error: "Type the anime’s name first." }, 400);
      const n = (x, max) => (x === "" || x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Math.max(0, Math.min(max, Number(x))));
      const season = n(b.season, 99), episode = n(b.episode, 9999);
      await db.sql`INSERT INTO anime_overrides (id, action, show_title, season, episode, lang, title) VALUES (${id}, ${b.action}, ${place ? show : null}, ${place && season !== null ? Math.round(season) : null}, ${place ? episode : null}, ${place && LANGS[b.lang] ? b.lang : place ? "en-sub" : null}, ${title})
        ON CONFLICT (id) DO UPDATE SET action = EXCLUDED.action, show_title = EXCLUDED.show_title, season = EXCLUDED.season, episode = EXCLUDED.episode, lang = EXCLUDED.lang, created_at = now()`;
      if (!place) await db.sql`DELETE FROM anime_videos WHERE id = ${id}`; // hidden straight away; a placed video appears with the next update
      return json({ ok: true });
    }
  }
  return json({ error: "Not found." }, 404);
}

export default async (req, context) => {
  let db;
  try { db = getDatabase(); } catch (e) { console.error("Database unavailable", e.message); return json({ error: "The anime list is temporarily unavailable." }, 503); }
  const parts = new URL(req.url).pathname.replace(/\/+$/, "").split("/").slice(3); // after /api/anime
  try {
    // posters and AniList's public details are open, so Netlify's CDN can share them; everything else needs an account
    if (req.method === "GET" && parts[0] === "art" && /^\d{1,3}$/.test(parts[1] || "") && GROUPS[+parts[1]]) return await fromAniList(() => groupArt(+parts[1]), 86400);
    if (req.method === "GET" && parts[0] === "info" && SHOW.test(parts[1] || "")) return await info(db, parts[1]);
    const user = await currentUser();
    if (!user) return parts[0] === "me" && req.method === "GET" ? json({ user: null }) : json({ error: "Sign in first.", code: "signed_out" }, 401);
    if (req.method !== "GET" && !sameOrigin(req)) return json({ error: "This request wasn’t allowed." }, 403);
    if (await isBanned(db, user)) return suspended();
    if (req.method === "GET" && !parts.length) return await catalogue(db, req, context);
    if (req.method === "GET" && parts[0] === "show" && SHOW.test(parts[1] || "")) return await show(db, context, parts[1]);
    if (parts[0] === "me" || parts[0] === "admin") {
      if (parts[0] === "admin") return isAdmin(user) ? await adminArea(db, req, parts.slice(1)) : json({ error: "This page is only for the site’s admin.", code: "not_admin" }, 403);
      if (req.method === "GET" && parts.length === 1) return json(await mine(db, user));
      if (parts[1] === "list" && SHOW.test(parts[2] || "")) {
        if (req.method === "PUT") await addToList(db, user.id, [parts[2]]);
        else if (req.method === "DELETE") await db.sql`DELETE FROM anime_list WHERE owner = ${user.id} AND show_id = ${parts[2]}`;
        else return json({ error: "Not found." }, 404);
        return json({ ok: true });
      }
      if (parts[1] === "progress" && req.method === "DELETE" && SHOW.test(parts[2] || "")) { await db.sql`DELETE FROM anime_progress WHERE owner = ${user.id} AND show_id = ${parts[2]}`; return json({ ok: true }); }
      if (parts[1] === "progress" && req.method === "POST") { // also carries a guest's list and progress into the account
        let b; try { b = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
        await saveProgress(db, user.id, cleanItems(b.items));
        if (Array.isArray(b.list) && b.list.length) await addToList(db, user.id, b.list);
        return json(b.reply ? await mine(db, user) : { ok: true });
      }
    }
  } catch (e) {
    console.error("Anime error", e.cause?.message || e.message);
    return json({ error: "The anime list is temporarily unavailable. Try again in a moment." }, 503);
  }
  return json({ error: "Not found." }, 404);
};

export const config = { path: ["/api/anime", "/api/anime/show/:id", "/api/anime/art/:n", "/api/anime/info/:id", "/api/anime/me", "/api/anime/me/list/:id", "/api/anime/me/progress", "/api/anime/me/progress/:id", "/api/anime/admin", "/api/anime/admin/sync", "/api/anime/admin/video/:id"] };
