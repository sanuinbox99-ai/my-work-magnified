-- Daily activity for the admin page (days are UTC). It is written once as it happens, so a past day doesn't change when
-- a chat is used again later or is deleted. "owner" is the Netlify Identity user id; when an account or its data is
-- deleted, it is replaced by a random "deleted:" value, so the counts stay but no longer point to anyone.

-- One row per signed-in person per day they opened or used MAGNIFIED AI.
CREATE TABLE daily_users (
  day DATE NOT NULL,
  owner TEXT NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (day, owner)
);
CREATE INDEX daily_users_owner ON daily_users (owner, day);

-- One row per saved chat per day it was first saved (is_new) or used. No titles or messages.
CREATE TABLE daily_chats (
  day DATE NOT NULL,
  owner TEXT NOT NULL,
  chat TEXT NOT NULL,
  is_new BOOLEAN NOT NULL DEFAULT false,
  used BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (day, owner, chat)
);
CREATE INDEX daily_chats_owner ON daily_chats (owner);

-- Start with what is known so far from the saved chats and files.
INSERT INTO daily_users (day, owner, last_seen)
SELECT (at AT TIME ZONE 'UTC')::date, owner, MAX(at)
FROM (
  SELECT owner, created_at AS at FROM conversations
  UNION ALL SELECT owner, updated_at FROM conversations
  UNION ALL SELECT owner, created_at FROM files
) AS known
GROUP BY 1, 2;

INSERT INTO daily_chats (day, owner, chat, is_new, used)
SELECT day, owner, id, bool_or(is_new), bool_or(used)
FROM (
  SELECT (created_at AT TIME ZONE 'UTC')::date AS day, owner, id, true AS is_new, false AS used FROM conversations
  UNION ALL SELECT (updated_at AT TIME ZONE 'UTC')::date, owner, id, false, true FROM conversations
) AS known
GROUP BY 1, 2, 3;
