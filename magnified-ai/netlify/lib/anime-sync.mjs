// The daily update of the anime catalogue: who may start it, and the update itself (YouTube Data API -> Netlify Database).
// One full update costs about 1,450 of the 10,000 free YouTube units per day.
import { createHash } from "node:crypto";
import { CHANNELS, RULES, buildCatalogue, seconds } from "./anime-parse.mjs";

// Asks for an update when one is due and nothing else is running. "force" (the admin's button) skips the 20-hour wait, and so does
// "changed" (a deploy brought new channels or rules), which still waits an hour after a failed update.
export async function requestSync(db, origin, force = false, changed = false) {
  const rows = await db.sql`UPDATE anime_sync SET state = 'requested', changed_at = now() WHERE id = 1 AND (
      (state = 'idle' AND (failed_at IS NULL OR ${force}::boolean OR failed_at < now() - interval '1 hour')
        AND (finished_at IS NULL OR finished_at < now() - (CASE WHEN ${force || changed}::boolean THEN interval '5 minutes' ELSE interval '20 hours' END)))
      OR (state = 'requested' AND changed_at < now() - interval '3 minutes') OR (state = 'running' AND changed_at < now() - interval '16 minutes'))
    RETURNING id`;
  if (!rows.length) return false;
  try {
    const r = await fetch(new URL("/.netlify/functions/anime-sync", origin), { method: "POST" });
    if (!r.ok) throw new Error("status " + r.status);
    return true;
  } catch (e) {
    console.error("Couldn’t start the anime update", e.message);
    await db.sql`UPDATE anime_sync SET state = 'idle', failed_at = now(), error = 'The update couldn’t be started.' WHERE id = 1 AND state = 'requested'`;
    return false;
  }
}

async function youtube(path, key) {
  for (let i = 0; ; i++) {
    let r, d;
    try { r = await fetch("https://www.googleapis.com/youtube/v3/" + path, { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(20000) }); d = await r.json(); }
    catch (e) { if (i >= 3) throw new Error("YouTube couldn’t be reached (" + e.message + ")."); }
    if (r && r.ok && d) return d;
    if (r && r.status < 500 && r.status !== 429) {
      const why = d?.error?.errors?.[0]?.reason || "";
      throw Object.assign(new Error(/quota/i.test(why) ? "Today’s free YouTube allowance is used up. It resets at midnight Pacific Time." : r.status === 400 || r.status === 403 ? "YouTube didn’t accept the site’s API key." : "YouTube returned an error (" + r.status + ")."), { reason: why });
    }
    if (i >= 3) throw new Error("YouTube returned an error (" + (r ? r.status : "no answer") + ").");
    await new Promise((s) => setTimeout(s, 700 * 2 ** i));
  }
}
async function pages(path, key) {
  const out = []; let token = "";
  do { const d = await youtube(path + (token ? "&pageToken=" + token : ""), key); out.push(...(d.items || [])); token = d.nextPageToken || ""; } while (token);
  return out;
}

export async function readChannels(key) {
  const ids = Object.keys(CHANNELS);
  const [lists, playlists] = await Promise.all([
    Promise.all(ids.map((id) => pages("playlistItems?part=contentDetails&maxResults=50&playlistId=UU" + id.slice(2), key))), // "UU…" = everything a channel uploaded
    Promise.all(ids.map((id) => pages("playlists?part=snippet&maxResults=50&channelId=" + id, key)))
  ]);
  lists.forEach((l, i) => { if (!l.length) throw new Error("YouTube returned no videos for " + CHANNELS[ids[i]].name + "."); });
  const videoIds = [...new Set(lists.flat().map((x) => x.contentDetails.videoId))], jobs = [], videos = [];
  for (let i = 0; i < videoIds.length; i += 50) jobs.push(videoIds.slice(i, i + 50));
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let job; (job = jobs.pop());) {
      const d = await youtube("videos?part=snippet,contentDetails,status,statistics&id=" + job.join(","), key);
      for (const v of d.items || []) videos.push({
        id: v.id, channel: v.snippet.channelId, title: v.snippet.title, description: v.snippet.description || "", secs: seconds(v.contentDetails.duration), published: v.snippet.publishedAt, views: Number(v.statistics?.viewCount || 0),
        allowed: v.contentDetails.regionRestriction?.allowed || null, blocked: v.contentDetails.regionRestriction?.blocked || null, embeddable: v.status.embeddable !== false, live: v.snippet.liveBroadcastContent
      });
    }
  }));
  return { videos: videos.filter((v) => CHANNELS[v.channel]), playlists: playlists.flat().map((p) => p.snippet.title) };
}

