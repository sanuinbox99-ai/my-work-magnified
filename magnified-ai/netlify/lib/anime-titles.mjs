// Title rules for channels that write their titles in their own way (Gundam, Beyblade, Vanguard, It's Anime, Kodansha).
// Each reader takes a title and its length in seconds and gives back the same shape as parseTitle in anime-parse.mjs, or { skip } / { unclear }.
// They are strict on purpose: these channels also carry adverts, tournaments and motion comics, so only known patterns count.

const clean = (s) => String(s).normalize("NFKC").replace(/[’ʼ‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const trim = (s) => String(s || "").replace(/^[\s|:•・~–—-]+|[\s|:•・]+$|\s[–—-]+\s*$/g, "").trim();
const make = (name, x) => ({ name, extra: "", season: null, ep: null, abs: null, epEnd: null, part: null, lang: "en-sub", kind: "episode", epTitle: "", own: true, ...x });
// "Ep. 1-3" is three episodes in one video; a longer run is a whole season and is listed under the full videos.
const run = (name, a, b, x) => (b > a + 3 ? make(name, { ...x, kind: "full", extra: `Episodes ${a}–${b}`, epTitle: "" }) : make(name, { ...x, ep: a, epEnd: b > a ? b : null }));

const all = (season) => (season ? `Season ${season}, all episodes` : "All episodes");

/* ===== Gundam: "【EN Dub】Mobile Suit Gundam SEED - Episode12", "... the Witch from Mercury #6 "A Gloomy Song"(EN dub)" ===== */
const GUNDAM = [
  [/^Mobile Suit Gundam SEED DESTINY\b/i, "Mobile Suit Gundam SEED DESTINY"], [/^Mobile Suit Gundam SEED\b(?! (?:ECLIPSE|FREEDOM))/i, "Mobile Suit Gundam SEED"], [/^After War Gundam X\b/i, "After War Gundam X"],
  [/^Mobile Suit Gundam:? the Witch from Mercury/i, "Mobile Suit Gundam: The Witch from Mercury"], [/^Mobile Suit Gundam Unicorn RE:0096/i, "Mobile Suit Gundam Unicorn RE:0096"]
];
export function gundam(raw, secs) {
  if (secs < 1200 || secs > 2400) return { skip: "other" };
  const dub = /EN\s*dub/i.test(raw), t = clean(raw).replace(/^【[^】]*】\s*/, ""), known = GUNDAM.find(([re]) => re.test(t));
  if (!known) return { skip: "other" };
  const m = /(?:Episode\s*|#\s*)(\d{1,3})\b\s*:?\s*([^(]*)/i.exec(t), lang = dub ? "en-dub" : "en-sub";
  if (!m) return /PROLOGUE/i.test(t) ? make(known[1], { ep: 0, lang, epTitle: "Prologue" }) : { skip: "other" };
  return make(known[1], { ep: +m[1], lang, epTitle: trim(m[2].replace(/"/g, "")) });
}

/* ===== Beyblade (English dub): "BEYBLADE BURST TURBO Episode 9 : Swirling Inferno!", "BEYBLADE VFORCE | Ep.5 ... | Ep.6 ..." ===== */
const BEYS = { "": "Beyblade", VFORCE: "Beyblade V-Force", GREVOLUTION: "Beyblade G-Revolution", X: "Beyblade X", BURST: "Beyblade Burst" };
export function beyblade(raw, secs) {
  if (secs < 900 || secs > 3600) return { skip: "other" };
  const m = /^BEYBLADE\s*(BURST(?: (?:EVOLUTION|TURBO|RISE|SURGE|QUADDRIVE|QUADSTRIKE))?|X|V-?FORCE|G-?REVOLUTION|METAL (?:FUSION|MASTERS|FURY))?\s*(?:\|\s*NEW EPISODE!?\s*)?\|?\s*(?:Episode|Ep\.?)\s*(\d{1,3})\s*[:.]?\s*(.*)$/i.exec(clean(raw));
  if (!m) return { skip: "other" };
  const key = (m[1] || "").toUpperCase().replace("-", ""), name = BEYS[key] || "Beyblade " + key.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()).replace(/Quad(d|s)/, (_, c) => "Quad" + c.toUpperCase());
  const two = /\|\s*Ep\.?\s*(\d{1,3})\b/i.exec(m[3]);
  return make(name, { ep: +m[2], epEnd: two && +two[1] === +m[2] + 1 ? +two[1] : null, lang: "en-dub", epTitle: two ? "" : trim(m[3].split("|")[0].replace(/"/g, "")) });
}

/* ===== Cardfight!! Vanguard: "[Sub][TURN 20] Cardfight!! Vanguard G NEXT Official Animation - Unyielding Pirate" ===== */
// The word in the brackets tells which of the older series it is. A series with sequels becomes one show with seasons.
const V = "Cardfight!! Vanguard";
export function vanguard(raw, secs) {
  if (secs < 1200 || secs > 6000) return { skip: "other" };
  const m = /^(?:\[Re-upload\]\s*)?(\[Sub(?:bed)?\])?\s*(?:\[S(\d)\])?\s*\[(?:(EXTRA) TURN|(Episode|Image|TURN|Remind|if|Dimension) (\d{1,3})(?:[-+](\d{1,3}))?(?: Special)?)\]\s*Cardfight!! Vanguard\b\s*(.*)$/i.exec(clean(raw));
  if (!m) return { skip: "other" };
  const [head, ...rest] = m[7].split(/\s-\s|^-\s/), kind = (m[4] || "turn").toLowerCase(), set = trim(head.replace(/\([^)]*\)|\[[^\]]*\]|Official Animation/gi, "")), n = m[3] ? 24 : +m[5];
  let name = V, season = null, s = /\bS(\d)$/.exec(set);
  if (/^G\b/.test(set)) { name = V + " G"; season = /NEXT/.test(set) ? 3 : /^G Z/.test(set) ? 4 : /GIRS|Stride/i.test(set) ? 2 : 1; }
  else if (/^overDress/i.test(set)) { name = V + " overDress"; season = +(m[2] || 1); }
  else if (/^will\+Dress/i.test(set)) { name = V + " will+Dress"; season = s ? +s[1] : 1; }
  else if (/^Divinez/i.test(set)) { name = V + " Divinez"; season = /DELUXE Arc/i.test(set) ? 3 : /DELUXE Finals/i.test(set) ? 4 : /Parallactic/i.test(set) ? 5 : s ? +s[1] : 1; }
  else if (kind !== "episode") { name = V + " (2018)"; season = { image: 1, dimension: 2, remind: 3, if: 4 }[kind]; if (!season) return { unclear: true }; }
  else if (set && !/^(?:Asia Circuit|Link Joker)/i.test(set)) return { unclear: true };
  return make(name, { season, ep: n, epEnd: +m[6] > n ? +m[6] : null, lang: m[1] ? "en-sub" : "en-dub", epTitle: trim(rest.join(" - ")) });
}

/* ===== It's Anime (REMOW): "Full Episode 03 | UNDER NINJA | It's Anime", "YOUR FORMA EP3 • Pursuit | MULTI-SUB", "...: Season 1 Complete" ===== */
export function itsAnime(raw, secs) {
  let t = clean(raw).replace(/〜|～/g, "~"), m;
  if (secs < 900 || /[\uac00-\ud7a3]/.test(t) || /tomodachi talks|recap|audio drama|endurance|interview|a look inside|staff|LIAR GAME/i.test(t)) return { skip: "other" };
  const lang = /ENG DUB/i.test(t) ? "en-dub" : "en-sub";
  t = t.replace(/^(?:Classic 80's Anime|NEW Cooking Anime \d+|Hunting Gods\?) \| |^New Arc: |^BINGE WATCH: |^【BINGE WATCH】|^\[COMPLETE\] /i, "");
  const show = (s) => { // takes the season out of the name: "TOUGEN ANKI: Nikko Kegon Falls Arc (S2)" -> ["TOUGEN ANKI", 2]
    let season = null; s = s.replace(/\s*\(?\bS(\d)\)?\s*$|:?\s*(\d)(?:st|nd|rd) Season.*$|: Season (\d)$/i, (_, a, b, c) => { season = +(a || b || c); return ""; });
    return [trim(s).replace(/^未ル\(Miru\)/, "MIRU").replace(/^TOUGEN ANKI:.*/, "TOUGEN ANKI").replace(/^Gag Manga Biyori Plus$/, "Gag Manga Biyori").replace(/^There's No Freaking Way I'll be/i, "There's No Freaking Way I'll Be"), season];
  };
  if ((m = /^Full (?:Episode|EP) (\d{1,3})(?:[-~](\d{1,3}))?\s*\|\s*(.+?)\s*\|\s*It's Anime/i.exec(t))) return run(show(m[3])[0], +m[1], +(m[2] || m[1]), { lang });
  if ((m = /^(.+?)\s*S(\d):E(\d{1,3})\s*[•・]\s*([^|[]*)/i.exec(t))) return make(show(m[1])[0], { season: +m[2], ep: +m[3], lang, epTitle: trim(m[4]) });
  if ((m = /^(.+?)[\s|]+(?:EP|Episodes?)\s?(\d{1,3})(?:[-~](\d{1,3}))?(?:\s*[•・]\s*([^|[]*))?\s*(?:\||$)/i.exec(t))) { const [name, season] = show(trim(m[1])); return run(name, +m[2], +(m[3] || m[2]), { season, lang, epTitle: trim(m[4]) }); }
  if ((m = /^(.+?): (?:Season (\d) Complete|The Complete Series)/i.exec(t))) return make(show(m[1])[0], { season: m[2] ? +m[2] : null, kind: "full", lang, epTitle: all(m[2]) });
  if ((m = /^(.+?)(?: \(\d{4}\) Complete)? \| (?:FULL (?:EPISODES|SERIES)|ENG SUB)/i.exec(t))) { const [name, season] = show(m[1]); return make(name, { season, kind: "full", lang, epTitle: all(season) }); }
  return { skip: "other" };
}

/* ===== Anime Manga Official (Kodansha): "Full Movie | AKIRA (English Sub)", "Full Anime | The Fable | Season 1 Ep.1~25 (English Dub)" ===== */
// "EP5-6 | Attack on Titan" on this channel is a motion comic, not the anime, so only the two "Full" kinds count.
const FILMS = [[/^Attack on Titan Part 1/i, "Attack on Titan: Guren no Yumiya"], [/^Attack on Titan Part 2/i, "Attack on Titan: Jiyuu no Tsubasa"], [/^Attack on Titan Season 2 the Movie/i, "Attack on Titan: The Roar of Awakening"], [/^FAIRY TAIL THE MOVIE: Dragon Cry/i, "Fairy Tail the Movie: Dragon Cry"], [/^FAIRY TAIL THE MOVIE: Phoenix Priestess/i, "Fairy Tail the Movie: Phoenix Priestess"]];
export function kodansha(raw, secs) {
  const t = clean(raw).replace(/"/g, ""); let m;
  if (secs < 1200 || !/Full (?:Anime|Movie)/i.test(t)) return { skip: "other" };
  const lang = /English Dub/i.test(t) ? "en-dub" : /English Sub/i.test(t) ? "en-sub" : /[繁简]體?体?中文/.test(t) ? "zh-sub" : "";
  if (!lang) return { skip: "language" };
  if ((m = /^Full Movie\s*\|\s*(.+?)\s*\(/i.exec(t))) return make((FILMS.find(([re]) => re.test(m[1])) || [0, trim(m[1])])[1], { lang, kind: "special", epTitle: "Full movie" });
  if ((m = /^\[Ep\.(\d+)\] (.+?) \|/i.exec(t))) return make(/^YOU CAN'T BE IN A Rom-Com/i.test(m[2]) ? "You Can't Be in a Rom-Com with Your Childhood Friends!" : trim(m[2]), { ep: +m[1], lang });
  if (!(m = /^Full Anime\s*\|\s*(.+?)(?:\s*[|-])?\s*(?:(Final Season)(?: Part \d)?|Season (\d))?\s*(?:Ep\.(\d+)(?:~(\d+))?.*)?\s*(?:\(|\|)/i.exec(t))) return { unclear: true };
  const name = trim(m[1].replace(/\s*\([^)]*\)/g, "")).replace(/^GACHIAKUTA$/, "Gachiakuta").replace(/^MUSHI-SHI$/, "Mushi-Shi"), season = m[2] ? 4 : m[3] ? +m[3] : null;
  return m[4] ? run(name, +m[4], +(m[5] || m[4]), { season, lang }) : make(name, { season, lang, kind: "full", epTitle: all(season) });
}
