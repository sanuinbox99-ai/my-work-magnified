// MAGNIFIED Games: the wall of games, categories, search and the player. The list and the texts come from /api/games, for signed-in people only.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const P = { menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', fresh: '<path d="M12 3l2.200 6.300L20.500 12l-6.300 2.700L12 21l-2.200-6.300L3.500 12l6.300-2.700z"/>', exit: '<path d="M19 12H5M11 6l-6 6 6 6"/>', play: '<path d="M7 4.500v15l12-7.500z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', heart: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>', dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01" stroke-width="2.600"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', reload: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 4v4.500H15"/>', share: '<path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v6h14v-6"/>', out: '<path d="M8 16 17 7M9 7h8v8"/>', tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M9 3l3 3 3-3"/>',
  popular: '<path d="M12 3c1 4 5 5.500 5 10.500A5 5 0 0 1 7 14c0-2 1-3 1.500-4 .8 1 1.500 1.500 2 1.500C11.500 9 10.500 6 12 3z"/>', two: '<circle cx="8.500" cy="8" r="3"/><circle cx="16.500" cy="9" r="2.500"/><path d="M3 19c0-3.500 2.500-5.500 5.500-5.500S14 15.500 14 19M16 14c2.800 0 5 1.700 5 4.500"/>', racing: '<path d="M4 15l1.800-5A2.500 2.500 0 0 1 8.200 8.500h7.600a2.500 2.500 0 0 1 2.400 1.500L20 15v4H4zM4 15h16"/><path d="M7.500 17h.01M16.500 17h.01" stroke-width="2.400"/>', sports: '<circle cx="12" cy="12" r="8.500"/><path d="m12 8 3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 3.500V8M20 10l-4.200.8M17 19l-2.700-3.800M7 19l2.700-3.800M4 10l4.200.8"/>', puzzle: '<path d="M5 8h4a2.200 2.200 0 1 1 4 0h5v4.500a2.200 2.200 0 1 0 0 4V20H5z"/>', board: '<path d="M9 20h6M8 17h8l-1.500-6h-5zM12 11a3.200 3.200 0 1 0 0-6.500 3.200 3.200 0 0 0 0 6.500z"/>', arcade: '<path d="M7 8h10a4 4 0 0 1 4 4.500l-.6 3.500a2.300 2.300 0 0 1-4 1L14.500 15h-5L7.600 17a2.300 2.300 0 0 1-4-1L3 12.500A4 4 0 0 1 7 8zM8 10.500v3M6.500 12h3M16 12h.01"/>', action: '<path d="M14 4h6v6L10 20l-2-2-3 2-1-1 2-3-2-2zM7 13l4 4"/>', fight: '<path d="M7 11V7.500a1.700 1.700 0 0 1 3.400 0V6.500a1.700 1.700 0 0 1 3.400 0v1a1.700 1.700 0 0 1 3.400 0V13a5 5 0 0 1-5 5H11c-3 0-5-2-5-5a2.200 2.200 0 0 1 2.200-2.200H12M9 21h7"/>', create: '<path d="m14 5 5 5L9 20H4v-5zM12 7l5 5"/>', sim: '<path d="M4 20V10l5 3v-3l5 3V5h6v15zM8 16.500h.01M12 16.500h.01M16 16.500h.01"/>' };
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><defs><linearGradient id="lg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse"><stop stop-color="#5b97ff"/><stop offset=".55" stop-color="#7b6cf8"/><stop offset="1" stop-color="#9b5cf6"/></linearGradient></defs><path d="M39.5 39.5 54 54" stroke="url(#lg)" stroke-width="8.5" stroke-linecap="round"/><circle cx="26" cy="26" r="18.5" fill="#10142f" stroke="url(#lg)" stroke-width="5"/><text x="26" y="32.2" text-anchor="middle" fill="#fff" style="font:700 16.5px Sora,system-ui,sans-serif;letter-spacing:.5px">AI</text></svg>';
const ROOT = "/entertainment/games", IDENTITY = "https://cdn.jsdelivr.net/npm/@netlify/identity@2.0.1/+esm", view = $("#view");
const CATS = { popular: "Popular", two: "Multiplayer", fight: "Fighting", racing: "Racing", sports: "Sports", puzzle: "Puzzles", board: "Board and cards", arcade: "Arcade", action: "Action", create: "Cooking and art", sim: "Simulation" };
const SRC = { pg: ["Playgama", "https://playgama.com"], og: ["OnlineGames.io", "https://www.onlinegames.io"], gm: ["GameMonetize", "https://gamemonetize.com"], fa: ["Famobi", "https://famobi.com"] };
// The big games at the top of the home page, and the row for cricket, ludo and carrom. Slugs from netlify/lib/games-list.mjs.
const FEATURED = ["moto-x3m", "basketball-stars", "drift-hunters-pro", "8-ball-pool", "ludo-legend", "madalin-stunt-cars-pro"];
const DESI = ["cricket-smash-3d", "ludo-legend", "carrom-club", "city-tuk-tuk-simulator-racing-game-3d", "8-ball-pool", "chess-online-playing", "cricket-mania", "ludo-world", "rickshaw-rush-3d", "real-world-cricket-game", "4-colors", "classic-ludo-dice-game", "city-auto-rickshaw-game", "domino-legend"];
// Famobi's best-known games, shown first in its section, and the ones that belong with Fighting. Slugs from Famobi's feed.
const BEST = ["shadow-fight-2", "cut-the-rope", "cut-the-rope-2", "om-nom-run", "archery-world-tour", "table-tennis-world-tour", "cut-the-rope-magic", "cut-the-rope-time-travel", "bouncemasters", "giant-rush", "basketball-superstars", "slope", "thief-puzzle", "words-of-wonders", "fun-race-3d", "cut-the-rope-experiments", "boasio", "cars-arena", "color-tunnel", "soccer-heads", "parking-jam", "gun-spin", "stack-smash", "slam-dunk-basketball", "highway-rider-extreme", "moto-fury", "tower-crash-3d", "knife-rain", "smarty-bubbles-2", "street-life"];
const BOUTS = ["shadow-fight-2", "merge-fight", "who-dies-last", "ultimate-boxing", "kumba-karate", "troll-boxing", "gun-spin", "western-sniper", "star-stars-arena", "vikings-vs-monsters"];
// Poki doesn't let other sites show its games, so these open there.
const POKI = [["Subway Surfers", "subway-surfers"], ["Temple Run 2", "temple-run-2"], ["Crossy Road", "crossy-road"], ["Stickman Hook", "stickman-hook"], ["Monkey Mart", "monkey-mart"], ["Drive Mad", "drive-mad"], ["Level Devil", "level-devil"], ["Brain Test", "brain-test-tricky-puzzles"], ["Retro Bowl", "retro-bowl"], ["House of Hazards", "house-of-hazards"], ["Penalty Shooters 2", "penalty-shooters-2"], ["Blumgi Rocket", "blumgi-rocket"]];
// What a game may do inside the page. It can't send visitors away from MAGNIFIED (no allow-top-navigation).
const SANDBOX = "allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-orientation-lock allow-presentation";
const phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;

