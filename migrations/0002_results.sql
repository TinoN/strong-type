-- A removed or withheld run keeps only its replay guard until the ticket dies.
CREATE TABLE ranked_run (
  nonce TEXT PRIMARY KEY NOT NULL,
  ticket_end INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  board TEXT,
  score INTEGER,
  alias TEXT,
  receipt_hash TEXT UNIQUE,
  CHECK ((board IS NULL AND score IS NULL AND alias IS NULL AND receipt_hash IS NULL)
      OR (board IS NOT NULL AND score IS NOT NULL AND alias IS NOT NULL AND receipt_hash IS NOT NULL))
);
CREATE INDEX top_runs ON ranked_run(board, score DESC, nonce);
CREATE INDEX due_runs ON ranked_run(expires);

-- Fixed global budgets, not buckets keyed by browser or network address.
CREATE TABLE ranking_budget (
  operation TEXT PRIMARY KEY NOT NULL,
  minute INTEGER NOT NULL,
  requests INTEGER NOT NULL
);
