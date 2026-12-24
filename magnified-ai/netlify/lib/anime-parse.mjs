// Sorts the official channels' YouTube videos into shows, seasons and episodes using their titles.
// Pure functions only (no network or database), so the rules can be checked against real titles on their own.

import { gundam, beyblade, vanguard, itsAnime, kodansha } from "./anime-titles.mjs";

export const CHANNELS = {
  UCYYhAzgWuxPauRXdPpLAX3Q: { name: "Muse India", handle: "@MuseIndiaChannel", rank: 1 },
  UCA9nLwuoOjfMJMNt6fG5Rlw: { name: "Muse Hindi Dub", handle: "@Muse_HindiDub", rank: 0 },
  UC2R8r6G52fnBe6dSS1Gy4yQ: { name: "Muse IN Collection", handle: "@MuseINCollection", rank: 2 },
  UC67pLBZ_z4Gd46t6mW7uHjA: { name: "Ani-One India", handle: "@AniOneIN", rank: 1 },
  "UCGbshtvS9t-8CW11W7TooQg": { name: "Muse Asia", handle: "@MuseAsia", rank: 3 },
  UC0wNSTMWIL3qaorLx0jie6A: { name: "Ani-One Asia", handle: "@AniOneAsia", rank: 4 },
  // The Pokémon Company's channels: one language each, which their titles don't say ("only" = Pokémon episodes and nothing else)
  UCm1hOHNgH6x8MF22676CmZA: { name: "Pokémon Asia (Hindi)", handle: "@pokemonasiahindiofficial", rank: 1, only: "hi-dub" },
  UCHXCmuvYb1evPqKaaDs0GBQ: { name: "Pokémon Asia (Tamil)", handle: "@pokemonasiatamilofficial", rank: 1, only: "ta-dub" },
  "UC_jZH5w5iZDk3lWhrHigMZw": { name: "Pokémon Asia (Telugu)", handle: "@pokemonteluguofficial", rank: 1, only: "te-dub" },
  UC6KQ63vWTffadkKgyy85_ng: { name: "Pokémon Asia (Bengali)", handle: "@pokemonasiabengaliofficial", rank: 1, only: "bn-dub" },
  // The makers' own channels. Their titles follow their own patterns, so each has its own reader in anime-titles.mjs.
  "UCejtUitnpnf8Be-v5NuDSLw": { name: "Gundam Channel", handle: "@GundamInfo", rank: 5, read: gundam },
  UCktgoAFaL39_rYfiMZiD9jw: { name: "Beyblade English", handle: "@beybladeofficial", rank: 5, read: beyblade },
  UCyaL8QllDEAYiqpFz0tBWog: { name: "Cardfight!! Vanguard", handle: "@cardfightvanguard", rank: 5, read: vanguard },
  UCsj_CYajUSQ2ca8bYCMan9g: { name: "It's Anime", handle: "@itsanimejp", rank: 5, read: itsAnime },
  "UCsOtSH0C-hdkaFFDKAxb-jw": { name: "Anime Manga Official (Kodansha)", handle: "@animemangaofficial", rank: 5, read: kodansha }
};
// Raise this when the channels or the rules below change: the site then updates its list by itself after a deploy.
export const RULES = "3";
// Language codes: what you hear for a dub, what you read for a sub.
export const LANGS = {
  "hi-dub": "Hindi Dub", "ta-dub": "Tamil Dub", "te-dub": "Telugu Dub", "bn-dub": "Bengali Dub", "en-dub": "English Dub",
  "en-sub": "English Sub", "hi-sub": "Hindi Sub", "zh-sub": "Chinese Sub", "zh-dub": "Chinese Dub"
};

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/, CJK_G = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+/g;
const letters = (s) => (s.match(/[A-Za-z]/g) || []).length;
const latin = (s) => letters(s) >= 2 && !CJK.test(s);
export const seconds = (d) => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || ""); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };
export const keyOf = (s) => s.normalize("NFKD").toLowerCase().replace(/[×✕]/g, "x").replace(/&/g, "and").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]+/g, "");
// Same show, slightly different wording ("Lucifer and (the) Biscuit Hammer"): small words don't count.
export const showKey = (s) => { const k = keyOf(s.normalize("NFKC").replace(/[’ʼ‘]/g, "'").replace(/(^|[\s(-])(?:the|an?|so)(?=\s)/gi, "$1 ")); return k.length >= 2 ? k : keyOf(s); };
const HAN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
function num(s) { // "12", "26.5" or a Chinese number up to 99
  if (/^[\d.]+$/.test(s)) return +s;
  const [a, b] = s.split("十");
  return s.includes("十") ? (a ? HAN[a] || 0 : 1) * 10 + (b ? HAN[b] || 0 : 0) : [...s].reduce((n, c) => n * 10 + (HAN[c] || 0), 0);
}
const ROMAN = { II: 2, III: 3, IV: 4, V: 5, VI: 6 };
const WORDS = { second: 2, third: 3, fourth: 4, fifth: 5 };

// Takes season wording out of a name: "Goblin Slayer II" -> ["Goblin Slayer", 2]
export function splitSeason(name) {
  let season = null, m;
  const take = (re, val) => { if (season === null && (m = re.exec(name))) { season = val(m); name = name.slice(0, m.index) + " " + name.slice(m.index + m[0].length); } };
  name = name.replace(/[(\[]?第[一二三四\d]季度[)\]]?/g, " ").replace(/[(\[]?\bcour[\s-]*\d(\s*(to|-|&)\s*\d)?[)\]]?/gi, " "); // half-seasons share one numbering
  take(/[(\[]?\bseason[\s\-_]*(\d{1,2})\b[)\]]?/i, (x) => +x[1]);
  take(/[(\[]?\b(\d)(?:st|nd|rd|th)[\s-]+season\b[)\]]?/i, (x) => +x[1]);
  take(/[(\[]?-?\s*\b(second|third|fourth|fifth)[\s-]+season\b\s*-?[)\]]?/i, (x) => WORDS[x[1].toLowerCase()]);
  take(/[(\[]?第\s*([一二三四五六七八九十\d]+)\s*[季期][)\]]?/, (x) => num(x[1]));
  take(/[(\[]?\bS(\d{1,2})\b[)\]]?(?=\s|$|[-:|])/, (x) => +x[1]);
  take(/\s(II|III|IV|V|VI)\s*$/, (x) => ROMAN[x[1]]);
  return [tidy(name), season];
}
const tidy = (s) => s.replace(/[(\[]\s*[)\]]/g, " ").replace(/_ /g, ": ").replace(/\s+/g, " ").replace(/^[\s|\-–—:,・·&]+|[\s|\-–—:,・·&]+$/g, "").trim();

const LANG_TAGS = [
  [/\bhindi\s*dub\b|【\s*hindi\s*】/i, "hi-dub"], [/\btamil\s*dub\b/i, "ta-dub"], [/\btelugu\s*dub\b/i, "te-dub"],
  [/\b(?:english|eng?)\s*dub\b/i, "en-dub"], [/粵語(?:配音|原聲)|粤语|國語配音|国语配音|中文配音/, "zh-dub"],
  [/\bhindi\s*sub\b|हिन्दी/i, "hi-sub"], [/\b(?:english|eng?)\s*sub(?:title)?s?\b|\[eng\]/i, "en-sub"], [/中字|繁中|繁體中文|简中|中文字幕/, "zh-sub"]
];
const DROP = [ // wording that is never part of a show's name
  /[|\-]?\s*Muse IN\b/gi, /【\s*Ani-?\s*One[^】]*】/gi, /\[\s*Ani-?\s*One[^\]】]*[\]】]/gi,
  /[⟪《【\[(]\s*(?:hindi|tamil|telugu|english|eng?)\s*(?:dub|sub(?:title)?s?)?(?:\s*\/\s*JP\s*Dub)?\s*[⟫》】\])]?/gi,
  /\[हिन्दी[^\]]*\]/g, /[(\[]?\s*(?:繁中字幕|日語原聲|日語配音|繁體中文字幕|粵語配音)[^)\]]*[)\]]?/g, /【[^】]*中字】?/g, /[(\[]EN\/中字[)\]]/g, /\((?:Web ?版|Web Version|TV Series|無修正版|无修正版|Uncensored|修改版|新编集版|新?ED编辑版|New ED Version|ENCORE|Full|JP Dub)\)/gi,
  /\[?\b20\d\d\s+(?:jan|apr|jul|oct)[a-z]*(?:\s+anime)?\]/gi, /\((?:Limited-Time Broadcast|Full Series)\)/gi, /[【(\[]\s*(?:Content Warning|Special Premiere|Limited Time|Edited Video|Sequel of Kamen Rider W|Halloween Special|假面骑士W续作|限時公開|限时公开)\s*[】)\]]/gi, /\(S\d\s*(?:\+|&|-)\s*(?:S\d|Part \d|OVA)[^)]*\)/gi, /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D\u034F]/gu
];
const PROMO = /\bPV\s*\d*\b|preview|priview|\breview\b|trailer|teaser|highlight|精華|精华|片段|預告|预告|\bon live\b|直播|live stream|\blive\b.*\bwatch|announcement|giveaway|interview|\bcast\b|\bclip|best scene|theme song|\blyrics?\b|\bMV\b|\bOP\d?\b|\bED\d?\b|opening|ending (?:theme|song)|主題曲|片頭|片尾|reaction|\bnews\b|資訊|小教室|聲優|出去玩|感謝|anniversary|\bx micho|online fest|unboxing|promotion|message|coming soon|角色|訪問|花絮|開箱|\brecap\b|commentary|podcast|\bqna\b|\bq&a\b|見面會|talk show|現場|声优|特番|宣傳|宣传/i;
const FULL = /complete(?:d)?\s+(?:series|arc|season)|\bfull\s+series\b|\bfull\s+season\b|\bmarathon\b|全集|一口氣/i;
const SPECIAL = /\b(OVA|OAD|OAV|movie|special|SP\d?|compilation|summar\w+|arc|part)\b|劇場版|剧场版|總集篇|特別篇|特别篇/i;
const EXTRA = /\s*[-–:(\[|]*\s*(?:the\s+movie\b|S\d\s*(?:OVA|OAD)|(?:OVA|OAD|OAV|SP|Special(?: Episode| Premiere)?|劇場版|剧场版|總集篇|特別篇|特别篇)(?![a-z])).*$/i; // "- OVA 2", "(OVA)", "the Movie: ..."

const N = "0*(\\d{1,4}(?:\\.5)?)", EP = [
  new RegExp(`第\\s*(\\d{1,4}(?:\\.5)?|[一二三四五六七八九十]+)\\s*(?:[-~]\\s*(\\d+)\\s*)?[集話话回]`),
  new RegExp(`(?:报告|\\bLV\\.)\\s*(\\d{2})`),
  new RegExp(`\\bEpisodes?[\\s\\-#:_]*${N}(?:\\s*[-~&]\\s*${N})?`, "i"),
  new RegExp(`(?:^|[\\s|(\\]⟫》_-])EP?[.:\\s\\-#]*${N}\\b(?:\\s*[-~&]\\s*${N})?`, "i"),
  new RegExp(`#\\s*${N}(?:\\s*[-~&]\\s*#?${N})?`)
];

// Pokémon titles all look alike: "Pokémon: Indigo League एपिसोड 5: Showdown in Pewter City | Pokémon Asia Official (Hindi)".
// The channels also carry game tournaments and short clips, so only a known series with an episode number counts.
const POKEMON = /^(?:Pok[eé]mon:? (?:the Series: )?)(Indigo League|Adventures in the Orange Islands|The Johto Journeys|Diamond and Pearl(?:: Battle Dimension)?|XYZ|XY|Journeys|Master Journeys|Ultimate Journeys|Horizons|The Arceus Chronicles|[A-Z][A-Za-z&' ]+?)(?=\s*(?:[|:]|[^\x00-\x7f]|Episode|Ep\b|$))/i;
const POKEMON_EP = /(?:Episode|Ep\.?|एपिसोड|எபிசோட்|భాగం|ఎపిసోడ్|পর্ব)\s*(\d{1,3})/i;
export function parsePokemon(raw, secs, lang) {
  const t = raw.normalize("NFC").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]/gu, " ").replace(/\s+/g, " ").replace(/^[\s"“]+/, "").trim();
  if (secs < 900 || secs > 7200 || /unite|tournament|championship|league (?:day|20)|playoff|qualifier|\bTCG\b|\bVGC\b/i.test(t)) return { skip: "promo" };
  const m = POKEMON.exec(t); if (!m) return { skip: "other" };
  const series = m[1].trim(), season = /Season (\d)/i.exec(t) || (/^Horizons$/i.test(series) && [0, 1]);
  // the one episode published without its number: "Legend? Go! Friends? Go!", the second of Journeys
  const e = POKEMON_EP.exec(t) || (/^Journeys$/i.test(series) && /\?[^|]*![^|]*\?[^|]*!/.test(t) ? Object.assign(["", "2"], { index: t.length }) : null);
  if (!e && !/Special Episode|Arceus/i.test(t)) return { unclear: true };
  const after = e ? t.slice(e.index + e[0].length).split("|") : [], own = after.map((x) => tidy(x.replace(/^-ஐ/, ""))).filter((x) => x && !/^Pok[eé]mon Asia/i.test(x))[0] || "";
  return { name: "Pokémon" + (/^XY/i.test(series) ? " the Series: " : /Journeys$|^Horizons/i.test(series) && !/^The/i.test(series) ? " " : ": ") + series, extra: "", season: season ? +season[1] : null, ep: e ? +e[1] : null, abs: null, epEnd: null, part: null, lang, kind: e ? "episode" : "special", epTitle: /[A-Za-z]{3}/.test(own) ? own : "" };
}

// One video -> { skip } | { unclear } | { name, season, ep, abs, epEnd, lang, kind, part, epTitle }
export function parseTitle(raw, { secs, channel }) {
  let t = raw.normalize("NFKC").replace(/〈/g, "《").replace(/〉/g, "》");
  if (!secs || secs < 120) return { skip: "short" };
  const langs = LANG_TAGS.filter(([re]) => re.test(t)).map(([, l]) => l);
  const tagged = langs.length > 0; let full = FULL.test(t);
  let lang = langs[0] || (CJK.test(t) ? "zh-sub" : "en-sub");
  // names are often inside brackets that promo words must not be searched in ("Love Live!", "The Ending")
  const outside = t.replace(/《[^》]*》|⟪[^⟫]*⟫/g, " ");
  if (/on live|直播|live stream|小教室|精華|精华|片段|幕後|製作室|room tour|發表會|座談會|1 hour loop/i.test(t)) return { skip: "promo" };
  if (/\b(thai|indonesian?|malay|tagalog|vietnamese|arabic)\s*(dub|sub)/i.test(t)) return { skip: "language" };
  for (const re of DROP) t = t.replace(re, " ");

  let season = null, ep = null, abs = null, epEnd = null, part = null, m;
  if ((m = /[(\[]?\s*\bS(\d{1,2})\s*E[P.]?\s*(\d{1,4}(?:\.5)?)\b\s*[)\]]?/i.exec(t))) { season = +m[1]; ep = +m[2]; t = t.slice(0, m.index) + " " + t.slice(m.index + m[0].length); }
  else if ((m = /\(\s*EP\s*(\d{1,4})\s*\)/i.exec(t)) && /episode\s*\d/i.test(t)) { abs = +m[1]; t = t.replace(m[0], " "); }
  let head = t, tail = "";
  for (const re of EP) {
    if (!(m = re.exec(t))) continue;
    const n = num(m[1]);
    if (ep === null) ep = n; else abs = n;
    if (m[2] && +m[2] > n && +m[2] - n < 30) epEnd = +m[2];
    head = t.slice(0, m.index); tail = t.slice(m.index + m[0].length);
    break;
  }
  if (ep === null && !full && secs > 9000 && !PROMO.test(outside)) full = true; // several hours long: a whole arc or season
  if (ep !== null && !tidy(head)) { head = tail; tail = ""; }
  const arcs = [];
  if (ep === null && full) head = t.replace(/[【\[(][^】\])]*(?:complete|full|marathon)[^】\])]*[】\])]/i, " ").replace(FULL, " ").replace(/[【(]([^】)]*\barcs?\b[^】)]*)[】)]?/gi, (_, a) => { arcs.push(tidy(a)); return " "; });
  else if (FULL.test(head)) head = head.replace(/[【\[(][^】\])]*(?:complete|full)[^】\])]*[】\])]/i, " ");
  if (ep === null && !full) {
    if (PROMO.test(outside) || secs < 600) return { skip: "promo" };
    if (!tagged || (secs < 3000 && !SPECIAL.test(t))) return tagged ? { unclear: true } : { skip: "other" };
  }
  if (ep !== null && !tagged && (PROMO.test(outside) || secs < 600)) return { skip: "promo" };
  if (ep !== null && /preview|priview|\breview\b|highlight|\bPV\b/i.test(outside)) return { skip: "promo" };

  // the name: inside 《》 or ⟪⟫ when used, otherwise everything before the episode number
  const box = [...head.matchAll(/[《⟪]([^》⟫]*)[》⟫]?/g)].map((x) => x[1].trim()).filter(Boolean);
  let name = head, extra = "";
  if (box.length) { name = box[0]; extra = tidy(head.replace(/[《⟪][^》⟫]*[》⟫]?/, " ").replace(/[《⟪》⟫]/g, " ")); }
  else { const seg = head.split("|").map(tidy).filter((x) => letters(x) >= 2 || CJK.test(x) || /\d/.test(x)); if (seg.length) { name = seg[0]; extra = seg.slice(1).join(" "); } }
  name = name.replace(/【([^】]*)】/g, "$1 ").replace(/【|】/g, " ");
  if ((m = /[(\[]?\bPart[\s-]*(\d)\b[)\]]?/i.exec(name)) && !/^\s*part/i.test(name)) { part = +m[1]; name = name.replace(m[0], " "); }
  if (!box.length) name = name.replace(/\s+EP?\s*\d{1,3}\s*$/i, " ");
  if (ep === null && !full) { const x = EXTRA.exec(name); if (x && x.index >= 3) { extra = tidy(name.slice(x.index).replace(/^[\s\-–:(\[|]+/, "")) + (extra ? " " + extra : ""); name = name.slice(0, x.index); } }
  let [base, s1] = splitSeason(name); const [rest, s2] = splitSeason(extra);
  if (/^(?:ova|oad|sp|episodesp)\d*$/.test(keyOf(base))) base = "";
  if (season === null) season = s1 ?? s2;
  if (!base || keyOf(base).length < 2) return secs >= 600 ? { unclear: true } : { skip: "other" };
  const kind = ep !== null ? "episode" : full ? "full" : "special";
  const quoted = /"([^"]{3,80})"|【([^】]{2,60})】/.exec(tail);
  return { name: base, extra: arcs.join(", ") || rest, season, ep, abs, epEnd, part, lang, kind, epTitle: quoted ? tidy(quoted[1] || quoted[2]) : "" };
}

