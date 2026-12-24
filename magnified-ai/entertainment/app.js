// MAGNIFIED Entertainment: anime home, browse, show pages, player and My List. Data comes from /api/anime.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const P = { exit: '<path d="M19 12H5M11 6l-6 6 6 6"/>', lock: '<rect x="5.500" y="11" width="13" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', fit: '<path d="M3 8V5h4M21 8V5h-4M3 16v3h4M21 16v3h-4"/><rect x="7.500" y="9" width="9" height="6" rx="1"/>', play: '<path d="M7 4.5v15l12-7.5z"/>', plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', list: '<path d="M6 4h12v16l-6-4-6 4z"/>', pause: '<path d="M8 5v14M16 5v14"/>', back: '<path d="M4 4v5h5"/><path d="M4.700 9A8.500 8.500 0 1 1 3.500 13"/><text x="12.300" y="15.300" text-anchor="middle" fill="currentColor" stroke="none" style="font:700 8px Sora,sans-serif">10</text>', fwd: '<path d="M20 4v5h-5"/><path d="M19.300 9A8.500 8.500 0 1 0 20.500 13"/><text x="11.700" y="15.300" text-anchor="middle" fill="currentColor" stroke="none" style="font:700 8px Sora,sans-serif">10</text>', prev: '<path d="M18 5v14l-10-7zM6 5v14"/>', next: '<path d="M6 5v14l10-7zM18 5v14"/>', vol: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>', gear: '<circle cx="12" cy="12" r="2.800"/><path d="M18.46 10.21L21.13 10.24L21.13 13.76L18.46 13.79L17.83 15.30L19.70 17.22L17.22 19.70L15.30 17.83L13.79 18.46L13.76 21.13L10.24 21.13L10.21 18.46L8.70 17.83L6.78 19.70L4.30 17.22L6.17 15.30L5.54 13.79L2.87 13.76L2.87 10.24L5.54 10.21L6.17 8.70L4.30 6.78L6.78 4.30L8.70 6.17L10.21 5.54L10.24 2.87L13.76 2.87L13.79 5.54L15.30 6.17L17.22 4.30L19.70 6.78L17.83 8.70z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', out: '<path d="M13 5h6v6M19 5l-8 8M10 6H5v13h13v-5"/>', ai: '<path d="M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.500L3.500 12 10 9.500z"/>' };
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><defs><linearGradient id="lg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse"><stop stop-color="#5b97ff"/><stop offset=".55" stop-color="#7b6cf8"/><stop offset="1" stop-color="#9b5cf6"/></linearGradient></defs><path d="M39.5 39.5 54 54" stroke="url(#lg)" stroke-width="8.5" stroke-linecap="round"/><circle cx="26" cy="26" r="18.5" fill="#10142f" stroke="url(#lg)" stroke-width="5"/><text x="26" y="32.2" text-anchor="middle" fill="#fff" style="font:700 16.5px Sora,system-ui,sans-serif;letter-spacing:.5px">AI</text></svg>';
const ROOT = "/entertainment", IDENTITY = "https://cdn.jsdelivr.net/npm/@netlify/identity@2.0.1/+esm";
const view = $("#view");
let C = null, byId = new Map(), me = null, player = null, tick = 0, heroT = 0, token = 0, ART = {};
const shows = new Map();

