-- A restored database must also pass the separate application release gate.
CREATE TABLE ranking_gate (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)) DEFAULT 0
);
INSERT INTO ranking_gate (singleton) VALUES (1);