// "學園奶爸 (School Babysitters)" -> { en: "School Babysitters", zh: "學園奶爸" }
export function names(name) {
  if (!CJK.test(name)) return { en: name, zh: "" };
  const inside = [...name.matchAll(/[(\[]([^)\]]+)[)\]]?/g)].map((m) => tidy(m[1])).find((x) => latin(x) && letters(x) >= 3);
  if (inside) return { en: inside, zh: tidy(name.replace(/[(\[][^)\]]*[)\]]?/g, " ")) };
  const m = /^([^\u3040-\u30ff\u3400-\u9fff]{4,}?)\s+[\u3040-\u30ff\u3400-\u9fff]/.exec(name) || /[\u3040-\u30ff\u3400-\u9fff]\s+([^\u3040-\u30ff\u3400-\u9fff]{5,})$/.exec(name);
  if (m && letters(m[1]) >= 4) return { en: tidy(m[1]), zh: tidy(name.replace(m[1], " ")), weak: true };
  return { en: "", zh: name };
}

// The channels name many playlists in both languages; this gives Chinese-titled episodes their English name.
export function aliasesFrom(playlistTitles) {
  const map = new Map();
  for (const raw of playlistTitles) {
    let t = raw.normalize("NFKC"); for (const re of DROP) t = t.replace(re, " ");
    if (PROMO.test(t.replace(/《[^》]*》/g, " "))) continue;
    const parts = t.split(/[|《》]/).map(tidy).filter(Boolean).map((p) => splitSeason(p)[0]).filter(Boolean);
    const en = parts.find((p) => latin(p) && letters(p) >= 3), zh = parts.filter((p) => CJK.test(p));
    if (en) for (const z of zh) if (!map.has(keyOf(z))) map.set(keyOf(z), en);
  }
  return map;
}
// Names the rules can't work out by themselves: [title, show it belongs to, season when the title gives none]
const FIXED = new Map([
  ["BLUE LOCK VS. U-20 JAPAN", "BLUE LOCK", 2], ["藍色監獄 VS. U-20 日本代表隊", "BLUE LOCK", 2], ["SPYxFAMILY", "SPY×FAMILY"], ["SPYxFAMILY CODE: White", "SPY×FAMILY"], ["HUNTERxHUNTER", "HUNTER×HUNTER"],
  ["JUJUTSU KAISEN The Culling Game Part 1", "JUJUTSU KAISEN"], ["JUJUTSU KAISEN The Culling Game", "JUJUTSU KAISEN"], ["Attack on Titan The Final Season", "Attack on Titan", 4], ["Attack on Titan Final Season", "Attack on Titan", 4],
  ["JoJo's Bizarre Adventure: Phantom Blood", "JoJo's Bizarre Adventure", 1], ["JoJo's Bizarre Adventure: Battle Tendency", "JoJo's Bizarre Adventure", 1], ["JoJo's Bizarre Adventure (Phantom Blood / Battle Tendency)", "JoJo's Bizarre Adventure", 1],
  ["JoJo's Bizarre Adventure (Stardust Crusaders)", "JoJo's Bizarre Adventure", 2], ["JoJo's Bizarre Adventure (Diamond is Unbreakable)", "JoJo's Bizarre Adventure", 3], ["JoJo's Bizarre Adventure (Golden Wind)", "JoJo's Bizarre Adventure", 4],
  ["BLEACH: Thousand-Year Blood War - The Separation", "BLEACH: Thousand-Year Blood War"], ["BLEACH: Thousand-Year Blood War - The Conflict", "BLEACH: Thousand-Year Blood War"], ["BLEACH: Thousand-Year Blood War - The Calamity", "BLEACH: Thousand-Year Blood War"],
  ["Campfire Cooking in Another World", "Campfire Cooking in Another World with My Absurd Skill"], ["Failure Frame: I Became the Strongest and Annihilated Everything with Low-Level Spells", "Failure Frame"],
  ["Reborn to Master the Blade", "Reborn to Master the Blade: From Hero-King to Extraordinary Squire"], ["7th Time Loop", "7th Time Loop: The Villainess Enjoys a Carefree Life Married to Her Worst Enemy!"],
  ["The World's Finest Assassin Gets Reincarnated in Another World as an Aristocrat", "The World's Finest Assassin Gets Reincarnated in Another World"], ["I Left my A-Rank Party to Help My Former Students Reach the Dungeon Depths!", "I Left My A-Rank Party"],
  ["I Don't Want to Get Hurt, so I'll Max Out My Defense", "BOFURI: I Don't Want to Get Hurt, so I'll Max Out My Defense"], ["Konosuba", "KONOSUBA -God's Blessing on This Wonderful World!"], ["The Ossan Newbie Adventure", "The Ossan Newbie Adventurer"], ["Magical Knight Rayearth", "Magic Knight Rayearth"],
  ["That Time I Got Reincarnated As A Slime: Visions of Coleus", "That Time I Got Reincarnated as a Slime: Vision of Coleus"]
].map(([from, to, season]) => [showKey(from), [to, season ?? null]]));

