-- Which version of the channel list and sorting rules the saved anime list was made with. When it differs from the code, the list is updated.
ALTER TABLE anime_sync ADD COLUMN rules TEXT NOT NULL DEFAULT '';
