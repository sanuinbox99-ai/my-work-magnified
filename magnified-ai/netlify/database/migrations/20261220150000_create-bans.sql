-- Accounts the admin has banned. While a row exists, every request from that account is refused, and the email
-- can't sign up or sign in again (checked by the Identity event function). Unbanning deletes the row.
-- "reason" is only the admin's own short note; it never holds chat content.
CREATE TABLE bans (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  reason TEXT,
  banned_by TEXT NOT NULL,
  banned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX bans_email ON bans (lower(email));
