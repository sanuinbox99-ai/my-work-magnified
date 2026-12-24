// Games > Famobi: every game in Famobi's public feed, newest first, kept by the CDN for an hour.
// Anyone may use the feed, pictures and links. Playing inside another site has to be switched on by Famobi for that site, so
// `here` says whether they have done it: their own game page tells us. Until then the games open on Famobi in a new tab.
const AFFILIATE = ""; // if Famobi gives this site an Affiliate ID (it looks like A-ABC12 and isn't secret), it goes here
const NOT = /poker|blackjack|casino|gambl|\bslots?\b|\bkiss|\bsex|love ?test|crime family/i; // no gambling or adult themes: children use the site
const PROBE = ["shadow-fight-2", "cut-the-rope"];
const text = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
const page = (s) => `https://play.famobi.com/${s}${AFFILIATE ? "/" + AFFILIATE : ""}`;

// Asks for a game page as this site would. Only a clear yes on every page counts.
async function unlocked(origin) {
  try {
    const all = await Promise.all(PROBE.map(async (s) => {
      const r = await fetch(page(s), { headers: { Referer: origin + "/" }, signal: AbortSignal.timeout(6000) }), t = r.ok ? await r.text() : "";
      return /"dfp_available"\s*:\s*true/.test(t) && /preventIFrame\s*=\s*"0"/.test(t);
    }));
    return all.every(Boolean);
  } catch { return false; }
}

export default async (req) => {
  try {
    const [r, here] = await Promise.all([fetch("https://api.famobi.com/feed", { signal: AbortSignal.timeout(8000) }), unlocked(new URL(req.url).origin)]);
    if (!r.ok) throw new Error("feed " + r.status);
    const seen = new Set(), games = [];
    for (const g of (await r.json()).games || []) {
      const id = String(g.package_id || ""), t = text(g.name, 80), i = String(g.thumb || ""), about = text(g.description, 240);
      if (!/^[a-z0-9-]{1,80}$/.test(id) || !t || seen.has(id) || NOT.test(t + " " + about) || !i.startsWith("https://img.cdn.famobi.com/")) continue;
      seen.add(id); games.push({ s: id, t, i, q: String(g.thumb_180 || i), k: (g.categories || []).map((c) => text(c, 40)), a: about, d: text(g.date, 10) });
    }
    if (games.length < 50) throw new Error("feed too short: " + games.length);
    games.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
    return Response.json({ here, aid: AFFILIATE, games }, { headers: { "Cache-Control": "public, max-age=600", "Netlify-CDN-Cache-Control": "public, durable, max-age=3600, stale-while-revalidate=604800" } });
  } catch (e) {
    console.error("famobi", e.message);
    return Response.json({ error: "Famobi’s list isn’t available right now." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
};
export const config = { path: "/api/famobi", method: "GET" };
