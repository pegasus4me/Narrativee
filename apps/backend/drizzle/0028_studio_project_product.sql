ALTER TABLE studio_project
  ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES brand_product(id) ON DELETE SET NULL;