/* ===== saved in this browser; for signed-in people the account is the source ===== */
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be unavailable */ } };
const KEY = "magnified:anime";
let data = { list: [], progress: [], ...read(KEY, {}) };
let prefs = { auto: true, lang: "", yt: false, fit: "fit", ...read(KEY + ":prefs", {}) };
const keep = () => { if (!me) write(KEY, data); };
const inList = (id) => data.list.some((x) => x.show === id);
const progOf = (id, item) => data.progress.find((p) => p.show === id && p.item === item);
async function call(path, method = "GET", body, keepalive, again = true) {
  const r = await fetch("/api/anime" + path, { method, keepalive, headers: body ? { "Content-Type": "application/json" } : {}, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && again) { // the sign-in lasts an hour before it has to be renewed
    try { await (await import(IDENTITY)).refreshSession(); } catch { /* signed out */ }
    return call(path, method, body, keepalive, false);
  }
  if (r.status === 401) setTimeout(gate);
  if (!r.ok) throw Object.assign(new Error(d.error || "Something went wrong. Try again."), { status: r.status });
  return d;
}
// Entertainment is only for signed-in people. True when there is an account; its list and progress are loaded with it.
async function account() {
  let id, u; try { id = await import(IDENTITY); u = await id.getUser(); } catch { /* accounts unavailable */ }
  let d = await call("/me");
  if (!d.user && u) { try { await id.refreshSession(); } catch { /* signed out */ } d = await call("/me"); }
  if (!d.user) return false;
  if (data.list.length || data.progress.length) { // saved in this browser before signing in
    try { d = { ...d, ...(await call("/me/progress", "POST", { items: data.progress, list: data.list.map((x) => x.show), reply: true })) }; write(KEY, { list: [], progress: [] }); } catch { /* tried again next time */ }
  }
  me = d.user; data = { list: d.list, progress: d.progress }; return true;
}
function gate() {
  stop(); C = null; me = null; document.body.classList.add("gated"); bar(); document.title = "Sign in | MAGNIFIED Entertainment";
  view.innerHTML = `<section class="gate"><div class="wall" aria-hidden="true"></div><div class="door">${LOGO.replaceAll("lg", "lg2")}<h1>Sign in to watch</h1><p>Anime from official channels, in Hindi, Tamil, Telugu, English and more. It’s free, and the same account works in MAGNIFIED AI.</p>
    <div class="acts"><a class="btn pri" href="/#signin">Sign in</a><a class="btn" href="/#signup">Create an account</a></div><a class="link" href="/">Back to MAGNIFIED AI</a></div></section>`;
  fetch("/api/anime/art/0").then((r) => r.json()).then((a) => { const w = $(".wall"); if (w) w.innerHTML = Object.values(a).filter((x) => x?.p).slice(0, 24).map((x) => `<img src="${esc(x.p)}" alt="" decoding="async">`).join(""); }).catch(() => {});
}
function toast(t) { const e = document.createElement("div"); e.className = "toast"; e.textContent = t; $("#toasts").append(e); setTimeout(() => e.remove(), 3500); }

/* ===== shared pieces ===== */
// The channels print "HINDI DUB" or "#40" on their own pictures. YouTube also has plain frames from each video ("2" is the middle
// one), so those are used instead. Full-season videos already have clean artwork (full = true).
const thumb = (v, full, big) => `https://i.ytimg.com/vi/${v}/${big ? "maxres" : "mq"}${full ? "default" : "2"}.jpg`;
const img = (v, full, big) => `<img src="${thumb(v, full, big)}" data-v="${v}" ${big ? "" : `srcset="${thumb(v, full)} 320w, https://i.ytimg.com/vi/${v}/sd${full ? "default" : "2"}.jpg 640w" sizes="(max-width: 760px) 50vw, 290px" loading="lazy"`} alt="" decoding="async">`;
// YouTube answers with a tiny grey picture when a size doesn't exist: try the small frame, then the normal picture
const small = (e) => {
  const t = e.target; if (t.tagName !== "IMG" || !t.dataset.v || (e.type === "load" && t.naturalWidth > 120)) return;
  const n = (t.dataset.n = +(t.dataset.n || 0) + 1); if (n > 2) return;
  t.removeAttribute("srcset"); t.src = thumb(t.dataset.v, n === 2 || t.src.includes("default"));
};
document.addEventListener("load", small, true); document.addEventListener("error", small, true);
// Posters and wide art come from AniList a moment after the page, in blocks of 50 shows, and only when one is about to be seen.
// kind: p = poster, b = wide art. A show without a poster keeps a plain frame from its video.
const poster = (id, kind = "p", cls = "") => `<img data-pa="${id}" data-kind="${kind}" ${cls ? `class="${cls}"` : ""} alt="" decoding="async">`;
const framed = (s) => `<img class="soft" src="https://i.ytimg.com/vi/${s.a}/2.jpg" alt="">${img(s.a, !!s.u)}`;
const asked = new Set(); let queue = Promise.resolve();
function ask(id) { // fills ART[id]; false means there is no poster
  const s = byId.get(id), x = s?.x;
  if (!s || x === -1) { ART[id] = false; return applyArt(); }
  const key = x ?? id; if (asked.has(key)) return; asked.add(key);
  const got = (a) => { for (const y of byId.values()) if ((y.x ?? y.id) === key) ART[y.id] = a?.[y.id]?.p ? a[y.id] : false; applyArt(); };
  if (x !== undefined) call("/art/" + x).then(got, () => got());
  else queue = queue.then(() => call("/info/" + encodeURIComponent(id))).then((d) => got({ [id]: { p: d.poster, b: d.banner, s: d.score } }), () => got()); // a brand-new show, one at a time
}
const near = new IntersectionObserver((l) => {
  for (const { isIntersecting, target: e } of l) if (isIntersecting) { near.unobserve(e); e.dataset.near = 1; if (e.dataset.pa in ART) applyArt(); else ask(e.dataset.pa); }
}, { rootMargin: "500px 300px" });
function applyArt() {
  for (const e of $$("img[data-pa]:not([src])")) {
    if (!e.dataset.near) { near.observe(e); continue; }
    const a = ART[e.dataset.pa], s = byId.get(e.dataset.pa); if (a === undefined) continue;
    const u = a && (a[e.dataset.kind] || a.p);
    if (u) e.src = u; else if (s?.a) noPoster(e, s);
  }
  for (const e of $$("[data-score]:empty")) { const a = ART[e.dataset.score]; if (a?.s) e.textContent = a.s + "%"; }
}
function noPoster(e, s) { if (e.className === "back") e.src = thumb(s.a, !!s.u); else e.outerHTML = e.closest(".lens") ? img(s.a, !!s.u, true) : framed(s); }
document.addEventListener("error", (e) => { const t = e.target, s = t.dataset?.pa && byId.get(t.dataset.pa); if (s?.a && !t.dataset.failed) { t.dataset.failed = 1; noPoster(t, s); } }, true);
// the other places to watch, each opening on its own site
const SRC = { mx: ["MX Player", "Free with ads"], hs: ["JioHotstar", "May need a plan"], sl: ["SonyLIV", "May need a plan"], cr: ["Crunchyroll", "Subscription"], nf: ["Netflix", "Subscription"], pv: ["Prime Video", "Subscription"] };
const places = (w) => Object.keys(SRC).filter((k) => w?.[k]);
const placeNames = (w) => places(w).slice(0, 2).map((k) => SRC[k][0]).join(", ");
const url = (id) => `${ROOT}/anime/${id}`;
const watchUrl = (id, item, lang) => `${url(id)}/watch${item ? `?i=${encodeURIComponent(item)}${lang ? "&l=" + lang : ""}` : ""}`;
const badges = (l) => { const has = (x) => l.some((y) => y.endsWith(x)), h = l.includes("hi-dub"); return (h ? '<span class="tg dub">Hindi</span>' : "") + (has("sub") ? '<span class="tg">SUB</span>' : "") + (has("dub") ? '<span class="tg">DUB</span>' : ""); };
const count = (s) => (s.out ? "On " + placeNames(s.w) : (s.g || []).includes("Movies") ? "Full movie" : s.e ? `${s.e} episode${s.e > 1 ? "s" : ""}` : s.u ? "Full season videos" : "Films and specials");
const also = (l) => { const n = Object.entries({ "ta-dub": "Tamil", "te-dub": "Telugu", "bn-dub": "Bengali" }).filter(([k]) => l.includes(k)).map(([, v]) => v); return n.length ? `<span>${l.includes("hi-dub") ? "Also in " : "In "}${n.join(", ").replace(/, (\w+)$/, " and $1")}</span>` : ""; };
const card = (s) => `<a class="card tall" href="${url(s.id)}"><div class="pic">${poster(s.id)}</div><h3>${esc(s.t)}</h3><p><b data-score="${s.id}"></b><span>${count(s)}</span></p>${s.out ? "" : `<div class="bd">${badges(s.l)}</div>`}</a>`;
const tall = (s) => `<a class="card tall" href="${url(s.id)}"><div class="pic">${poster(s.id)}</div><h3>${esc(s.t)}</h3><p><b data-score="${s.id}"></b><span>${s.out || zhOnly(s) ? (places(s.w).length ? "On " + placeNames(s.w) : "Chinese subtitles") : "Watch here"}</span></p></a>`;
const row = (title, inner, more) => inner ? `<section class="row"><header><h2>${title}</h2>${more ? `<a href="${more}">See all</a>` : ""}<div class="arrows"><button data-move="-1" aria-label="Scroll back">${ic("left")}</button><button data-move="1" aria-label="Scroll forward">${ic("right")}</button></div></header><div class="rail">${inner}</div></section>` : "";
const note = (h, p, b = "") => `<div class="note">${LOGO.replaceAll("lg", "lg2")}<h2>${h}</h2><p>${p}</p>${b}</div>`;
const again = '<button class="btn" data-again>Try again</button>';
const zhOnly = (s) => s.l.length > 0 && s.l.every((l) => l.startsWith("zh"));
const listBtn = (id) => `<button class="btn" data-list="${id}">${inList(id) ? ic("check") + "In My List" : ic("plus") + "My List"}</button>`;
const epName = (s, e) => (e == null ? "Special" : `${s ? `S${s} ` : ""}Episode ${e}`);
const mins = (n) => (n >= 3600 ? `${Math.floor(n / 3600)}h ${Math.round((n % 3600) / 60)}m` : `${Math.max(1, Math.round(n / 60))} min`);

function bar() {
  const at = location.pathname.replace(/\/$/, ""), q = new URLSearchParams(location.search).get("q") || "";
  const L = [[ROOT, "home", "Home"], [ROOT + "/browse", "search", "Browse"], [ROOT + "/list", "list", "My List"]];
  $("#bar").innerHTML = `<a class="exit" href="/" aria-label="Back to MAGNIFIED AI" title="Back to MAGNIFIED AI">${ic("exit")}Back to AI</a><a class="logo" href="${ROOT}" aria-label="MAGNIFIED Entertainment home">${LOGO}<span>MAGNIFIED<small>Entertainment</small></span></a>
    <div class="tabs"><a class="on" href="${ROOT}">Anime</a><a href="${ROOT}/games">Games</a></div>
    <nav class="links">${L.slice(1).map(([h, , n]) => `<a href="${h}" class="${at === h ? "on" : ""}">${n}</a>`).join("")}</nav>
    <form class="find" role="search">${ic("search")}<input name="q" type="search" placeholder="Search anime" aria-label="Search anime" value="${esc(q)}"></form>
    <a class="who" href="${me ? "/" : "/#signin"}">${me ? `<i>${esc((me.name || "?")[0].toUpperCase())}</i>` : "Sign in"}</a>`;
  $("#dock").innerHTML = [...L, ["/", "exit", "Back to AI"]].map(([h, i, n]) => `<a href="${h}" class="${at === h ? "on" : ""}">${ic(i)}${n}</a>`).join("");
}

/* ===== pages ===== */
// The home page's "Just added" row, in order. Change it when new shows arrive.
const ADDED = ["mobile-suit-gundam-seed", "beyblade-x", "tougen-anki", "beyblade", "the-fable", "mobile-suit-gundam-seed-destiny", "beyblade-burst", "kill-blue", "cardfight-vanguard", "beyblade-v-force", "my-deer-friend-nokotan", "after-war-gundam-x", "mobile-suit-gundam-unicorn-re-0096", "beyblade-g-revolution", "under-ninja", "theres-no-freaking-way-ill-be-your-lover-unless", "cardfight-vanguard-overdress", "the-demon-sword-master-of-excalibur-academy", "your-forma", "tasokare-hotel"];
function home() {
  const main = C.shows.filter((s) => !s.out && !zhOnly(s));
  // Pokémon has far more views than the rest, so a row takes two of its series at most; Browse and search have them all
  const few = (l) => { let n = 0; return l.filter((s) => !s.id.startsWith("pokemon-") || ++n < 3).slice(0, 20); }, top = (f) => few([...main].sort(f));
  if (!main.length) return note("No anime for your country yet", "The official channels don’t offer these shows where you are.");
  const heroes = main.filter((s) => s.f != null).sort((a, b) => a.f - b.f).slice(0, 7), poke = byId.get("pokemon-indigo-league"); if (heroes.length && poke) heroes.splice(1, 0, poke);
  const H = heroes.length ? heroes : top((a, b) => b.v - a.v).slice(0, 5);
  const seen = new Set(), going = [...data.progress].sort((a, b) => b.at - a.at).filter((p) => byId.has(p.show) && !seen.has(p.show) && seen.add(p.show) && !p.done).slice(0, 15);
  const hindi = few(main.filter((s) => s.l.includes("hi-dub")).sort((a, b) => b.v - a.v));
  return `<section class="hero" aria-label="Featured anime">${H.map((s, i) => `<div class="slide ${i ? "" : "on"}" ${i ? "inert" : ""} data-art="${s.id}">${i ? "" : poster(s.id, "b", "back")}<div class="lens"><span>${i ? "" : poster(s.id)}</span></div>
      <div class="pitch"><h1>${esc(s.t)}</h1><div class="facts"><b>${count(s)}</b>${badges(s.l)}<span>${esc((s.g || []).slice(0, 3).join(", "))}</span></div>${s.s ? `<p class="say">${esc(s.s)}</p>` : ""}
      <div class="acts"><a class="btn pri" href="${watchUrl(s.id)}">${ic("play")}Watch Now</a><a class="btn" href="${url(s.id)}">Details</a></div></div></div>`).join("")}
      <div class="dots">${H.map((s, i) => `<button data-slide="${i}" class="${i ? "" : "on"}" aria-label="Show ${esc(s.t)}"><i></i></button>`).join("")}</div></section>`
    + row("Continue watching", going.map((p) => { const s = byId.get(p.show), m = /^(\d+)-([\d.]+)$/.exec(p.item); return `<div class="cont"><button class="off" data-forget="${s.id}" aria-label="Remove ${esc(s.t)}">${ic("x")}</button><a class="card" href="${watchUrl(s.id, p.item, p.lang)}"><div class="pic">${m ? img(s.a, !!s.u) : img(p.item)}<div class="prog"><i style="width:${p.duration ? Math.min(100, (p.position / p.duration) * 100) : 0}%"></i></div></div><h3>${esc(s.t)}</h3><p>${m ? epName(+m[1], +m[2]) : "Full video"}</p></a></div>`; }).join(""))
    + row("MAGNIFIED’s top picks", C.picks.filter((p) => !p.m).map((p) => byId.get(p.id)).filter(Boolean).map(tall).join(""))
    + row("Just added", ADDED.map((id) => byId.get(id)).filter((s) => s && !s.out && !zhOnly(s)).map(card).join(""))
    + row("Full movies", main.filter((s) => (s.g || []).includes("Movies")).sort((a, b) => b.v - a.v).map(card).join(""), `${ROOT}/browse?tag=Movies`)
    + row("Dragon Ball, Naruto and more on other sites", C.picks.filter((p) => p.m).map((p) => byId.get(p.id)).filter(Boolean).map(tall).join(""))
    + row("Newest episodes", C.fresh.filter((x) => byId.has(x.id)).map((x) => `<a class="card" href="${watchUrl(x.id, x.e == null ? x.v : x.s + "-" + x.e, x.l)}"><div class="pic">${img(x.v)}</div><h3>${esc(byId.get(x.id).t)}</h3><p>${epName(x.s, x.e)}</p><div class="bd"><span class="tg ${x.l === "hi-dub" ? "dub" : ""}">${esc(C.langs[x.l])}</span></div></a>`).join(""))
    + row("Trending", top((a, b) => b.r - a.r).slice(0, 10).map((s, i) => `<div class="rank"><b aria-hidden="true">${i + 1}</b>${card(s)}</div>`).join(""))
    + row("Hindi Dub", hindi.map(card).join(""), ROOT + "/browse?lang=hi-dub")
    + row("Popular", top((a, b) => b.v - a.v).map(card).join(""), ROOT + "/browse")
    + ["Isekai", "Action", "Romance"].map((g) => row(g, main.filter((s) => (s.g || []).includes(g)).sort((a, b) => b.v - a.v).slice(0, 20).map(card).join(""), `${ROOT}/browse?tag=${g}`)).join("");
}
function slide(n) {
  const all = $$(".slide"); if (!all.length) return;
  n = (n + all.length) % all.length;
  all.forEach((e, i) => { e.classList.toggle("on", i === n); e.inert = i !== n; });
  const e = all[n]; if (!$(".back", e)) { e.insertAdjacentHTML("afterbegin", poster(e.dataset.art, "b", "back")); $(".lens span", e).innerHTML = poster(e.dataset.art); applyArt(); }
  $$(".dots button").forEach((b, i) => b.classList.toggle("on", i === n));
}
const plain = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]+/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
let limit = 48;
function browse(qs) {
  const q = qs.get("q") || "", lang = qs.get("lang") || "", tag = qs.get("tag") || "", sort = qs.get("sort") || "popular", k = plain(q);
  let r = C.shows.filter((s) => (!k || plain(s.t).includes(k) || plain(s.z).includes(k)) && (!lang || s.l.includes(lang)) && (!tag || (s.g || []).includes(tag)) && (k || lang.startsWith("zh") || !zhOnly(s)));
  r.sort({ popular: (a, b) => b.v - a.v, newest: (a, b) => b.d - a.d, az: (a, b) => a.t.localeCompare(b.t) }[sort] || ((a, b) => b.v - a.v));
  const chip = (key, v, n, on) => `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" data-set="${key}" data-val="${esc(v)}">${esc(n)}</button>`;
  const langs = Object.entries(C.langs).filter(([l]) => C.shows.some((s) => s.l.includes(l))), tags = [...new Set(C.shows.flatMap((s) => s.g || []))].sort();
  return `<div class="page"><h1>${q ? `Results for “${esc(q)}”` : "Browse anime"}</h1><form class="find big" role="search">${ic("search")}<input name="q" type="search" placeholder="Search anime" aria-label="Search anime" value="${esc(q)}"></form>
    <div class="filters"><div class="chips">${chip("lang", "", "All languages", !lang)}${langs.map(([l, n]) => chip("lang", l, n, l === lang)).join("")}</div><div class="chips">${chip("tag", "", "All genres", !tag)}${tags.map((t) => chip("tag", t, t, t === tag)).join("")}</div>
    <div class="tools"><span>${r.length} anime</span><select data-sort aria-label="Sort by">${[["popular", "Most popular"], ["newest", "Recently updated"], ["az", "A to Z"]].map(([v, n]) => `<option value="${v}" ${v === sort ? "selected" : ""}>${n}</option>`).join("")}</select></div></div>
    ${r.length ? `<div class="grid">${r.slice(0, limit).map(card).join("")}</div>${r.length > limit ? '<div class="more"><button class="btn" data-more>Show more</button></div>' : ""}` : note("Nothing matches", "Try a shorter name or fewer filters.")}</div>`;
}
function myList() {
  const r = [...data.list].sort((a, b) => b.at - a.at).map((x) => byId.get(x.show)).filter(Boolean);
  return `<div class="page"><h1>My List</h1><p class="sub">${me ? "Saved to your account." : "Saved in this browser. Sign in to keep it on all your devices."}</p><br>${r.length ? `<div class="grid">${r.map(card).join("")}</div>` : note("Your list is empty", "Open an anime and choose My List to save it here.", `<a class="btn pri" href="${ROOT}/browse">Browse anime</a>`)}</div>`;
}

