// The Games section's list (/api/games) and its descriptions (/api/games/about), for signed-in people only.
// Both live in netlify/lib, not next to the page, so they can't be opened without an account.
import { createHash } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { currentUser, isBanned, json, suspended, track } from "../lib/account.mjs";
import games from "../lib/games-list.mjs";
import about from "../lib/games-about.mjs";

const pack = (x) => { const body = JSON.stringify(x); return { body, tag: createHash("sha1").update(body).digest("hex") }; };
const LIST = pack(games), ABOUT = pack(about);

export default async (req, context) => {
  const user = await currentUser();
  if (!user) return json({ error: "Sign in to play.", code: "signed_out" }, 401);
  let db;
  try { db = getDatabase(); if (await isBanned(db, user)) return suspended(); } catch (e) { console.error("Ban check failed", e.message); return json({ error: "Games are temporarily unavailable." }, 503); }
  const { body, tag } = new URL(req.url).pathname.replace(/\/$/, "").endsWith("/about") ? ABOUT : LIST;
  if (body === LIST.body) await track(context, db, user.id);
  // the browser may keep its copy, but has to ask every time, so signing out closes the section straight away
  const headers = { ETag: `"${tag}"`, "Cache-Control": "private, no-cache", Vary: "Cookie" };
  if ((req.headers.get("if-none-match") || "").includes(tag)) return new Response(null, { status: 304, headers });
  return new Response(body, { headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
};
export const config = { path: ["/api/games", "/api/games/about"], method: "GET" };
