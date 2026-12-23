// Runs the anime update in the background (it takes a minute or two). Started by anime-daily.mjs, by the first visitor when
// there is no list yet, or by the admin's button. Without such a request in the database it does nothing.
import { getDatabase } from "@netlify/database";
import { runSync } from "../lib/anime-sync.mjs";

export default async () => { await runSync(getDatabase(), process.env.YOUTUBE_API_KEY); };

export const config = { background: true };