/* ===== one show: videos of the same episode (languages, channels) become one unit ===== */
async function load(id) {
  if (shows.has(id)) return shows.get(id);
  const d = await call("/show/" + encodeURIComponent(id)), m = new Map();
  for (const v of d.videos) {
    const key = v.k === "episode" && v.e != null && v.p == null ? `${v.s}-${v.e}` : v.v;
    if (!m.has(key)) m.set(key, { key, s: v.s, e: v.e, k: v.k, p: v.p, to: v.to, n: v.n, vids: [] });
    m.get(key).vids.push(v);
  }
  d.units = [...m.values()]; d.eps = d.units.filter((u) => u.k === "episode"); d.other = d.units.filter((u) => u.k !== "episode");
  d.where ||= {};
  d.langs = Object.keys(C.langs).filter((l) => d.videos.some((v) => v.l === l));
  shows.set(id, d); return d;
}
const order = () => [prefs.lang, ...(C.country === "IN" ? ["hi-dub", "en-sub", "en-dub"] : ["en-sub", "en-dub", "hi-dub"])];
function choose(d, u, lang) {
  const o = [lang, ...order()], r = (v) => { const i = o.indexOf(v.l); return (i < 0 ? 9 : i) * 100 + (v.x ? 50 : 0) + (d.channels[v.c]?.rank ?? 9); };
  return [...u.vids].sort((a, b) => r(a) - r(b))[0];
}
const uName = (u) => (u.k === "episode" ? (u.e == null ? u.n || "Special" : `Episode ${u.e}${u.to ? "–" + u.to : ""}${u.p != null ? `, part ${u.p}` : ""}`) : u.n || (u.k === "full" ? (u.s ? `Season ${u.s}, full video` : "Full video") : "Special"));
const seasons = (d) => [...new Set(d.eps.map((u) => u.s))].sort((a, b) => a - b);
const BLOCK = 50;
function epCard(d, u) {
  const v = choose(d, u), p = progOf(d.id, u.key);
  return `<a class="ep ${p?.done ? "seen" : ""}" href="${watchUrl(d.id, u.key)}"><div class="pic">${img(v.v, u.k === "full")}${p?.done ? `<span class="tick">${ic("check")}</span>` : ""}${p && !p.done && p.duration ? `<div class="prog"><i style="width:${(p.position / p.duration) * 100}%"></i></div>` : ""}</div><h3>${esc(uName(u))}</h3><p>${u.k === "episode" && u.n ? esc(u.n) + " · " : ""}${mins(v.d)}</p><div class="bd">${badges(u.vids.map((x) => x.l))}</div></a>`;
}
function resume(d) {
  const p = data.progress.filter((x) => x.show === d.id).sort((a, b) => b.at - a.at)[0], all = [...d.eps, ...d.other], i = p ? all.findIndex((u) => u.key === p.item) : -1;
  return i < 0 ? all[0] : p.done ? all[i + 1] || all[i] : all[i];
}
// AniList's details arrive after the page, so each piece that uses them can be drawn again on its own
const ext = (d) => (!d.units.length || d.langs.every((l) => l.startsWith("zh"))) && places(d.where).length > 0;
const PART = {
  facts: (d) => { const c = byId.get(d.id), i = d.info || {}; return `${i.score ? `<b class="score">${i.score}%</b>` : ""}${c ? `<b>${count(c)}</b>` : ""}${badges(d.langs)}${also(d.langs)}<span>${esc([i.year, i.studio, ...(i.genres?.length ? i.genres.slice(0, 4) : d.tags || [])].filter(Boolean).join(", "))}</span>`; },
  story: (d) => { const t = d.story || d.info?.story; return t ? `<p class="story cut">${esc(t)}</p>` : ""; },
  acts: (d) => {
    const first = resume(d), started = data.progress.some((p) => p.show === d.id), k = ext(d) && places(d.where)[0];
    return (k ? `<a class="btn pri" href="${esc(d.where[k])}" target="_blank" rel="noopener">${ic("out")}Watch on ${SRC[k][0]}</a>` : "") + (first ? `<a class="btn ${k ? "" : "pri"}" href="${watchUrl(d.id, first.key)}">${ic("play")}${started ? "Continue" : k ? "Chinese subtitles" : "Watch Now"}</a>` : "") + listBtn(d.id);
  },
  where: (d) => { const w = places(d.where).slice(ext(d) ? 1 : 0); return w.length ? `<div class="also"><span>${ext(d) ? "Also on" : "Also on other sites"}</span>${w.map((k) => `<a href="${esc(d.where[k])}" target="_blank" rel="noopener"><b>${SRC[k][0]}</b><small>${SRC[k][1]}</small></a>`).join("")}</div>` : ""; },
  about: (d) => { const t = d.story || d.info?.story; return `<p class="story">${t ? esc(t).replace(/\n/g, "<br>") : "There’s no story for this anime yet."}</p><br>${d.langs.length ? `<p>Languages: ${d.langs.map((l) => esc(C.langs[l])).join(", ")}</p><p>From: ${[...new Set(d.videos.map((v) => v.c))].map((x) => esc(d.channels[x]?.name)).join(", ")}</p>` : ""}${d.info?.url ? `<p>Poster and rating: <a class="link" href="${esc(d.info.url)}" target="_blank" rel="noopener">AniList</a></p>` : ""}`; }
};
const part = (d, k) => `<div data-part="${k}" class="${k}">${PART[k](d)}</div>`;
async function details(d, my) {
  if (d.info) return;
  try { d.info = await call("/info/" + encodeURIComponent(d.id)); } catch { return; }
  if (!places(d.where).length) d.where = d.info.where || {};
  if (my !== token) return;
  for (const e of $$("[data-part]")) e.innerHTML = PART[e.dataset.part](d);
  const p = $(".poster img"), b = $(".top>img"); if (p && d.info.poster) { p.removeAttribute("srcset"); p.src = d.info.poster; } if (b && d.info.banner) b.src = d.info.banner;
}
function showPage(d, qs) {
  const S = seasons(d), tab = qs.get("tab") || "episodes", s = S.includes(+qs.get("season")) && qs.has("season") ? +qs.get("season") : S[0], eps = d.eps.filter((u) => u.s === s), b = Math.min(+qs.get("block") || 0, Math.max(0, Math.ceil(eps.length / BLOCK) - 1));
  const c = byId.get(d.id), a = c?.a || d.videos[0]?.v, full = c?.a ? !!c.u : false, known = ART[d.id] || {}, i = d.info || {}, P1 = i.poster || known.p, B1 = i.banner || known.b;
  const chip = (k, v, n, on) => `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" data-set="${k}" data-val="${v}">${n}</button>`;
  let body;
  if (tab === "about") body = part(d, "about");
  else if (tab === "similar") {
    const g = new Set(d.tags || []), sim = C.shows.filter((x) => x.id !== d.id && !zhOnly(x)).map((x) => [x, (x.g || []).filter((t) => g.has(t)).length]).filter((x) => x[1]).sort((a, z) => z[1] - a[1] || z[0].v - a[0].v).slice(0, 18);
    body = sim.length ? `<div class="grid">${sim.map((x) => card(x[0])).join("")}</div>` : "<p>No similar anime found yet.</p>";
  } else if (!d.units.length) body = ext(d) ? `<div class="stage">${B1 || P1 ? `<img src="${esc(B1 || P1)}" alt="">` : poster(d.id, "b")}<div><h2>Watch it on ${esc(placeNames(d.where).replace(", ", " or "))}</h2><p>This anime can’t play here in your country yet. These sites have it, and open in a new tab.</p><div class="acts">${places(d.where).map((k, n) => `<a class="btn ${n ? "" : "pri"}" href="${esc(d.where[k])}" target="_blank" rel="noopener">${ic("out")}${SRC[k][0]}</a>`).join("")}</div></div></div>` : note("Not available in your country", "The official channels don’t offer this anime where you are.");
  else body = `<div class="pick">${S.length > 1 ? `<div class="chips">${S.map((x) => chip("season", x, x ? "Season " + x : "Main series", x === s)).join("")}</div>` : ""}${eps.length > BLOCK ? `<div class="chips">${Array.from({ length: Math.ceil(eps.length / BLOCK) }, (_, i) => chip("block", i, `${eps[i * BLOCK].e ?? i * BLOCK + 1}–${eps[Math.min(eps.length, (i + 1) * BLOCK) - 1].e ?? ""}`, i === b)).join("")}</div>` : ""}</div>
      <div class="eps">${eps.slice(b * BLOCK, (b + 1) * BLOCK).map((u) => epCard(d, u)).join("")}</div>${d.other.length ? `<br><h2>Full videos, films and specials</h2><br><div class="eps">${d.other.map((u) => epCard(d, u)).join("")}</div>` : ""}`;
  return `<section class="top"><img src="${esc(B1 || (a ? thumb(a, full) : P1 || ""))}" alt=""><div><div class="pic poster">${P1 ? `<img src="${esc(P1)}" alt="Poster of ${esc(d.title)}">` : a ? img(a, full) : poster(d.id)}</div><div><h1>${esc(d.title)}</h1>${d.zh && d.zh !== d.title ? `<p class="zh">${esc(d.zh)}</p>` : ""}${part(d, "facts")}${part(d, "story")}${part(d, "acts")}${part(d, "where")}</div></div></section>
    <div class="page show"><div class="sect" role="tablist">${[["episodes", d.units.length ? "Episodes" : "Where to watch"], ["about", "About"], ["similar", "Similar"]].map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" data-set="tab" data-val="${k}">${n}</button>`).join("")}</div>${body}</div>`;
}

/* ===== player ===== */
let ytReady;
const youtube = () => (ytReady ||= new Promise((ok, no) => { const s = document.createElement("script"); window.onYouTubeIframeAPIReady = () => ok(window.YT); s.onerror = () => { ytReady = null; no(new Error("YouTube didn’t load")); }; s.src = "https://www.youtube.com/iframe_api"; document.head.append(s); }));
// Our own buttons sit under the video, because YouTube allows nothing on top of its player. The picture quality and subtitles can
// only be changed in YouTube's own settings, so the Settings panel can switch the player to YouTube's buttons and back.
let now = null, sent = 0, gen = 0, speed = 1, drag = false;
const clock = (n) => { n = Math.max(0, Math.floor(n || 0)); const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = String(n % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const QUALITY = { tiny: "144p", small: "240p", medium: "360p", large: "480p", hd720: "720p", hd1080: "1080p", hd1440: "1440p", hd2160: "4K", highres: "4K" };
function save(done, push) {
  if (!now?.live || !player?.getCurrentTime) return;
  const position = Math.floor(player.getCurrentTime() || 0), duration = Math.floor(player.getDuration() || 0);
  if (!duration || (position < 5 && !done)) return;
  const p = { show: now.id, item: now.item, lang: now.lang, position, duration, done: !!done || position > duration * 0.93, at: Date.now() };
  data.progress = [p, ...data.progress.filter((x) => x.show !== p.show || x.item !== p.item)].slice(0, 300); keep();
  if (me && (push || Date.now() - sent > 20000)) { sent = Date.now(); call("/me/progress", "POST", { items: [p] }, true).catch(() => {}); }
}
function stop() {
  save(false, true); clearInterval(tick); gen++; try { player?.destroy(); } catch { /* already gone */ } player = null; now = null; drag = false;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); document.body.classList.remove("lock"); clearTimeout(hideT);
}
addEventListener("pagehide", () => save(false, true));
document.addEventListener("visibilitychange", () => { if (document.hidden) save(false, true); });
function fail(v, text) {
  stop(); $(".box")?.classList.remove("fs", "quiet", "locked"); $(".box")?.classList.add("bad"); const s = $(".screen");
  if (s) s.innerHTML = `<div class="fail"><h2>This one can’t play here</h2><p>${text}</p><div class="acts"><a class="btn pri" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v}">Open on YouTube</a></div></div>`;
}
const playing = () => player?.getPlayerState?.() === 1;
function paint() {
  const b = $(".box"); if (!b || !player?.getDuration) return;
  const on = playing(), at = player.getCurrentTime() || 0, len = player.getDuration() || 0, s = $("#seek"), p = $('[data-pl="play"]'), m = $('[data-pl="mute"]'), quiet = player.isMuted?.();
  if (p.dataset.on !== String(on)) { p.dataset.on = on; p.innerHTML = ic(on ? "pause" : "play"); p.setAttribute("aria-label", on ? "Pause" : "Play"); }
  if (m.dataset.on !== String(quiet)) { m.dataset.on = quiet; m.innerHTML = ic(quiet ? "mute" : "vol"); m.setAttribute("aria-label", quiet ? "Sound on" : "Mute"); }
  $('[data-t="end"]').textContent = clock(len);
  if (!drag) { s.max = Math.max(1, Math.floor(len)); s.value = at; s.setAttribute("aria-valuetext", `${clock(at)} of ${clock(len)}`); $('[data-t="now"]').textContent = clock(at); s.style.setProperty("--at", (len ? (at / len) * 100 : 0) + "%"); }
  s.style.setProperty("--got", (player.getVideoLoadedFraction?.() || 0) * 100 + "%");
  const q = $("[data-q]"); if (q) q.textContent = QUALITY[player.getPlaybackQuality?.()] || "Automatic";
}
function make(v, start) {
  const mine = ++gen, box = $(".box"); clearInterval(tick); try { player?.destroy(); } catch { /* already gone */ } player = null;
  box.classList.toggle("native", !!prefs.yt); $(".screen").innerHTML = '<div id="yt"></div>';
  youtube().then((YT) => {
    if (mine !== gen) return;
    player = new YT.Player("yt", { videoId: v, playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: prefs.yt ? 1 : 0, start: Math.floor(start || 0), origin: location.origin },
      events: { onReady: () => { layout(); const q = $("#vol"); if (q && player?.getVolume) q.value = player.getVolume(); paint(); },
        onError: () => now && fail(now.vid, "YouTube isn’t letting this video play on other sites, or not in your country. Try another language, turn off your VPN if you use one, or open it on YouTube."),
        onStateChange: (e) => {
          clearInterval(tick); if (!now) return; let n = 0;
          if (e.data === 1) { now.live = true; if (speed !== 1 && player.getPlaybackRate?.() !== speed) player.setPlaybackRate(speed); tick = setInterval(() => { paint(); if (++n % 10 === 0) save(); }, 500); }
          else if (e.data === 2) save(false, true);
          else if (e.data === 0) { save(true, true); if (prefs.auto && now.next) return go(now.next); }
          paint(); if (e.data !== 3) show();
        } } });
  }).catch(() => mine === gen && fail(v, "YouTube’s player didn’t load. Check your connection, or open the video on YouTube."));
}
const isFull = () => !!document.fullscreenElement || !!$(".box.fs");
function full() {
  const b = $(".box"); if (!b) return;
  if (document.fullscreenElement) return document.exitFullscreen();
  const inPage = (on) => { b.classList.toggle("fs", on); document.body.classList.toggle("lock", on); fullChanged(); }; // iPhones can't put a page's own player in full screen, so it fills the window
  if (b.classList.contains("fs")) return inPage(false);
  if (b.requestFullscreen) b.requestFullscreen().then(() => screen.orientation?.lock?.("landscape").catch(() => {})).catch(() => inPage(true)); else inPage(true);
}
/* Full screen gives the whole screen to the picture: the buttons leave after a few seconds and a tap brings them back, under the
   video as always. While they are away (or the screen is locked) the video doesn't take taps, so the page can notice them. */