const STORY = /Synopsis\s*:?\s*\n+([\s\S]{40,1600}?)(?:\n\s*[—\-_=]{5,}|\n\s*(?:https?:|▼|■|#|For more)|$)/i;
export const storyOf = (d) => { const m = STORY.exec(d || ""); if (!m) return ""; const s = m[1].replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim(); return CJK.test(s) || letters(s) < s.length * 0.6 ? "" : s.slice(0, 1200); };

const TAGS = [
  ["Isekai", /another world|isekai|reincarnat|reborn|summoned|transported/i], ["Romance", /\blove\b|romance|girlfriend|boyfriend|crush|bride|wedding|married|marriage|dating|kiss/i],
  ["School", /\bschool|academy|classroom|student|high ?school|college/i], ["Sports", /soccer|football|volleyball|baseball|basketball|tennis|boxing|\brace|racing|diamond|\bace of|athlete|badminton|golf/i],
  ["Fantasy", /magic|witch|wizard|dragon|demon|knight|hero\b|dungeon|goblin|elf\b|saint|fairy|sword|guild|adventurer|kingdom|princess|vampire/i],
  ["Action", /battle|fight|war\b|assassin|hunter|slayer|revenge|titan|samurai|ninja|warrior|survival/i], ["Comedy", /comedy|gag|hilarious|funny|laugh|everyday life|daily life/i],
  ["Sci-Fi", /robot|mecha|space|android|future|cyber|\bvirtual|\bvr\b|gundam|alien|planet/i], ["Horror", /horror|ghost|curse|zombie|terror|haunt|darkness|killing/i],
  ["Music", /idol|\bband\b|music|song|concert|bang dream/i], ["Mystery", /mystery|detective|case\b|crime|murder/i], ["Slice of Life", /camp|cafe|cooking|\bfood|chef|cat\b|relax|laid-back|daily|babysitter/i]
];
// Styles for the best-known shows, whose titles don't say them.
const KNOWN = new Map(Object.entries({
  "Demon Slayer: Kimetsu no Yaiba": "Action,Fantasy", "HUNTER×HUNTER": "Action,Adventure", "My Hero Academia": "Action,School", "One-Punch Man": "Action,Comedy", "Mob Psycho 100": "Action,Comedy", "Attack on Titan": "Action,Horror", "BLEACH": "Action,Fantasy",
  "BLEACH: Thousand-Year Blood War": "Action,Fantasy", "Tokyo Revengers": "Action,Mystery", "JoJo's Bizarre Adventure": "Action,Mystery", "Fairy Tail": "Fantasy,Adventure", "DAN DA DAN": "Action,Comedy", "Assassination Classroom": "Action,School", "Goblin Slayer": "Fantasy,Action",
  "Ragna Crimson": "Fantasy,Action", "Zom 100: Bucket List of the Dead": "Horror,Comedy", "Wistoria: Wand and Sword": "Fantasy,School", "The God of High School": "Action,School", "Berserk of Gluttony": "Fantasy,Action", "Servamp": "Action,Horror", "Sabikui Bisco": "Action,Sci-Fi",
  "That Time I Got Reincarnated as a Slime": "Isekai,Fantasy", "Mushoku Tensei: Jobless Reincarnation": "Isekai,Fantasy", "Re:ZERO -Starting Life in Another World": "Isekai,Mystery", "Sword Art Online": "Sci-Fi,Fantasy", "Frieren: Beyond Journey's End": "Fantasy,Adventure",
  "Dragon Quest: The Adventure of Dai": "Fantasy,Adventure", "I PARRY EVERYTHING": "Fantasy,Action", "My Unique Skill Makes Me OP Even at Level 1": "Isekai,Comedy", "Skeleton Knight in Another World": "Isekai,Fantasy", "BLUE LOCK": "Sports,Action", "Haikyu!!": "Sports,School", "SPY×FAMILY": "Action,Comedy",
  "JUJUTSU KAISEN": "Action,Horror", "OVERLORD": "Isekai,Fantasy", "Dr. STONE": "Sci-Fi,Adventure",
  "AKIRA": "Action,Sci-Fi", "The Fable": "Action,Comedy", "TOUGEN ANKI": "Action,Fantasy", "KILL BLUE": "Action,Comedy", "YOUR FORMA": "Sci-Fi,Mystery", "UNDER NINJA": "Action,Comedy", "Attack on Titan: Guren no Yumiya": "Action,Horror", "Attack on Titan: Jiyuu no Tsubasa": "Action,Horror", "Attack on Titan: The Roar of Awakening": "Action,Horror",
  "Fairy Tail the Movie: Dragon Cry": "Fantasy,Adventure", "There's No Freaking Way I'll Be Your Lover! Unless...": "Romance,Comedy", "My Deer Friend Nokotan": "Comedy,School", "Ichijyoma Mankitsu Gurashi!": "Comedy,Slice of Life", "TASOKARE HOTEL": "Mystery", "KAWAGOE BOYS SING -Now or Never-": "Music,Comedy", "Hell Teacher: Jigoku Sensei Nube": "Horror,School",
  "You Can't Be in a Rom-Com with Your Childhood Friends!": "Romance,Comedy", "I'm Giving the Disgraced Noble Lady I Rescued a Crash Course in Naughtiness": "Romance,Comedy", "500000000 years button": "Sci-Fi,Comedy", "Gag Manga Biyori": "Comedy", "Umamusume: Cinderella Gray": "Sports", "Mushi-Shi": "Mystery,Fantasy", "Yakitate!! JAPAN": "Comedy,Slice of Life",
  ...Object.fromEntries(["Mobile Suit Gundam SEED", "Mobile Suit Gundam SEED DESTINY", "After War Gundam X", "Mobile Suit Gundam Unicorn RE:0096", "Mobile Suit Gundam: The Witch from Mercury"].map((t) => [t, "Action,Sci-Fi"])),
  ...Object.fromEntries(["", " V-Force", " G-Revolution", " X", " Burst", " Burst Evolution", " Burst Turbo", " Burst Rise", " Burst Surge", " Burst QuadDrive", " Metal Fusion", " Metal Masters"].map((t) => ["Beyblade" + t, "Action,Sports"])),
  ...Object.fromEntries(["Pokémon: Indigo League", "Pokémon: Adventures in the Orange Islands", "Pokémon: The Johto Journeys", "Pokémon: Diamond and Pearl", "Pokémon: Diamond and Pearl: Battle Dimension", "Pokémon the Series: XY", "Pokémon the Series: XYZ", "Pokémon Journeys", "Pokémon Master Journeys", "Pokémon Ultimate Journeys", "Pokémon Horizons", "Pokémon: The Arceus Chronicles"].map((t) => [t, "Adventure,Fantasy"]))
}).map(([t, g]) => [showKey(t), g.split(",")]));
// The owner's own list, in order: shown first where the channels have them.
export const FEATURED = [...KNOWN.keys()].slice(0, 33).filter((k) => k !== "bleach");

export function tagsOf(key, title, story) {
  const out = new Set(KNOWN.get(key));
  if (key.startsWith("pokemon") && out.size) return [...out];
  for (const [n, re] of TAGS) if (re.test(title)) out.add(n);
  if (out.size < 3 && story) for (const [n, re] of TAGS) if (out.size < 3 && re.test(story)) out.add(n);
  return [...out].slice(0, 4);
}

// videos: [{ id, channel, title, description, secs, published, views, allowed, blocked, embeddable, live }]
// overrides: Map(videoId -> { action: "hide" } | { action: "place", show, season, episode, lang })
export function buildCatalogue(videos, playlistTitles = [], overrides = new Map()) {
  const alias = aliasesFrom(playlistTitles), items = [], review = [], skipped = {};
  for (const v of videos) {
    const o = overrides.get(v.id);
    if (o && o.action === "hide") { skipped.hidden = (skipped.hidden || 0) + 1; continue; }
    if (v.live && v.live !== "none") { skipped.live = (skipped.live || 0) + 1; continue; }
    if (o && o.action === "place") { items.push({ v, p: { name: o.show, extra: "", season: o.season ?? null, ep: o.episode ?? null, abs: null, epEnd: null, part: null, lang: o.lang || "en-sub", kind: o.episode == null ? "special" : "episode", epTitle: "" } }); continue; }
    const { only, read } = CHANNELS[v.channel] || {}, p = read ? read(v.title, v.secs) : only ? parsePokemon(v.title, v.secs, only) : parseTitle(v.title, { secs: v.secs, channel: v.channel });
    if (p.skip) { skipped[p.skip] = (skipped[p.skip] || 0) + 1; continue; }
    if (p.unclear) { review.push(v); continue; }
    items.push({ v, p });
  }
  // 1. every spelling of a name -> one key
  const enKeys = new Set(items.map(({ p }) => names(p.name)).filter((n) => n.en && !n.zh).map((n) => showKey(n.en)));
  for (const en of alias.values()) enKeys.add(showKey(en));
  for (const it of items) {
    const n = names(it.p.name), whole = keyOf(it.p.name);
    let en = n.en && !(n.weak && !enKeys.has(showKey(n.en))) ? n.en : "";
    if (n.zh) en = alias.get(whole) || alias.get(keyOf(n.zh)) || en;
    it.title = en || it.p.name; it.zh = n.zh; it.key = showKey(it.title);
    const f = FIXED.get(it.key) || FIXED.get(showKey(it.p.name));
    if (f) { it.title = f[0]; it.key = showKey(f[0]); if (it.p.season === null) it.p.season = f[1]; }
  }
  // 2. "Show: Subtitle" with season 2 or later, and "Show 2", belong to "Show" when that exists by itself
  const have = new Set(items.map((i) => i.key));
  for (const it of items) {
    if (it.p.own) continue; // a film or series its own channel names in full keeps its own card
    const cut = /^(.{3,}?)\s*(?::\s|\s-|\s~|\s?\()\s*\S/.exec(it.title), k = cut && showKey(cut[1]);
    if (k && have.has(k) && (it.p.season > 1 || it.p.kind === "special" || cut[0].includes("("))) { it.extraName = it.title.slice(cut[1].length).replace(/^[\s:~(-]+/, "").replace(/\)\s*$/, ""); it.title = cut[1]; it.key = k; continue; }
    const d = /^(.{4,}?)\s*([2-9])$/.exec(it.title);
    if (d && it.p.season === null && have.has(showKey(d[1]))) { it.title = d[1]; it.key = showKey(d[1]); it.p.season = +d[2]; }
  }
  const shows = new Map();
  for (const it of items) { if (!shows.has(it.key)) shows.set(it.key, []); shows.get(it.key).push(it); }

  const out = [];
  for (const [key, all] of shows) {
    // these channels publish some episodes twice, by themselves and two or three in one video: the single ones are enough
    const at = ({ v, p }, e) => [v.channel, p.lang, p.season ?? 1, e].join(), single = new Map(); // of two uploads of one episode, the newer counts
    for (const i of all) if (i.p.own && i.p.kind === "episode" && !i.p.epEnd) { const k = at(i, i.p.ep), was = single.get(k); if (!was || was.v.published < i.v.published) single.set(k, i); }
    const list = all.filter((i) => !i.p.own || i.p.kind !== "episode" || (i.p.epEnd ? !Array.from({ length: i.p.epEnd - i.p.ep + 1 }, (_, n) => i.p.ep + n).every((e) => single.has(at(i, e))) : single.get(at(i, i.p.ep)) === i));
    // 3. running numbers ("Episode 50") become season numbers when another video of the show gives both
    const pairs = new Map(); for (const { p } of list) if (p.kind === "episode" && p.abs && p.season) pairs.set(p.abs, [p.season, p.ep]);
    for (const { p } of list) if (p.kind === "episode" && p.season === null && pairs.has(p.ep)) { const [s, e] = pairs.get(p.ep); p.abs = p.ep; p.season = s; p.ep = e; }
    const many = list.some(({ p }) => p.season > 1), loose = list.filter(({ p }) => p.season === null && p.kind === "episode");
    const long = Math.max(0, ...loose.map(({ p }) => p.ep)) > 30;
    for (const { p } of list) if (p.season === null) p.season = p.kind !== "episode" ? (many && p.kind === "full" ? 1 : 0) : many && !long ? 1 : 0; // 0 = no season given
    if (list.every(({ p }) => p.season <= 1) && list.some(({ p }) => p.season === 1)) for (const { p } of list) if (p.season === 0 && p.kind !== "special") p.season = 1;

    const count = {}; for (const i of list) count[i.title] = (count[i.title] || 0) + (/[a-z]/.test(i.title) ? 1.5 : 1);
    const title = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    const zh = (list.find((i) => i.zh) || {}).zh || "";
    const story = list.map((i) => storyOf(i.v.description)).filter(Boolean).sort((a, b) => b.length - a.length)[0] || "";
    out.push({ key, title, zh: zh && zh !== title ? zh : "", story, tags: [...(list.every(({ p }) => p.own && p.kind === "special") ? ["Movies"] : []), ...tagsOf(key, title, story)], featured: FEATURED.indexOf(key),
      videos: list.map(({ v, p, extraName }) => ({ id: v.id, channel: v.channel, season: p.season, ep: p.ep, abs: p.abs, epEnd: p.epEnd, part: p.part, lang: p.lang, kind: p.kind,
        label: p.epTitle || (p.kind !== "episode" ? tidy([extraName, p.extra].filter(Boolean).join(" ")) || v.title : extraName || ""), secs: v.secs, published: v.published, views: v.views, allowed: v.allowed, blocked: v.blocked, embeddable: v.embeddable })) });
  }
  return { shows: out, review, skipped };
}
