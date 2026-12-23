-- Entertainment > Anime. The catalogue (shows, videos, regions, review) is rebuilt every day from the official YouTube
-- channels, so nothing here is older than YouTube's own data. Only details are stored; the videos stay on YouTube.

CREATE TABLE anime_shows (
  id TEXT PRIMARY KEY,                -- used in the page address; never changes once given
  key TEXT NOT NULL UNIQUE,           -- the title without punctuation, used to match videos to the show
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL DEFAULT '',
  story TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  featured INTEGER,                   -- position in the owner's own list
  active BOOLEAN NOT NULL DEFAULT true -- false while the channels have no videos of it (saved lists keep working)
);

-- Which countries a video plays in. Thousands of videos share a few hundred rules.
CREATE TABLE anime_regions (
  id INTEGER PRIMARY KEY,
  allowed TEXT[],                     -- only these countries, or
  blocked TEXT[]                      -- everywhere except these; both empty = everywhere
);

CREATE TABLE anime_videos (
  id TEXT PRIMARY KEY,                -- the YouTube video id
  show_id TEXT NOT NULL REFERENCES anime_shows (id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  kind TEXT NOT NULL,                 -- episode, full (a whole season in one video) or special (film, OVA)
  season INTEGER NOT NULL DEFAULT 0,  -- 0 = the channel gives no season
  episode NUMERIC(6,1),
  episode_end NUMERIC(6,1),
  running NUMERIC(6,1),                  -- the number counted from the very first episode, when given
  part INTEGER,
  lang TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  secs INTEGER NOT NULL,
  published TIMESTAMPTZ NOT NULL,
  views BIGINT NOT NULL DEFAULT 0,
  region INTEGER NOT NULL,
  embeddable BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX anime_videos_show ON anime_videos (show_id, kind, season, episode);
CREATE INDEX anime_videos_published ON anime_videos (published DESC);

-- Videos the title rules couldn't place, and the admin's decisions about any video.
CREATE TABLE anime_review (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL,
  title TEXT NOT NULL,
  secs INTEGER NOT NULL,
  published TIMESTAMPTZ NOT NULL
);
CREATE TABLE anime_overrides (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL CHECK (action IN ('hide', 'place')),
  show_title TEXT,
  season INTEGER,
  episode NUMERIC(6,1),
  lang TEXT,
  title TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row: the state of the daily update.
CREATE TABLE anime_sync (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  state TEXT NOT NULL DEFAULT 'idle' CHECK (state IN ('idle', 'requested', 'running')),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,            -- last successful update
  failed_at TIMESTAMPTZ,              -- last failed update, cleared by the next good one
  error TEXT NOT NULL DEFAULT '',
  videos INTEGER NOT NULL DEFAULT 0,
  shows INTEGER NOT NULL DEFAULT 0
);
INSERT INTO anime_sync (id) VALUES (1);

-- Signed-in people's My List and watch progress ("owner" is the Netlify Identity user id). Guests keep these in their browser.
CREATE TABLE anime_list (
  owner TEXT NOT NULL,
  show_id TEXT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner, show_id)
);
CREATE TABLE anime_progress (
  owner TEXT NOT NULL,
  show_id TEXT NOT NULL,
  item TEXT NOT NULL,                 -- "2-5" = season 2 episode 5, or a video id for films and full seasons
  lang TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  duration INTEGER NOT NULL DEFAULT 0,
  done BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner, show_id, item)
);
CREATE INDEX anime_progress_recent ON anime_progress (owner, updated_at DESC);