const MODES = { fit: "Fit", fill: "Fill", stretch: "Stretch" };
let hideT = 0, from = null;
const locked = () => !!$(".box.locked");
function show() {
  const b = $(".box"); if (!b) return; b.classList.remove("quiet"); clearTimeout(hideT);
  if (isFull()) hideT = setTimeout(hide, 3200);
}
function hide() {
  const b = $(".box"); if (!b || !isFull()) return;
  const busy = locked() ? $(".unlock.hold") : drag || !playing() || !$("#set").hidden || $(".ctl :focus-visible");
  if (busy) { hideT = setTimeout(hide, 1500); return; }
  b.classList.add("quiet"); from = null;
}
function layout() { // Fit: all of the picture. Fill: no black edges; what is cut comes off the top, so subtitles stay. Stretch: all of it, pulled to the edges.
  const s = $(".screen"), f = $("#yt"); if (!s || !f) return;
  const W = s.clientWidth, H = s.clientHeight, m = prefs.fit; f.style.cssText = "";
  if (!isFull() || !MODES[m] || m === "fit" || !W || !H) return;
  const w = (m === "fill" ? Math.max : Math.min)(W, (H * 16) / 9), h = (w * 9) / 16;
  f.style.cssText = `position:absolute;width:${w}px;height:${h}px;` + (m === "fill" ? `left:${(W - w) / 2}px;top:${H - h}px` : `left:0;top:0;transform-origin:0 0;transform:scale(${W / w},${H / h})`);
}
const resized = new ResizeObserver(layout);
function setLock(on) { const b = $(".box"); if (!b) return; b.classList.toggle("locked", on); if (on) { $("#set").hidden = true; $('[data-pl="set"]').setAttribute("aria-expanded", false); } show(); }
function fullChanged() { if (!isFull()) $(".box")?.classList.remove("locked"); show(); layout(); }
document.addEventListener("pointermove", (e) => { // a mouse that really moved, not the page moving under it
  if (e.pointerType !== "mouse" || !isFull()) return; if (!$(".box.quiet")) { if (e.target.closest(".ctl")) show(); return; }
  if (!from) from = [e.screenX, e.screenY]; else if (Math.hypot(e.screenX - from[0], e.screenY - from[1]) > 8) show();
}, { passive: true });
let holdT = 0;
const letGo = () => { clearTimeout(holdT); $(".unlock.hold")?.classList.remove("hold"); };
document.addEventListener("pointerdown", (e) => {
  if (isFull() && e.target.closest(".ctl,.set,.unlock")) show();
  const u = e.target.closest(".unlock"); if (u) { u.classList.add("hold"); holdT = setTimeout(() => { letGo(); setLock(false); }, 900); }
});
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, letGo);
document.addEventListener("contextmenu", (e) => { if (locked()) e.preventDefault(); });
const jump = (n) => { if (player?.seekTo) { player.seekTo(Math.max(0, Math.min((player.getDuration() || 1) - 1, player.getCurrentTime() + n)), true); setTimeout(paint, 150); } };
function control(k, t) {
  if (k === "set") { const p = $("#set"); p.hidden = !p.hidden; t.setAttribute("aria-expanded", !p.hidden); if (!p.hidden) paint(); return; }
  if (k === "full") return full();
  if (k === "fit") { const a = Object.keys(MODES); prefs.fit = a[(a.indexOf(prefs.fit) + 1) % a.length]; write(KEY + ":prefs", prefs); t.innerHTML = fitText(); t.setAttribute("aria-label", "Picture size: " + MODES[prefs.fit]); layout(); return show(); }
  if (k === "lock") return setLock(true);
  if (k === "native") { // same video, same second, other buttons
    if (!now) return; save(false, true); const at = player?.getCurrentTime?.() || 0; prefs.yt = !prefs.yt; write(KEY + ":prefs", prefs); now.live = false; make(now.vid, at); $("#set").innerHTML = settings(now.u, now.lang);
    return;
  }
  if (!player?.playVideo) return;
  if (k === "play") playing() ? player.pauseVideo() : player.playVideo();
  else if (k === "back") jump(-10); else if (k === "fwd") jump(10);
  else if (k === "mute") { player.isMuted() ? player.unMute() : player.mute(); setTimeout(paint, 150); }
}
document.addEventListener("input", (e) => {
  if (e.target.id === "seek") { drag = true; $('[data-t="now"]').textContent = clock(e.target.value); e.target.style.setProperty("--at", (e.target.value / e.target.max) * 100 + "%"); }
  else if (e.target.id === "vol" && player?.setVolume) { player.setVolume(+e.target.value); if (+e.target.value) player.unMute(); }
});
document.addEventListener("change", (e) => { if (e.target.id === "seek") { drag = false; player?.seekTo?.(+e.target.value, true); } });
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) screen.orientation?.unlock?.(); fullChanged(); });
const fitText = () => `${ic("fit")}<small>${MODES[prefs.fit]}</small>`;
document.addEventListener("keydown", (e) => {
  if (!$(".box") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape" && $(".box.fs")) return full();
  if (isFull()) show(); if (locked()) { if (!e.target.closest(".unlock")) e.preventDefault(); return; }
  if (e.target.matches("input,select,textarea") || (e.key === " " && e.target.closest("button,a"))) return;
  const k = e.key.toLowerCase(), f = { " ": () => control("play"), k: () => control("play"), arrowleft: () => jump(-10), arrowright: () => jump(10), m: () => control("mute"), f: full, n: () => now?.next && go(now.next) }[k];
  if (f && !e.target.closest('[role="tablist"]')) { e.preventDefault(); f(); }
});
function settings(u, lang) {
  const langs = Object.keys(C.langs).filter((l) => u.vids.some((x) => x.l === l)), chip = (a, v, n, on) => `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" data-${a}="${v}">${esc(n)}</button>`;
  return `<div class="lab"><span>Quality</span><div>${prefs.yt ? "<p>Tap the gear inside the video to choose the quality or subtitles.</p>" : '<p>Now: <b data-q>Automatic</b></p>'}<button class="btn sm" data-pl="native">${prefs.yt ? "Back to MAGNIFIED’s buttons" : "Change quality or subtitles"}</button></div></div>
    <div class="lab"><span>Language</span><div class="chips">${langs.map((l) => chip("lang", l, C.langs[l], l === lang)).join("")}</div></div>
    <div class="lab"><span>Speed</span><div class="chips">${[0.5, 0.75, 1, 1.25, 1.5, 2].map((x) => chip("speed", x, x === 1 ? "Normal" : x + "x", x === speed)).join("")}</div></div>
    <button class="sw" role="switch" aria-checked="${prefs.auto}" data-auto><i></i>Play next episode automatically</button>`;
}
function watchPage(d, qs) {
  const u = d.units.find((x) => x.key === qs.get("i")) || resume(d);
  if (!u) { stop(); view.innerHTML = note("Not available in your country", "The official channels don’t offer this anime where you are.", `<a class="btn pri" href="${url(d.id)}">See where to watch it</a>`); return; }
  const v = choose(d, u, qs.get("l")), group = u.k === "episode" ? d.eps : d.other, i = group.indexOf(u), prev = group[i - 1], next = group[i + 1];
  const S = seasons(d), side = u.k === "episode" ? d.eps.filter((x) => x.s === u.s) : d.other, langs = Object.keys(C.langs).filter((l) => u.vids.some((x) => x.l === l));
  const btn = (k, label, icon) => `<button data-pl="${k}" aria-label="${label}" title="${label}">${ic(icon)}</button>`;
  const step = (x, label, icon) => (x ? `<a href="${watchUrl(d.id, x.key)}" aria-label="${label}" title="${label}">${ic(icon)}</a>` : `<button disabled aria-label="${label}">${ic(icon)}</button>`);
  const same = !!(player && now?.id === d.id && $("#yt"));
  if (!same) view.innerHTML = `<div class="watch"><div><div class="box"><div class="screen"></div>
    <div class="ctl" role="group" aria-label="Player buttons"><div class="seek"><span data-t="now">0:00</span><input type="range" id="seek" min="0" max="1" value="0" step="1" aria-label="Position in the video"><span data-t="end">0:00</span></div>
      <div class="keys">${btn("play", "Play", "play")}${btn("back", "Back 10 seconds", "back")}${btn("fwd", "Forward 10 seconds", "fwd")}<span class="vol">${btn("mute", "Mute", "vol")}<input type="range" id="vol" min="0" max="100" value="100" aria-label="Volume"></span><i class="sp"></i><span id="pn"></span><button class="fso" data-pl="fit" aria-label="Picture size: ${MODES[prefs.fit]}" title="Picture size">${fitText()}</button><button class="fso" data-pl="lock" aria-label="Lock the screen" title="Lock the screen">${ic("lock")}</button><button data-pl="set" aria-label="Settings" title="Settings" aria-expanded="false" aria-controls="set">${ic("gear")}</button>${btn("full", "Full screen", "full")}</div></div>
    <div class="set" id="set" hidden></div><button class="unlock">${ic("lock")}<span>Hold to unlock</span></button></div><div id="winfo"></div></div><aside class="side" id="side"></aside></div>`;
  if (!same) { resized.disconnect(); resized.observe($(".screen")); $(".screen").addEventListener("click", () => isFull() && show()); $(".unlock").addEventListener("click", (e) => { if (!e.detail) setLock(false); }); } // detail 0: pressed with a keyboard
  $("#pn").innerHTML = step(prev, "Previous episode", "prev") + step(next, "Next episode", "next");
  $("#set").innerHTML = settings(u, v.l);
  $("#winfo").innerHTML = `<div class="wtitle"><a href="${url(d.id)}">${esc(d.title)}</a><h1>${u.s && u.k === "episode" ? `Season ${u.s}, ` : ""}${esc(uName(u))}</h1><p>${esc(C.langs[v.l])} from ${esc(d.channels[v.c]?.name)} · ${mins(v.d)}</p></div>
    ${langs.length > 1 ? `<div class="pick"><div class="lab"><span>Language</span><div class="chips">${langs.map((l) => `<button class="chip ${l === v.l ? "on" : ""}" aria-pressed="${l === v.l}" data-lang="${l}">${esc(C.langs[l])}</button>`).join("")}</div></div></div>` : ""}<div class="acts">${listBtn(d.id)}</div>`;
  $("#side").innerHTML = `<header><h2>${u.k === "episode" ? "Episodes" : "Full videos and specials"}</h2>${S.length > 1 && u.k === "episode" ? `<select data-season aria-label="Season">${S.map((x) => `<option value="${esc(d.eps.find((e) => e.s === x).key)}" ${x === u.s ? "selected" : ""}>${x ? "Season " + x : "Main series"}</option>`).join("")}</select>` : ""}</header>
    <div class="lst">${side.map((x) => `<a class="li ${x === u ? "on" : ""} ${progOf(d.id, x.key)?.done ? "seen" : ""}" ${x === u ? 'aria-current="true"' : ""} href="${watchUrl(d.id, x.key)}"><div class="pic">${img(choose(d, x).v, x.k === "full")}</div><div><b>${esc(uName(x))}</b><small>${x.k === "episode" && x.n ? esc(x.n) : mins(choose(d, x).d)}</small></div></a>`).join("")}</div>`;
  const on = $(".li.on"), lst = $(".lst"); if (on) lst.scrollTop = on.offsetTop - lst.offsetTop - 60;
  if (v.x) return fail(v.v, "The channel only lets this video play on YouTube itself.");
  const p = progOf(d.id, u.key), start = p && !p.done ? p.position : 0, was = now?.vid;
  now = { id: d.id, item: u.key, lang: v.l, vid: v.v, u, next: next && watchUrl(d.id, next.key), live: same && was === v.v && now.live };
  if (!same) make(v.v, start); else if (was !== v.v) player.loadVideoById({ videoId: v.v, startSeconds: start });
}

/* ===== addresses ===== */
history.scrollRestoration = "manual";
const spots = new Map(); let spot = history.state?.k || "0";
function go(to, replace) { spots.set(spot, scrollY); const k = replace ? spot : String(Date.now() + Math.random()); history[replace ? "replaceState" : "pushState"]({ k }, "", to); spot = k; route(replace); }
addEventListener("popstate", (e) => { spots.set(spot, scrollY); spot = e.state?.k || "0"; route(false, spots.get(spot) || 0); });
async function route(stay, y = 0) {
  if (!C) return; const my = ++token; clearInterval(heroT);
  const path = location.pathname.replace(/\/$/, ""), qs = new URLSearchParams(location.search), m = /^\/entertainment\/anime\/([a-z0-9-]+)(\/watch)?$/.exec(path);
  if (m?.[2] && player && now?.id === m[1] && $("#yt")) save(false, true); else stop(); // the next episode of the same anime keeps the player, so full screen stays on
  if (waiting && !player) use(waiting);
  bar();
  let title = "Anime";
  try {
    if (m) {
      if (!shows.has(m[1])) view.innerHTML = '<div class="page"><div class="sk" style="height:46vh"></div></div>';
      const d = await load(m[1]); if (my !== token) return;
      title = d.title; if (m[2]) watchPage(d, qs, my); else { view.innerHTML = showPage(d, qs); details(d, my); }
    } else if (path === ROOT + "/browse") { view.innerHTML = browse(qs); title = "Browse anime"; }
    else if (path === ROOT + "/list") { view.innerHTML = myList(); title = "My List"; }
    else if (path === ROOT) { view.innerHTML = home(); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) heroT = setInterval(() => { if (!document.hidden && !$(".hero:hover, .hero:focus-within")) slide($$(".slide").findIndex((x) => x.classList.contains("on")) + 1); }, 9000); }
    else view.innerHTML = note("Page not found", "This address doesn’t lead anywhere.", `<a class="btn pri" href="${ROOT}">Go to anime</a>`);
  } catch (e) { if (my !== token) return; view.innerHTML = note(e.status === 404 ? "Anime not found" : "This didn’t load", esc(e.status ? e.message : "Check your connection and try again."), again); }
  view.classList.toggle("in", !stay); applyArt();
  document.title = `${title} | MAGNIFIED Entertainment`;
  if (!stay) scrollTo(0, y);
}
const setQ = (k, v) => { const q = new URLSearchParams(location.search); if (v === "") q.delete(k); else q.set(k, v); if (k === "season") q.delete("block"); limit = 48; go(location.pathname + (q.size ? "?" + q : ""), true); };
// the light on a card follows the cursor
if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("pointermove", (e) => {
  const p = e.target.closest?.(".card, .ep")?.querySelector(".pic"); if (!p) return;
  const b = p.getBoundingClientRect(); p.style.setProperty("--x", ((e.clientX - b.left) / b.width) * 100 + "%"); p.style.setProperty("--y", ((e.clientY - b.top) / b.height) * 100 + "%");
}, { passive: true });
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (a?.getAttribute("href").startsWith("/#sign")) { try { sessionStorage.setItem("magnified:back", JSON.stringify({ to: location.pathname + location.search, at: Date.now() })); } catch { /* opens Entertainment's home afterwards */ } return; } // the sign-in page comes back here
  if (a && a.origin === location.origin && a.pathname.startsWith(ROOT) && !a.pathname.startsWith(ROOT + "/games") && !a.hash && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); limit = 48; if (C) go(a.pathname + a.search); return; }
  const t = e.target.closest("button"); if (!t) return; const d = t.dataset;
  if (d.move) { const r = t.closest(".row").querySelector(".rail"); r.scrollBy({ left: +d.move * r.clientWidth * 0.85, behavior: "smooth" }); }
  else if (d.pl) control(d.pl, t);
  else if (d.speed) { speed = +d.speed; player?.setPlaybackRate?.(speed); $$("[data-speed]").forEach((x) => { x.classList.toggle("on", x === t); x.setAttribute("aria-pressed", x === t); }); }
  else if (d.slide) { clearInterval(heroT); slide(+d.slide); }
  else if (d.set) setQ(d.set, d.val);
  else if (d.more !== undefined) { limit += 48; route(true); }
  else if (d.again !== undefined) C ? route() : start();
  else if (d.auto !== undefined) { prefs.auto = !prefs.auto; write(KEY + ":prefs", prefs); t.setAttribute("aria-checked", prefs.auto); }
  else if (d.lang) { prefs.lang = d.lang; write(KEY + ":prefs", prefs); const q = new URLSearchParams(location.search); if (now) q.set("i", now.item); q.set("l", d.lang); go(location.pathname + "?" + q, true); }
  else if (d.forget) { data.progress = data.progress.filter((p) => p.show !== d.forget); keep(); if (me) call("/me/progress/" + d.forget, "DELETE").catch((x) => toast(x.message)); route(true); }
  else if (d.list) {
    const had = inList(d.list); data.list = had ? data.list.filter((x) => x.show !== d.list) : [{ show: d.list, at: Date.now() }, ...data.list]; keep(); t.outerHTML = listBtn(d.list);
    toast(had ? "Removed from My List" : "Added to My List"); if (me) call("/me/list/" + d.list, had ? "DELETE" : "PUT").catch((x) => toast(x.message));
  }
});
document.addEventListener("change", (e) => { const t = e.target; if (t.dataset.sort !== undefined) setQ("sort", t.value); else if (t.dataset.season !== undefined) go(location.pathname + "?i=" + encodeURIComponent(t.value)); });
document.addEventListener("submit", (e) => { if (!e.target.matches(".find")) return; e.preventDefault(); const q = e.target.q.value.trim(); if (C) go(`${ROOT}/browse${q ? "?q=" + encodeURIComponent(q) : ""}`); });
// a deploy brought new channels: the old list shows meanwhile, and the new one replaces it without a reload
let refreshes = 0;
async function refresh() {
  let c; try { c = await call(""); } catch { return; }
  if (c.status !== "ready" || c.updating) { if (refreshes++ < 6) setTimeout(refresh, 25000); return; }
  toast("New anime was added."); if (player || $(".watch")) { waiting = c; return; } use(c); route(true);
}
let waiting = null;
function use(c) {
  C = c; byId = new Map(c.shows.map((s) => [s.id, s])); shows.clear(); waiting = null;
  // anime from the owner's list that the channels don't have here still get a page, with links to the sites that do
  for (const p of (C.picks ||= [])) { const s = byId.get(p.id); if (s) s.w = p.w; else if (places(p.w).length) { const x = { id: p.id, x: p.x, t: p.t, g: p.g, w: p.w, l: [], e: 0, n: 0, v: 0, d: 0, r: 0, out: 1 }; C.shows.push(x); byId.set(p.id, x); } }
}
async function start() {
  bar(); view.innerHTML = '<div class="page"><div class="sk" style="height:52vh"></div></div>';
  try {
    const early = me ? null : fetch("/api/anime").then((r) => (r.ok ? r.json() : null), () => null); // asked at once, so signed-in people don't wait twice
    if (!me && !(await account())) return gate();
    const c = (await early) || (await call("")); bar();
    if (c.status === "ready") {
      use(c);
      if (c.updating && refreshes++ < 6) setTimeout(refresh, 25000);
      return route();
    }
    if (c.status === "preparing") { view.innerHTML = note("Preparing the anime list", "Collecting every episode from the official channels. This happens once and takes a minute or two. The page opens by itself when it’s ready."); setTimeout(start, 8000); }
    else view.innerHTML = note("The list couldn’t be prepared", "YouTube didn’t answer properly. Try again in a few minutes.", again);
  } catch (e) { view.innerHTML = note("This didn’t load", esc(e.status ? e.message : "Check your connection and try again."), again); }
}
start();
