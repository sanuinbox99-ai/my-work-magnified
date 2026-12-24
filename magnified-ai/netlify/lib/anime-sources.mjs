import { GROUPS, IDS } from "./anime-ids.mjs";

// The owner's own list of 32 anime, in order, with every legal place to watch them besides the YouTube channels, and the
// details (poster, rating, story) from AniList. AniList needs no key. It is free below $150 of income a month and may not be
// copied in bulk, so details are only asked for when a page needs them and are kept in the CDN cache, never in the database.

// id: the show's address in the catalogue · al: AniList id · mx, hs, nf, cr: its page on MX Player, JioHotstar, Netflix, Crunchyroll
// Links found on 23 December 2026 (JustWatch India and AniList).
const MX = "https://www.mxplayer.in/show/watch-", HS = "https://www.hotstar.com/in/", NF = "https://www.netflix.com/title/", CR = "https://www.crunchyroll.com/";
const LIST = [
  ["demon-slayer-kimetsu-no-yaiba", "Demon Slayer: Kimetsu no Yaiba", 101922, "Action,Fantasy", { mx: "demon-slayer/season-1/demon-slayer-ep-1-online-90ad8b665e5b489c655c0a781017f00f", hs: "1971041196", nf: "81091393", cr: "series/GY5P48XEY/demon-slayer-kimetsu-no-yaiba" }],
  ["hunterxhunter", "HUNTER×HUNTER", 11061, "Action,Adventure", { mx: "hunter-x-hunter/season-1/hunter-x-hunter-ep-1-online-f054a3c962d69155b1e81c152dc99051", nf: "70300472", cr: "hunter-x-hunter" }],
  ["my-hero-academia", "My Hero Academia", 21459, "Action,School", { nf: "80135674", cr: "series/G6NQ5DWZ6/my-hero-academia" }],
  ["one-punch-man", "One-Punch Man", 21087, "Action,Comedy", { mx: "one-punch-man/season-1/one-punch-man-ep-1-online-9fffa761b244cdac818f717f051bfa8a", nf: "80117291", cr: "series/G63K98PZ6/one-punch-man" }],
  ["mob-psycho-100", "Mob Psycho 100", 21507, "Action,Comedy", { mx: "mob-psych-100/season-1/mob-psych-100-ep-1-online-262c5ac0e326b1b250efff61adb5f097", hs: "1971076818", nf: "80179798", cr: "series/GY190DKQR/mob-psycho-100" }],
  ["attack-on-titan", "Attack on Titan", 16498, "Action,Horror", { cr: "attack-on-titan" }],
  ["bleach-thousand-year-blood-war", "BLEACH: Thousand-Year Blood War", 116674, "Action,Fantasy", { hs: "1971291389", nf: "70204957" }],
  ["tokyo-revengers", "Tokyo Revengers", 120120, "Action,Mystery", { hs: "1971116014", cr: "tokyo-revengers" }],
  ["jojos-bizarre-adventure", "JoJo's Bizarre Adventure", 14719, "Action,Mystery", { hs: "1971041727", nf: "80179831", cr: "jojos-bizarre-adventure" }],
  ["fairy-tail", "Fairy Tail", 6702, "Fantasy,Adventure", { nf: "70266998", cr: "fairy-tail" }],
  ["dan-da-dan", "DAN DA DAN", 171018, "Action,Comedy", { nf: "81736884", cr: "series/GG5H5XQ0D/dan-da-dan" }],
  ["assassination-classroom", "Assassination Classroom", 20755, "Action,School", { hs: "1971023891", nf: "80045948", cr: "assassination-classroom" }],
  ["goblin-slayer", "Goblin Slayer", 101165, "Fantasy,Action", { hs: "1971041296", cr: "series/G6VDMN306/goblin-slayer" }],
  ["ragna-crimson", "Ragna Crimson", 146493, "Fantasy,Action", { hs: "1971077743" }],
  ["zom-100-bucket-list-of-the-dead", "Zom 100: Bucket List of the Dead", 159831, "Horror,Comedy", { cr: "series/GJ0H7QGQK/zom-100-the-bucket-list-of-the-dead" }],
  ["wistoria-wand-and-sword", "Wistoria: Wand and Sword", 174576, "Fantasy,School", { cr: "series/GW4HM7WK9/wistoria-wand-and-sword" }],
  ["the-god-of-high-school", "The God of High School", 116006, "Action,School", { hs: "1971116526", cr: "the-god-of-high-school" }],
  ["berserk-of-gluttony", "Berserk of Gluttony", 156039, "Fantasy,Action", { hs: "1971023710", cr: "series/G1XHJV05V/berserk-of-gluttony" }],
  ["servamp", "Servamp", 21269, "Action,Horror", { hs: "1971254863", cr: "servamp" }],
  ["sabikui-bisco", "Sabikui Bisco", 130591, "Action,Sci-Fi", { hs: "1971254713", cr: "sabikui-bisco" }],
  ["that-time-i-got-reincarnated-as-a-slime", "That Time I Got Reincarnated as a Slime", 101280, "Isekai,Fantasy", { hs: "1971115886", nf: "81028712", cr: "series/GYZJ43JMR/that-time-i-got-reincarnated-as-a-slime" }],
  ["mushoku-tensei-jobless-reincarnation", "Mushoku Tensei: Jobless Reincarnation", 108465, "Isekai,Fantasy", { hs: "1971077051", nf: "80987039", cr: "series/G24H1N3MP/mushoku-tensei-jobless-reincarnation" }],
  ["re-zero-starting-life-in-another-world", "Re:ZERO -Starting Life in Another World", 21355, "Isekai,Mystery", { mx: "rezero-starting-life-in-another-world/season-1/rezero-starting-life-in-another-world-ep-1-online-313f4be5a8c872f8ec9877c2405abe31", nf: "81262169", cr: "series/GRGG9798R/rezero--starting-life-in-another-world-" }],
  ["sword-art-online", "Sword Art Online", 11757, "Sci-Fi,Fantasy", { hs: "1971116260", nf: "70302573", cr: "sword-art-online" }],
  ["frieren-beyond-journeys-end", "Frieren: Beyond Journey's End", 154587, "Fantasy,Adventure", { nf: "81726714", cr: "series/GG5H5XQX4/frieren-beyond-journeys-end" }],
  ["dragon-quest-the-adventure-of-dai", "Dragon Quest: The Adventure of Dai", 114099, "Fantasy,Adventure", { hs: "1971116478" }],
  ["i-parry-everything", "I Parry Everything", 170695, "Fantasy,Action", { nf: "81910115" }],
  ["my-unique-skill-makes-me-op-even-at-level-1", "My Unique Skill Makes Me OP Even at Level 1", 148465, "Isekai,Comedy", { cr: "series/G1XHJV0VV/my-unique-skill-makes-me-op-even-at-level-1" }],
  ["skeleton-knight-in-another-world", "Skeleton Knight in Another World", 132474, "Isekai,Fantasy", { hs: "1971076763", cr: "series/G8DHV7WJP/skeleton-knight-in-another-world" }],
  ["blue-lock", "Blue Lock", 137822, "Sports,Action", { cr: "series/G4PH0WEKE/blue-lock" }],
  ["haikyu", "Haikyu!!", 20464, "Sports,School", { hs: "1271498279", nf: "80090673", cr: "haikyu" }],
  ["spyxfamily", "SPY×FAMILY", 140960, "Action,Comedy", { mx: "spy-family/season-1/spy-family-ep-1-online-f4c7456c6ea47d89fe6e7018c1170748", hs: "1971076957", nf: "81511410", cr: "series/G4PH0WXVJ/spy-x-family" }]
];
// Famous anime no official YouTube channel offers in full. They get their own row, and open on the sites that have them.
// Links found on 24 December 2026 (JustWatch India and AniList). sl: its page on SonyLIV
const MORE = [
  ["dragon-ball", "Dragon Ball", 223, "Action,Adventure", { cr: "dragon-ball" }],
  ["dragon-ball-z", "Dragon Ball Z", 813, "Action,Adventure", { nf: "80150793", cr: "dragon-ball-z" }],
  ["dragon-ball-super", "Dragon Ball Super", 21175, "Action,Adventure", { sl: "shows/dragon-ball-super-1790006924/dragon-ball-super-1090528678", cr: "dragon-ball-super" }],
  ["dragon-ball-daima", "Dragon Ball DAIMA", 170083, "Action,Adventure", { nf: "81943491", cr: "series/GG5H5XQ35/dragon-ball-daima" }],
  ["dragon-ball-super-super-hero", "Dragon Ball Super: SUPER HERO", 133898, "Movies,Action", { sl: "movies/dragon-ball-super-super-hero-1090528305", cr: "series/GMTE00199304/dragon-ball-super-super-hero" }],
  ["dragon-ball-super-beerus", "Dragon Ball Super: Beerus", 206814, "Action,Adventure", { nf: "83189604", cr: "series/GT00389311/dragon-ball-super-beerus" }],
  ["naruto", "Naruto", 20, "Action,Adventure", { sl: "shows/naruto-1790007112/enter-naruto-uzumaki-1090508131", nf: "70205012", cr: "naruto" }],
  ["naruto-shippuden", "Naruto: Shippuden", 1735, "Action,Adventure", { sl: "shows/naruto-shippuden-1790007107/sasoris-real-face-1090508427", nf: "80000603", cr: "naruto-shippuden" }],
  ["one-piece", "ONE PIECE", 21, "Action,Adventure", { sl: "shows/one-piece-1790007664/setting-sail-the-dawn-of-the-adventure-to-the-new-world-1090526193", cr: "one-piece" }],
  ["death-note", "Death Note", 1535, "Mystery,Horror", { nf: "70204970" }],
  ["solo-leveling", "Solo Leveling", 151807, "Action,Fantasy", { cr: "solo-leveling" }],
  ["black-clover", "Black Clover", 97940, "Action,Fantasy", { sl: "shows/black-clover-1790007033/never-again-1090509519", nf: "80238012", cr: "series/GRE50KV36/black-clover" }],
  ["vinland-saga", "Vinland Saga", 101348, "Action,Adventure", { sl: "shows/vinland-saga-1790007224/somewhere-not-here-1090520194", nf: "81249833", cr: "series/GEXH3WKK0/vinland-saga" }],
  ["tokyo-ghoul", "Tokyo Ghoul", 20605, "Action,Horror", { nf: "80023687" }],
  ["fire-force", "Fire Force", 105310, "Action,Fantasy", { sl: "shows/fire-force-1790007501/birth-1090512761", cr: "fire-force" }],
  ["sakamoto-days", "SAKAMOTO DAYS", 177709, "Action,Comedy", { nf: "81663325" }],
  ["yu-yu-hakusho", "Yu Yu Hakusho", 392, "Action,Adventure", { nf: "81005375" }],
  ["oshi-no-ko", "OSHI NO KO", 150672, "Mystery,Music", { nf: "81684733", cr: "series/GT00366791/oshi-no-ko" }],
  ["the-apothecary-diaries", "The Apothecary Diaries", 161645, "Mystery,Romance", { sl: "shows/the-apothecary-diaries-1790007388/mirror-1090530863", nf: "81712068", cr: "series/G3KHEVDJ7/the-apothecary-diaries" }],
  ["the-rising-of-the-shield-hero", "The Rising of the Shield Hero", 99263, "Isekai,Fantasy", { cr: "the-rising-of-the-shield-hero" }],
  ["kaguya-sama-love-is-war", "Kaguya-sama: Love is War", 101921, "Romance,Comedy", { sl: "shows/kaguya-sama-love-is-war-1790007658/ai-hayasaka-wants-to-stave-them-off-the-student-council-has-not-achieved-nirvana-kaguya-wants-to-get-married-kaguya-wants-to-celebrate-1090525606", cr: "kaguya-sama-love-is-war" }],
  ["a-silent-voice", "A Silent Voice", 20954, "Movies,Romance", { sl: "movies/a-silent-voice-1090528282" }],
  ["neon-genesis-evangelion", "Neon Genesis Evangelion", 30, "Action,Sci-Fi", { nf: "81033445" }],
  ["parasyte-the-maxim", "Parasyte -the maxim-", 20623, "Horror,Sci-Fi", { nf: "80191008" }],
  ["noragami", "Noragami", 20447, "Action,Fantasy", { sl: "shows/noragami-1790007342/a-housecat-a-stray-god-and-a-tail-1090522212", cr: "series/G6WEV3WM6/noragami" }],
  ["bocchi-the-rock", "BOCCHI THE ROCK!", 130003, "Music,Comedy", { sl: "shows/bocchi-the-rock-1790006922/lonely-rolling-bocchi-1090511777", cr: "series/GXJHM3P19" }],
  ["kurokos-basketball", "Kuroko's Basketball", 11771, "Sports,School", { sl: "shows/kurokos-basketball-1790007051/i-am-kuroko-1090514591", nf: "80063153", cr: "kurokos-basketball" }],
  ["cowboy-bebop", "Cowboy Bebop", 1, "Action,Sci-Fi", { nf: "80001305" }]
];
const link = { mx: (x) => MX + x, hs: (x) => HS + x, nf: (x) => NF + x, cr: (x) => CR + x, sl: (x) => "https://www.sonyliv.com/" + x };
export const PICKS = [...LIST, ...MORE].map(([id, title, al, tags, w], i) => ({ id, more: i >= LIST.length, title, al, tags: tags.split(","), where: Object.fromEntries(Object.entries(w).map(([k, x]) => [k, link[k](x)])) }));
export const PICK = new Map(PICKS.map((p) => [p.id, p]));
// AniList has one page for several Pokémon series. These use their own season's poster from TVmaze (CC BY-SA, credited in the footer).
const TV = "https://static.tvmaze.com/uploads/images/original_untouched/";
const OWN = { "pokemon-adventures-in-the-orange-islands": "27/68365.jpg", "pokemon-the-johto-journeys": "27/68366.jpg", "pokemon-diamond-and-pearl-battle-dimension": "27/68375.jpg", "pokemon-master-journeys": "418/1045272.jpg", "pokemon-ultimate-journeys": "418/1045273.jpg" };
// MX Player, JioHotstar and SonyLIV only work in India. An unknown country keeps them, so nobody in India misses out.
export const whereFor = (p, country) => Object.fromEntries(Object.entries(p.where).filter(([k]) => !country || country === "IN" || !["mx", "hs", "sl"].includes(k)));