const slug = (title, key, taken) => {
  let s = title.normalize("NFKD").toLowerCase().replace(/[×✕]/g, "x").replace(/[\u0300-\u036f'’ʼ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "");
  if (s.length < 2 || /[\u3040-\u30ff\u3400-\u9fff]/.test(title)) s = (s.length > 1 ? s + "-" : "anime-") + createHash("sha256").update(key).digest("hex").slice(0, 8);
  const base = s; for (let n = 2; taken.has(s); n++) s = base + "-" + n;
  taken.add(s); return s;
};

// Replaces the catalogue in one transaction, so visitors never see a half-written one.
export async function saveCatalogue(db, { shows, review }) {
  const total = shows.reduce((n, s) => n + s.videos.length, 0);
  const known = await db.sql`SELECT id, key FROM anime_shows`, ids = new Map(known.map((r) => [r.key, r.id])), taken = new Set(known.map((r) => r.id));
  const [{ n: before }] = await db.sql`SELECT COUNT(*)::int AS n FROM anime_videos`;
  if (!total || total < before * 0.6) throw new Error(`YouTube’s answer looked incomplete (${total} videos, ${before} before), so the old list was kept.`);
  const rules = new Map(), regions = [], showRows = [], videoRows = [];
  for (const s of shows) {
    if (!ids.has(s.key)) ids.set(s.key, slug(s.title, s.key, taken));
    const id = ids.get(s.key);
    showRows.push({ id, key: s.key, title: s.title.slice(0, 200), title_zh: s.zh.slice(0, 200), story: s.story, tags: s.tags, featured: s.featured >= 0 ? s.featured : null });
    for (const v of s.videos) {
      const rule = JSON.stringify([v.allowed && [...v.allowed].sort(), v.blocked && [...v.blocked].sort()]);
      if (!rules.has(rule)) { rules.set(rule, rules.size + 1); regions.push({ id: rules.size, allowed: v.allowed, blocked: v.blocked }); }
      videoRows.push({ id: v.id, show_id: id, channel: v.channel, kind: v.kind, season: v.season, episode: v.ep, episode_end: v.epEnd, running: v.abs, part: v.part, lang: v.lang, label: String(v.label || "").slice(0, 160), secs: v.secs, published: v.published, views: v.views, region: rules.get(rule), embeddable: v.embeddable });
    }
  }
  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("UPDATE anime_shows SET active = false WHERE active");
    await client.query(`INSERT INTO anime_shows (id, key, title, title_zh, story, tags, featured, active)
      SELECT id, key, title, title_zh, story, tags, featured, true FROM jsonb_to_recordset($1::jsonb) AS x(id text, key text, title text, title_zh text, story text, tags text[], featured int)
      ON CONFLICT (key) DO UPDATE SET title = EXCLUDED.title, title_zh = EXCLUDED.title_zh, story = EXCLUDED.story, tags = EXCLUDED.tags, featured = EXCLUDED.featured, active = true`, [JSON.stringify(showRows)]);
    await client.query("DELETE FROM anime_videos"); await client.query("DELETE FROM anime_regions"); await client.query("DELETE FROM anime_review");
    await client.query("INSERT INTO anime_regions (id, allowed, blocked) SELECT id, allowed, blocked FROM jsonb_to_recordset($1::jsonb) AS x(id int, allowed text[], blocked text[])", [JSON.stringify(regions)]);
    for (let i = 0; i < videoRows.length; i += 3000) await client.query(`INSERT INTO anime_videos (id, show_id, channel, kind, season, episode, episode_end, running, part, lang, label, secs, published, views, region, embeddable)
      SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, show_id text, channel text, kind text, season int, episode numeric, episode_end numeric, running numeric, part int, lang text, label text, secs int, published timestamptz, views bigint, region int, embeddable boolean)`, [JSON.stringify(videoRows.slice(i, i + 3000))]);
    if (review.length) await client.query("INSERT INTO anime_review (id, channel, title, secs, published) SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(id text, channel text, title text, secs int, published timestamptz)", [JSON.stringify(review.map((v) => ({ id: v.id, channel: v.channel, title: v.title, secs: v.secs, published: v.published })))]);
    await client.query("UPDATE anime_sync SET state = 'idle', changed_at = now(), finished_at = now(), failed_at = NULL, error = '', videos = $1, shows = $2, rules = $3 WHERE id = 1", [videoRows.length, showRows.length, RULES]);
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
  return { videos: videoRows.length, shows: showRows.length };
}

export async function runSync(db, key) {
  // only one update at a time, and only when one was asked for: calling the function's address does nothing by itself
  const claimed = await db.sql`UPDATE anime_sync SET state = 'running', changed_at = now() WHERE id = 1 AND state = 'requested' RETURNING id`;
  if (!claimed.length) return;
  try {
    if (!key) throw new Error("The YouTube API key is missing on the server.");
    const { videos, playlists } = await readChannels(key);
    const o = await db.sql`SELECT id, action, show_title, season, episode, lang FROM anime_overrides`;
    const cat = buildCatalogue(videos, playlists, new Map(o.map((r) => [r.id, { action: r.action, show: r.show_title, season: r.season, episode: r.episode === null ? null : Number(r.episode), lang: r.lang }])));
    const n = await saveCatalogue(db, cat);
    console.log(`Anime updated: ${n.shows} shows, ${n.videos} videos, ${cat.review.length} to review`, cat.skipped);
  } catch (e) {
    console.error("Anime update failed", e.cause?.message || e.message);
    await db.sql`UPDATE anime_sync SET state = 'idle', changed_at = now(), failed_at = now(), error = ${/YouTube|incomplete/.test(e.message) ? e.message : "The update stopped because of a server error."} WHERE id = 1`;
  }
}
