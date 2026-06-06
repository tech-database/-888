-- 1. 添加新字段（如果还没有）
ALTER TABLE screen_prices ADD COLUMN IF NOT EXISTS style_category_id INT;
ALTER TABLE screen_prices ADD COLUMN IF NOT EXISTS material_type TEXT NOT NULL DEFAULT 'wood';

-- 2. 旧数据都是木制价格，确保默认归类为 wood
UPDATE screen_prices
SET material_type = 'wood'
WHERE material_type IS NULL OR material_type = '';

-- 3. 限制材质只能为 wood / steel
ALTER TABLE screen_prices DROP CONSTRAINT IF EXISTS screen_prices_material_type_check;
ALTER TABLE screen_prices
  ADD CONSTRAINT screen_prices_material_type_check
  CHECK (material_type IN ('wood', 'steel'));

-- 4. 创建新索引
CREATE INDEX IF NOT EXISTS screen_prices_style_category_id_idx ON screen_prices(style_category_id);
CREATE INDEX IF NOT EXISTS screen_prices_material_type_idx ON screen_prices(material_type);
CREATE INDEX IF NOT EXISTS screen_prices_lookup_idx ON screen_prices(style_category_id, material_type, thickness);

-- 5. 旧约束只按 thickness 唯一，会导致同厚度无法同时保存木制和钢制价格
ALTER TABLE screen_prices DROP CONSTRAINT IF EXISTS screen_prices_thickness_key;

-- 6. 新唯一约束：同一款式 + 同一材质 + 同一厚度只能有一条价格
CREATE UNIQUE INDEX IF NOT EXISTS screen_prices_unique_price_idx
ON screen_prices (
  COALESCE(style_category_id, 0),
  material_type,
  thickness
);

-- 7. 如果旧字段 style_id 存在，把数据迁移到新字段（可选，根据您的情况）
-- ALTER TABLE screen_prices DROP COLUMN IF EXISTS style_id;
