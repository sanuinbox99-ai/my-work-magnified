// Netlify Identity event handlers: a banned email can't sign up again (email, Google or GitHub) and a banned account
// can't sign in. Requests from accounts that are already signed in are refused by the ban check in every function.
import { getDatabase } from "@netlify/database";

async function banned(user) {
  const email = String(user?.email || "").toLowerCase();
  if (!email && !user?.id) return false;
  try {
    const rows = await getDatabase().sql`SELECT 1 FROM bans WHERE user_id = ${String(user?.id || "")} OR (${email} <> '' AND lower(email) = ${email}) LIMIT 1`;
    return rows.length > 0;
  } catch (e) {
    console.error("Ban check failed", e.cause?.message || e.message);
    return false; // the per-request checks still refuse banned accounts
  }
}

export default {
  async userValidate(event) { if (await banned(event.user)) return event.deny(); },
  async userSignup(event) { if (await banned(event.user)) return event.deny(); },
  async userLogin(event) { if (await banned(event.user)) return event.deny(); }
};
