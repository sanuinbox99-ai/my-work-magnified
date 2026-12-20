-- Chats and files saved to signed-in MAGNIFIED AI accounts. "owner" is the Netlify Identity user id.
-- A conversation's messages are stored together as JSON; attachment contents and generated images live in
-- Netlify Blobs and are referenced from here by file id.
CREATE TABLE conversations (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  voice BOOLEAN NOT NULL DEFAULT false,
  renamed BOOLEAN NOT NULL DEFAULT false,
  titled BOOLEAN NOT NULL DEFAULT false,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner, id)
);
CREATE INDEX conversations_owner_updated ON conversations (owner, updated_at DESC);

-- One row per stored file: chat attachments (kind 'attachment') and generated images (kind 'image').
-- "bytes" counts toward the per-person storage limit.
CREATE TABLE files (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('attachment', 'image')),
  name TEXT,
  conversation TEXT,
  prompt TEXT,
  style TEXT,
  has_thumb BOOLEAN NOT NULL DEFAULT false,
  bytes INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner, id)
);
CREATE INDEX files_owner_kind_created ON files (owner, kind, created_at DESC);
CREATE INDEX files_owner_conversation ON files (owner, conversation);