let G = [], FA = null, HERE = false, me = null, by = new Map(), about = null, shown = 0, listed = [];
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) }; } catch { return d; } };
const mine = read("magnified:games", { fav: [], rec: [] });
const keep = () => { try { localStorage.setItem("magnified:games", JSON.stringify(mine)); } catch { /* storage may be unavailable */ } };
function toast(t) { const e = document.createElement("div"); e.className = "toast"; e.textContent = t; $("#toasts").append(e); setTimeout(() => e.remove(), 3000); }

/* ===== pictures: Playgama sends the size it is asked for ===== */
const size = (u, w) => (u.includes("static.playgama.com") ? `${u}?width=${w}` : u);
const square = (g, big) => (g.o === "fa" ? (big ? g.i : g.q) : size(g.q || g.i, big ? 448 : 218)), wide = (g) => size(g.i, 448);
const href = (g) => `${ROOT}/play/${g.s}`;
// Famobi's games play here once Famobi has switched that on for this site (HERE); until then they open on Famobi in a new tab.
const away = (g) => g.o === "fa" && !HERE;
const fromFamobi = () => (HERE ? "" : "These open on Famobi’s own site in a new tab");
const tile = (g, big) => `<a class="tile${big ? " x2" : ""}" ${away(g) ? `href="${esc(g.u)}" target="_blank" rel="noopener"` : `href="${href(g)}"`} data-g="${g.s}" style="--art:url('${esc(square(g, big))}')"><span class="glow"></span><span class="art"><img src="${esc(square(g, big))}" alt="" loading="lazy" decoding="async"></span>${away(g) ? `<span class="bdg go">${ic("out")}</span>` : phone && !g.m ? '<span class="bdg">Computer</span>' : ""}<span class="nm">${esc(g.t)}${away(g) ? '<span class="skip"> (opens on Famobi)</span>' : ""}</span></a>`;
const out = ([n, s]) => `<a class="out" href="https://poki.com/en/g/${s}" target="_blank" rel="noopener"><b>${n}</b><span>Opens on Poki ${ic("out")}</span></a>`;
const row = (title, inner, more, say = "") => (inner ? `<section class="gr"><header><h2>${title}</h2>${more ? `<a href="${more}">See all</a>` : ""}${say ? `<p>${say}</p>` : ""}<div class="arrows"><button data-move="-1" aria-label="Scroll back">${ic("left")}</button><button data-move="1" aria-label="Scroll forward">${ic("right")}</button></div></header><div class="strip">${inner}</div></section>` : "");
const note = (h, p, b = "") => `<div class="note">${LOGO.replaceAll("lg", "lg2")}<h2>${h}</h2><p>${p}</p>${b}</div>`;
const finder = (cls = "") => `<form class="find ${cls}" role="search">${ic("search")}<input name="q" type="search" placeholder="Search games" aria-label="Search games" autocomplete="off" enterkeyhint="search"><kbd aria-hidden="true">/</kbd></form>`;

