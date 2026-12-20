-- Counts how many web searches each visitor has made per day (UTC), for the daily per-person limit.
-- "visitor" is a one-way hash of the visitor's IP address, never the address itself.
CREATE TABLE search_usage (
  visitor TEXT NOT NULL,
  day DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (visitor, day)
);
