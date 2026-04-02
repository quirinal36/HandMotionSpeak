-- Training data: hand landmarks labeled with KSL characters
CREATE TABLE IF NOT EXISTS training_data (
  id BIGSERIAL PRIMARY KEY,
  landmarks JSONB NOT NULL,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_training_data_label ON training_data(label);

-- Translation logs: prediction results
CREATE TABLE IF NOT EXISTS translation_logs (
  id BIGSERIAL PRIMARY KEY,
  prediction TEXT NOT NULL,
  confidence REAL NOT NULL,
  landmarks JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
