ALTER TABLE entries ADD COLUMN category TEXT NOT NULL DEFAULT 'reflection' CHECK(category IN ('lesson','story','skill','reflection','letter'));