// Games that work on a phone come first there; the rest follow, marked "Computer".
const order = (l) => (phone ? [...l.filter((g) => g.m), ...l.filter((g) => !g.m)] : l);
const inCat = (c) => order(c === "popular" ? G.slice(0, 120) : c === "two" ? G.filter((g) => g.w || g.n) : c === "fight" ? G.filter((g) => g.c === c || g.f) : G.filter((g) => g.c === c));
const get = (l) => l.map((s) => by.get(s)).filter((g) => g && (!phone || g.m));

function frame() { // the parts around the page
  $("#bar").innerHTML = `<button class="burger" data-menu aria-label="Open the games menu" aria-haspopup="dialog" title="Menu">${ic("menu")}</button><a class="exit" href="/" aria-label="Back to MAGNIFIED AI">${ic("exit")}Back to AI</a><a class="logo" href="${ROOT}" aria-label="MAGNIFIED Games home">${LOGO}<span>MAGNIFIED<small>Entertainment</small></span></a>
    <div class="tabs"><a href="/entertainment">Anime</a><a class="on" href="${ROOT}">Games</a></div>
    <nav class="links"><a href="${ROOT}/favourites">${ic("heart")}Favourites</a><button data-random>${ic("dice")}Surprise me</button></nav>${finder()}<a class="who" href="/" aria-label="Your account, in MAGNIFIED AI"><i>${esc((me?.name || me?.email || "?")[0].toUpperCase())}</i></a>`;
}
function mark() { // which menu entry is open
  const at = location.pathname.replace(/\/$/, ""), g = /\/play\/(.+)$/.exec(at), c = g ? ROOT + "/c/" + by.get(g[1])?.c : at;
  const L = [[ROOT, "home", "All games", G.length], ...Object.entries(CATS).map(([k, n]) => [`${ROOT}/c/${k}`, k, n, inCat(k).length]), [ROOT + "/famobi", HERE ? "fresh" : "out", "Famobi games", FA?.length], [ROOT + "/favourites", "heart", "Favourites", mine.fav.length]];
  $("#cats").innerHTML = `<header><b>Games</b><button data-close aria-label="Close the menu">${ic("x")}</button></header>` + L.map(([h, i, n, l], k) => `<a href="${h}" ${h === c ? 'class="on" aria-current="page"' : ""}>${ic(i)}${n}<small>${l || ""}</small></a>${k === 2 || k === L.length - 3 ? "<hr>" : ""}`).join("");
  $("#dock").innerHTML = [[ROOT, "home", "Games"], [ROOT + "/favourites", "heart", "Favourites"]].map(([h, i, n]) => `<a href="${h}" class="${at === h ? "on" : ""}">${ic(i)}${n}</a>`).join("") + `<a href="#random" data-random role="button">${ic("dice")}Surprise me</a><a href="/entertainment">${ic("tv")}Anime</a>`;
  $(".links a")?.classList.toggle("on", at.endsWith("/favourites"));
}

