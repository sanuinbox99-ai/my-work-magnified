// Every day at 20:30 UTC (2:00 am in India): start the anime update.
import { getDatabase } from "@netlify/database";
import { requestSync } from "../lib/anime-sync.mjs";

export default async (req) => { await requestSync(getDatabase(), process.env.URL || new URL(req.url).origin); };

export const config = { schedule: "30 20 * * *" };