async function anilist(query, variables) {
  const r = await fetch("https://graphql.anilist.co", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error("AniList " + r.status);
  return (await r.json()).data.Page.media;
}
const picture = (u) => (typeof u === "string" && /^https:\/\/s4\.anilist\.co\//.test(u) ? u : undefined);

const cover = (id, m) => (OWN[id] ? TV + OWN[id] : picture(m.coverImage?.extraLarge));

// Posters, wide art and ratings for one block of shows, in one request.
export async function groupArt(n) {
  const list = GROUPS[n].filter(([, al]) => al);
  const m = new Map((await anilist("query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id averageScore bannerImage coverImage{extraLarge}}}}", { ids: [...new Set(list.map(([, al]) => al))] })).map((x) => [x.id, x]));
  return Object.fromEntries(list.filter(([, al]) => m.has(al)).map(([id, al]) => { const x = m.get(al); return [id, { p: cover(id, x), b: picture(x.bannerImage), s: x.averageScore || undefined }]; }));
}

const plain = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/×/g, "x").replace(/[^\p{L}\p{N}]+/gu, "");
const story = (s) => String(s || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\(Source:[^)]*\)/gi, "").replace(/\n?\s*Notes?:[\s\S]*$/i, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2500);
const SITES = { Crunchyroll: ["cr", /^https?:\/\/(www\.)?crunchyroll\.com\//], Netflix: ["nf", /^https?:\/\/(www\.)?netflix\.com\//], "Amazon Prime Video": ["pv", /^https?:\/\/(www\.)?primevideo\.com\//] };

// One show's details. A search result only counts when one of its names is exactly the show's name, so a wrong poster never appears.
export async function details(id, title) {
  const pick = PICK.get(id), al = pick?.al || IDS.get(id)?.al, fields = "id siteUrl averageScore seasonYear episodes genres description(asHtml:false) bannerImage coverImage{extraLarge} title{english romaji} synonyms studios(isMain:true){nodes{name}} externalLinks{site url type isDisabled}";
  const found = al ? await anilist(`query($ids:[Int]){Page(perPage:1){media(id_in:$ids,type:ANIME){${fields}}}}`, { ids: [al] })
    : await anilist(`query($s:String){Page(perPage:6){media(search:$s,type:ANIME,isAdult:false,sort:SEARCH_MATCH){${fields}}}}`, { s: title });
  const want = plain(title), m = al ? found[0] : found.find((x) => [x.title.english, x.title.romaji].some((t) => plain(t) === want)) || found.find((x) => (x.synonyms || []).some((t) => plain(t) === want));
  if (!m) return { found: false, where: {} };
  const where = {};
  for (const l of m.externalLinks || []) { const s = SITES[l.site]; if (s && !l.isDisabled && l.type === "STREAMING" && !where[s[0]] && s[1].test(l.url)) where[s[0]] = l.url.replace(/^http:/, "https:"); }
  return { found: true, url: m.siteUrl, poster: cover(id, m), banner: picture(m.bannerImage), score: m.averageScore || undefined, year: m.seasonYear || undefined, studio: m.studios?.nodes?.[0]?.name,
    genres: m.genres || [], story: story(m.description), where: pick ? {} : where };
}