/* ===== pages ===== */
function even() { // no half-empty last line under the home page's wall
  for (let i = 0; i < 12; i++) {
    const w = $(".wallg"), t = $$(".tile", w), end = Math.max(...t.map((e) => e.offsetTop + e.offsetHeight)), last = t.filter((e) => e.offsetTop + e.offsetHeight > end - 4);
    if (t.length < 9 || last.reduce((n, e) => n + e.offsetWidth, 0) > w.clientWidth * 0.86) return;
    last.forEach((e) => e.remove());
  }
}
const grid = (l, from = 0) => l.map((g, i) => tile(g, [0, 9, 17].includes((i + from) % 26))).join("");
// the same few games for everybody, different ones every day
function today() {
  const day = new Date().toLocaleDateString("en-CA"), mix = (s) => { let h = 2166136261; for (const c of day + s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
  return G.filter((g) => g.m && g.r > 5 && g.r < 260).map((g) => [mix(g.s), g]).sort((a, b) => a[0] - b[0]).slice(0, 7).map(([, g]) => g);
}
const shelf = () => `<section class="gr"><header><h2>What do you feel like playing?</h2></header><div class="shelf">${Object.keys(CATS).slice(1).map((c) => { const l = inCat(c), s = c === "two" ? l.slice(3, 6) : l.filter((g) => !FEATURED.includes(g.s)).slice(0, 3); return `<a class="mood" href="${ROOT}/c/${c}" style="--art:url('${esc(square(s[0]))}')"><span class="fan">${s.map((g) => `<img src="${esc(square(g))}" alt="" loading="lazy" decoding="async">`).join("")}</span><b>${CATS[c]}</b><small>${l.length} games</small></a>`; }).join("")}<button class="mood" data-random style="--art:url('${esc(square(by.get("neon-racer") || G[0]))}')"><span class="fan">${get(["stack-ball-3d", "crazy-karts", "geometry-vibes"]).map((g) => `<img src="${esc(square(g))}" alt="" loading="lazy" decoding="async">`).join("")}</span><b>Surprise me</b><small>Spin for a game</small></button></div></section>`;
// Famobi's games that also play here from another place are swapped for that one
const fam = (l) => l.map((g) => G.find((x) => plain(x.t) === plain(g.t)) || g), only = (l) => fam(l).filter((g) => g.o === "fa");
const best = (l) => [...BEST.map((s) => l.find((g) => g.id === s)).filter(Boolean), ...l.filter((g) => !BEST.includes(g.id))];
const famRow = () => (FA?.length ? row("Famobi games", only(best(FA)).slice(0, 18).map((g) => tile(g)).join(""), ROOT + "/famobi", fromFamobi()) : "");
const bouts = () => (FA?.length ? row("More fighting on Famobi", only(BOUTS.map((s) => FA.find((g) => g.id === s)).filter(Boolean)).map((g) => tile(g)).join(""), "", fromFamobi()) : "");
const kindOf = (k) => (k.some((x) => /racing|cars/.test(x)) ? "racing" : k.includes("sports") ? "sports" : k.some((x) => /cards|mahjong/.test(x)) ? "board" : k.some((x) => /girls|cooking|make-up|dress-up/.test(x)) ? "create" : k.includes("puzzle") || k.includes("match-3") ? "puzzle" : k.includes("action") ? "action" : "arcade");
const KINDS = { "": "Best first", new: "Newest", puzzle: "Puzzle", skill: "Skill", arcade: "Arcade", racing: "Racing", sports: "Sports", action: "Action", "match-3": "Match 3", "bubble-shooter": "Bubble shooter", cards: "Cards", girls: "Dress up and care" };
const chips = (l) => `<nav class="chips" aria-label="More categories">${l.map(([h, n, on]) => `<a class="chip ${on ? "on" : ""}" href="${h}" ${on ? 'aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`;
function home() {
  const F = get(FEATURED), used = new Set(F.map((g) => g.s)), top = inCat("popular").filter((g) => !used.has(g.s) && (!phone || g.m)).slice(0, phone ? 15 : 34);
  const strip = (l) => l.slice(0, 18).map((g) => tile(g)).join("");
  return `${finder("big")}<h1 class="skip">Games</h1><div class="wallg"><section class="feat" aria-label="Featured games"><div class="halo" aria-hidden="true">${F.map((g, i) => `<img src="${esc(wide(g))}" class="${i ? "" : "on"}" alt="" ${i ? 'loading="lazy"' : ""}>`).join("")}</div>
    ${F.map((g, i) => `<div class="fs- ${i ? "" : "on"}" ${i ? "inert" : ""} data-v="${g.v || ""}"><img src="${esc(wide(g))}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}><div class="pitch"><h2>${esc(g.t)}</h2><a class="btn pri" href="${href(g)}">${ic("play")}Play now</a></div></div>`).join("")}
    <div class="thumbs">${F.map((g, i) => `<button data-slide="${i}" class="${i ? "" : "on"}" aria-label="Show ${esc(g.t)}"><img src="${esc(square(g))}" alt=""><i></i></button>`).join("")}</div></section>${top.map((g, i) => tile(g, [1, 11, 22, 31].includes(i))).join("")}</div>`
    + shelf()
    + row("Continue playing", mine.rec.map((s) => by.get(s)).filter(Boolean).slice(0, 18).map((g) => `<div class="rec"><button class="off" data-forget="${g.s}" aria-label="Remove ${esc(g.t)}">${ic("x")}</button>${tile(g)}</div>`).join(""))
    + row("Today’s games", today().map((g) => tile(g)).join(""), "", "Seven new ones every day")
    + row("Cricket, ludo, carrom and more", get(DESI).map((g) => tile(g)).join(""))
    + ["fight", "racing", "two", "sports", "puzzle", "arcade", "board", "action", "create", "sim"].map((c) => row(CATS[c], strip(inCat(c).filter((g) => !phone || g.m)), `${ROOT}/c/${c}`)).join("")
    + `<div id="famrow">${famRow()}</div>`
    + row("More on Poki", POKI.map(out).join(""), "", "These open on Poki’s own site in a new tab");
}
function list(title, say, l, extra = "", after = "") {
  listed = l; shown = 72;
  return `${finder("big")}<div class="head"><div><h1>${title}</h1>${say ? `<p>${say}</p>` : ""}</div></div>${extra}<div class="wallg" id="wall">${grid(l.slice(0, shown))}</div>${l.length > shown ? '<div class="more"><button class="btn" data-more>Show more games</button></div>' : ""}${after}`;
}
const plain = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");
function search(q) {
  const k = plain(q), words = q.toLowerCase().split(/\s+/).filter(Boolean).map(plain).filter(Boolean);
  const rank = (g) => { const t = plain(g.t); return t.startsWith(k) ? 0 : t.includes(k) ? 1 : words.every((w) => t.includes(w)) ? 2 : words.every((w) => t.includes(w) || plain(CATS[g.c] + (g.k || "")).includes(w)) ? 3 : 9; };
  const l = (HERE ? [...G, ...only(FA || [])] : G).map((g) => [rank(g), g]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, g]) => g), p = POKI.filter(([n]) => plain(n).includes(k) || (k.length > 3 && words.some((w) => w.length > 3 && plain(n).includes(w))));
  const f = HERE ? [] : only(best(FA || []).filter((g) => plain(g.t).includes(k) || (words.length > 1 && words.every((w) => plain(g.t).includes(w))))).slice(0, 18);
  const extra = (f.length ? row("On Famobi", f.map((g) => tile(g)).join(""), "", fromFamobi()) : "") + (p.length ? row("On Poki", p.map(out).join(""), "", "These open on Poki’s own site in a new tab") : "");
  if (!l.length) return finder("big") + (extra ? `<div class="head"><h1>Results for “${esc(q)}”</h1></div>${extra}` : note("No game with that name", "Try a shorter word, such as “car”, “ball” or “chess”.", `<a class="btn pri" href="${ROOT}">See all games</a>`));
  return list(`Results for “${esc(q)}”`, `${l.length} game${l.length > 1 ? "s" : ""}`, order(l), "", extra);
}
const heart = (s) => { const on = mine.fav.includes(s); return `<button data-fav="${s}" class="${on ? "lit" : ""}" aria-pressed="${on}" aria-label="Favourite">${ic("heart")}<span>${on ? "Saved" : "Favourite"}</span></button>`; };
function game(g) {
  const a = g.o === "fa" ? [g.a] : about?.[g.s] || [], src = SRC[g.o], same = order(G.filter((x) => x.c === g.c && x !== g)), at = same.findIndex((x) => x.r > g.r), near = [...same.slice(Math.max(0, at - 5)), ...same].filter((x, i, l) => l.indexOf(x) === i);
  // Playgama shows its own cover with a play button, so on computers it opens straight away: one press either way
  const now = g.o === "pg" && !phone;
  return `<article class="gp"><div><div class="room"><div class="halo" style="--art:url('${esc(wide(g))}')"></div><div class="stageg" id="stage">${now ? "" : cover(g)}<button class="leave" data-leave aria-label="Leave full screen">${ic("x")}</button></div>
    <div class="deck"><div><h1>${esc(g.t)}</h1><p>${CATS[g.c]}</p></div>${heart(g.s)}<button data-share aria-label="Share">${ic("share")}</button>${away(g) ? "" : `<button data-reload aria-label="Restart the game">${ic("reload")}</button><button class="full" data-full>${ic("full")}Full screen</button>`}</div></div>
    ${phone && !g.m ? '<p class="hint">This game is made for a computer with a keyboard or mouse. It may not work well on a phone.</p>' : ""}
    <div class="about">${a[0] ? `<section><h2>About this game</h2><p>${esc(a[0])}</p></section>` : ""}${a[1] ? `<section><h2>How to play</h2><p>${esc(a[1])}</p></section>` : ""}<p class="src">This game runs on <a href="${src[1]}" target="_blank" rel="noopener">${src[0]}</a>, which may show its own ads.${g.b ? " It also sells optional extras. Ask a parent before buying anything." : ""}</p></div></div>
    <aside class="next"><h2>Similar games</h2>${near.slice(0, phone ? 12 : 14).map((x) => tile(x)).join("")}</aside></article>`;
}
const cover = (g) => `<div class="cover"><img class="bk" src="${esc(wide(g))}" alt=""><img class="ic" src="${esc(square(g, true))}" alt="">${away(g) ? `<a class="btn pri" href="${esc(g.u)}" target="_blank" rel="noopener">${ic("out")}Play on Famobi</a>` : `<button class="btn pri" data-play>${ic("play")}Play</button>`}</div>`;

/* ===== player ===== */
let on = null;
function play(g) {
  const s = $("#stage"); if (!s) return; $(".cover", s)?.remove(); $("iframe", s)?.remove(); $(".load", s)?.remove();
  s.insertAdjacentHTML("afterbegin", `<div class="load">Loading ${esc(g.t)}…</div><iframe src="${esc(g.u)}" title="${esc(g.t)}" sandbox="${SANDBOX}" allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope; screen-wake-lock" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`);
  const f = $("iframe", s); f.addEventListener("load", () => { $(".load", s)?.remove(); if (!document.activeElement?.matches("input")) f.focus({ preventScroll: true }); }, { once: true });
  on = g; mine.rec = [g.s, ...mine.rec.filter((x) => x !== g.s)].slice(0, 24); keep();
}
// Full screen. Phones also get a page-wide version, because iPhones have no full screen for a game; the phone's back button leaves it.
function enter() {
  const s = $("#stage"); if (!s) return; if (!$("iframe", s)) play(on || current());
  if (phone && !s.classList.contains("fs")) { s.classList.add("fs"); document.documentElement.classList.add("playing-fs"); history.pushState({ fs: 1 }, ""); }
  s.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {}); $("iframe", s)?.focus({ preventScroll: true });
}
function shut() { $("#stage")?.classList.remove("fs"); document.documentElement.classList.remove("playing-fs"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
const leave = () => (history.state?.fs ? history.back() : shut());
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && $("#stage.fs")) leave(); });
const current = () => by.get(/\/play\/([a-z0-9-]+)/.exec(location.pathname)?.[1]);

/* ===== the featured game ===== */
function clip(box, id) { // a short silent clip of the game over its picture
  if (!id || calm || $("video", box)) return; const v = document.createElement("video");
  Object.assign(v, { muted: true, loop: true, playsInline: true, src: `https://static.playgama.com/p-video/${id}/orig_length_h320.mp4` }); v.onplaying = () => v.classList.add("on"); v.onerror = () => v.remove();
  $("img", box).after(v); v.play().catch(() => {}); return v;
}
function slide(n) {
  const l = $$(".fs-"); if (!l.length) return; n = (n + l.length) % l.length;
  l.forEach((e, i) => { e.classList.toggle("on", i === n); e.inert = i !== n; if (i !== n) $("video", e)?.remove(); });
  $$(".feat .halo img").forEach((e, i) => e.classList.toggle("on", i === n)); $$(".feat .thumbs button").forEach((b, i) => b.classList.toggle("on", i === n));
  if (!phone) clip(l[n], l[n].dataset.v);
}

// the thin line under the small picture is the timer: it waits while the mouse is on the banner
document.addEventListener("animationend", (e) => { if (e.animationName === "wait") slide($$(".fs-").findIndex((x) => x.classList.contains("on")) + 1); });

/* ===== Surprise me: the pictures roll past and stop on a game ===== */
function spin() {
  const l = G.filter((g) => !phone || g.m), n = calm ? 1 : 16, pick = Array.from({ length: n }, () => l[Math.floor(Math.random() * l.length)]), g = pick[n - 1], box = $("#spin"); if (!g) return;
  box.innerHTML = `<button class="shutx" data-close aria-label="Close">${ic("x")}</button><div class="reel" style="--art:url('${esc(square(g))}')"><div class="belt" style="--n:${n - 1}">${pick.map((x) => `<img src="${esc(square(x, x === g))}" alt="">`).join("")}</div></div><div class="won"><h2 id="spinh">${esc(g.t)}</h2><p>${CATS[g.c]}</p><div class="acts"><a class="btn pri" href="${href(g)}">${ic("play")}Play</a><button class="btn" data-random>${ic("dice")}Spin again</button></div></div>`;
  if (!box.open) box.showModal();
  const belt = $(".belt", box), end = () => { box.classList.add("done"); $(".won .btn", box)?.focus({ preventScroll: true }); }; box.classList.remove("done");
  if (calm) return end(); belt.getBoundingClientRect(); belt.classList.add("go"); belt.addEventListener("transitionend", end, { once: true });
}

/* ===== addresses ===== */
history.scrollRestoration = "manual";
const spots = new Map(); let spot = history.state?.k || "0", came = location.pathname + location.search;
function go(to, replace) { spots.set(spot, scrollY); const k = replace ? spot : String(Date.now() + Math.random()); history[replace ? "replaceState" : "pushState"]({ k }, "", to); spot = k; route(); }
addEventListener("popstate", (e) => {
  if ($("#stage.fs")) { shut(); if (location.pathname + location.search === came) return; }
  if (e.state?.fs) return history.back(); // a full screen step from before
  if (location.pathname + location.search === came) return;
  spots.set(spot, scrollY); spot = e.state?.k || "0"; route(spots.get(spot) || 0);
});
function route(y = 0) {
  shut(); $("#menu").close(); $("#spin").close(); on = null; came = location.pathname + location.search;
  const path = location.pathname.replace(/\/$/, "").replace(/\/index\.html$/, ""), q = (new URLSearchParams(location.search).get("q") || "").trim(), c = /\/c\/([a-z]+)$/.exec(path)?.[1], g = path.startsWith(ROOT + "/play/") ? current() : null;
  let title = "Games";
  if (!g && !FA && path.startsWith(ROOT + "/play/famobi-")) view.innerHTML = `<div class="sk" style="height:60vh;border-radius:18px"></div>`; // its list is on the way
  else if (g) { view.innerHTML = game(g); title = g.t; if (g.o === "pg" && !phone) play(g); }
  else if (path === ROOT + "/favourites") { title = "Favourites"; const l = mine.fav.map((s) => by.get(s)).filter(Boolean); view.innerHTML = l.length ? list("Favourites", "Saved in this browser", l) : note("No favourites yet", "Open a game and press the heart to keep it here.", `<a class="btn pri" href="${ROOT}">Find a game</a>`); }
  else if (CATS[c]) { title = CATS[c]; const l = inCat(c); view.innerHTML = list(CATS[c], `${l.length} games`, l, chips(Object.entries(CATS).map(([k, n]) => [`${ROOT}/c/${k}`, n, k === c])), c === "fight" ? `<div id="bouts">${bouts()}</div>` : ""); }
  else if (path === ROOT + "/famobi" && !FA) view.innerHTML = `<div class="wallg">${'<div class="tile sk"></div>'.repeat(24)}</div>`;
  else if (path === ROOT + "/famobi") { title = "Famobi games"; const kind = new URLSearchParams(location.search).get("kind") || "", l = fam(kind === "new" ? FA : best(FA.filter((g) => !kind || g.kinds.includes(kind)))); view.innerHTML = l.length ? list("Famobi games", `${l.length} games${HERE ? "" : ". These open on Famobi’s own site in a new tab, except the few that play here."}`, l, chips(Object.entries(KINDS).map(([k, n]) => [`${ROOT}/famobi${k ? "?kind=" + k : ""}`, n, k === kind]))) : note("Famobi’s games didn’t load", "Try again in a few minutes.", `<a class="btn pri" href="${ROOT}">See all games</a>`); }
  else if (path === ROOT && q) { title = q; view.innerHTML = search(q); }
  else if (path === ROOT) { view.innerHTML = home(); even(); slide(0); }
  else view.innerHTML = note("Game not found", "It may have been removed.", `<a class="btn pri" href="${ROOT}">See all games</a>`);
  mark(); $$(".find input").forEach((i) => { if (i !== document.activeElement) i.value = q; }); document.title = `${title} | MAGNIFIED Games`; scrollTo(0, y);
}

/* ===== presses ===== */
document.addEventListener("click", async (e) => {
  if (e.target.matches("dialog")) return e.target.close(); // a press beside the menu
  if (e.target.closest("[data-random]")) { e.preventDefault(); return spin(); }
  const a = e.target.closest("a[href]");
  if (a?.getAttribute("href").startsWith("/#sign")) { try { sessionStorage.setItem("magnified:back", JSON.stringify({ to: location.pathname + location.search, at: Date.now() })); } catch { /* opens MAGNIFIED AI afterwards */ } return; }
  if (a && a.origin === location.origin && a.pathname.startsWith(ROOT) && !a.hash && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && G.length) { e.preventDefault(); go(a.pathname + a.search); return; }
  const t = e.target.closest("button"), d = t?.dataset; if (!t) return;
  if (d.move) { const s = $(".strip", t.closest(".gr")); s.scrollBy({ left: +d.move * s.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" }); }
  else if (d.menu !== undefined) { mark(); $("#menu").showModal(); }
  else if (d.close !== undefined) t.closest("dialog").close();
  else if (d.slide) slide(+d.slide);
  else if (d.more !== undefined) { const from = shown; shown += 72; $("#wall").insertAdjacentHTML("beforeend", grid(listed.slice(from, shown), from)); if (shown >= listed.length) t.parentElement.remove(); }
  else if (d.play !== undefined) { play(current()); if (phone) enter(); }
  else if (d.full !== undefined) document.fullscreenElement ? leave() : enter();
  else if (d.leave !== undefined) leave();
  else if (d.reload !== undefined) play(current());
  else if (d.forget) { mine.rec = mine.rec.filter((s) => s !== d.forget); keep(); const s = t.closest(".gr"); t.closest(".rec").remove(); if (!$(".rec", s)) s.remove(); }
  else if (d.fav) { const had = mine.fav.includes(d.fav); mine.fav = had ? mine.fav.filter((s) => s !== d.fav) : [d.fav, ...mine.fav]; keep(); t.outerHTML = heart(d.fav); $(`[data-fav="${d.fav}"]`)?.focus(); toast(had ? "Removed from favourites" : "Saved to favourites"); }
  else if (d.share !== undefined) { const u = location.origin + location.pathname; try { if (phone && navigator.share) await navigator.share({ title: current().t, url: u }); else { await navigator.clipboard.writeText(u); toast("Link copied"); } } catch { /* closed */ } }
  else if (d.again !== undefined) start();
});
let wait = 0;
document.addEventListener("input", (e) => { const i = e.target; if (!i.matches(".find input")) return; clearTimeout(wait); wait = setTimeout(() => look(i), 160); });
document.addEventListener("submit", (e) => { if (!e.target.matches(".find")) return; e.preventDefault(); clearTimeout(wait); look(e.target.q); e.target.q.blur(); });
function look(i) { // results as you type; the box on phones is drawn again with the page, so the cursor goes back into it
  const q = i.value.trim(), big = !!i.closest(".big"), had = new URLSearchParams(location.search).get("q"); if (!G.length || q === (had || "").trim()) return;
  if (current() && !q) return; go(ROOT + (q ? "?q=" + encodeURIComponent(q) : ""), had !== null);
  if (big) { const n = $(".find.big input"); if (n) { n.value = i.value; n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
}
document.addEventListener("keydown", (e) => { if (e.key === "/" && !e.target.closest("input")) { const i = $$(".find input").find((x) => x.offsetParent); if (i) { e.preventDefault(); i.focus(); i.select(); } } });
// resting on a game plays its clip
if (matchMedia("(hover: hover)").matches && !calm) {
  let at = null, t = 0, v = null; const stop = () => { clearTimeout(t); v?.remove(); v = null; at = null; };
  document.addEventListener("pointerover", (e) => { const x = e.target.closest?.(".tile"); if (x === at) return; stop(); if (!x) return; at = x; const g = by.get(x.dataset.g); if (g?.v) t = setTimeout(() => { v = clip($(".art", x), g.v); }, 350); });
  document.documentElement.addEventListener("pointerleave", stop);
}
document.addEventListener("error", (e) => { const i = e.target; if (i.tagName !== "IMG") return; const g = by.get(i.closest(".tile")?.dataset.g); if (g && !i.dataset.tried) { i.dataset.tried = 1; i.src = wide(g); } else i.style.visibility = "hidden"; }, true); // another picture of the same game, or a plain tile with its name

/* ===== signing in: the server only gives the list to people with an account ===== */
async function ask(path, again = true) {
  const r = await fetch("/api/games" + path);
  if (r.status === 401 && again) { // the sign-in lasts an hour before it has to be renewed
    try { await (await import(IDENTITY)).refreshSession(); } catch { /* signed out */ }
    return ask(path, false);
  }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.error || "Check your connection and try again."), { status: r.status });
  return d;
}
async function gate() {
  G = []; document.body.classList.add("gated"); document.title = "Sign in | MAGNIFIED Games";
  view.innerHTML = `<section class="gate"><div class="wall" aria-hidden="true"></div><div class="door">${LOGO.replaceAll("lg", "lg2")}<h1>Sign in to play</h1><p>Hundreds of free games: racing, fighting, cricket, ludo, puzzles and more. It’s free, and the same account works in MAGNIFIED AI.</p>
    <div class="acts"><a class="btn pri" href="/#signin">Sign in</a><a class="btn" href="/#signup">Create an account</a></div><a class="link" href="/">Back to MAGNIFIED AI</a></div></section>`;
  const l = (await famobi).games.slice(0, 40), w = $(".wall"); if (w) w.innerHTML = l.map((g) => `<img src="${esc(g.q)}" alt="" decoding="async">`).join("");
}
let famobi;
async function start() {
  frame(); view.innerHTML = `<div class="wallg">${'<div class="tile sk"></div>'.repeat(40)}</div>`;
  famobi = fetch("/api/famobi").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((d) => d || { here: false, aid: "", games: [] });
  try { G = await ask(""); }
  catch (e) { if (e.status === 401) return gate(); view.innerHTML = note(e.status === 403 ? "This account can’t play" : "The games didn’t load", esc(e.message), e.status === 403 ? '<a class="btn" href="/">Back to MAGNIFIED AI</a>' : '<button class="btn" data-again>Try again</button>'); return; }
  by = new Map(G.map((g) => [g.s, g]));
  import(IDENTITY).then((id) => id.getUser()).then((u) => { me = u; const i = $(".who i"); if (u && i) i.textContent = (u.name || u.email || "?")[0].toUpperCase(); }).catch(() => {});
  famobi.then((d) => {
    HERE = d.here === true; FA = d.games.map((g, i) => ({ s: "famobi-" + g.s, id: g.s, t: g.t, i: g.i, q: g.q, a: g.a, kinds: g.k, k: g.k.join(" "), c: kindOf(g.k), u: `https://play.famobi.com/${g.s}${d.aid ? "/" + d.aid : ""}`, o: "fa", m: 1, r: 9999 + i }));
    for (const g of FA) by.set(g.s, g);
    const path = location.pathname, q = new URLSearchParams(location.search).get("q"); if ($("#famrow")) $("#famrow").innerHTML = famRow(); if ($("#bouts")) $("#bouts").innerHTML = bouts();
    if (/\/famobi\/?$|\/play\/famobi-|\/favourites\/?$/.test(path) || (path.replace(/\/$/, "") === ROOT && FA.length && q && !$("#wall .tile:focus"))) route(scrollY);
  });
  const texts = ask("/about").then((a) => { about = a; }, () => {});
  if (current()) await texts; route();
}
start();
