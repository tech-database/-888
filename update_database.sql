-- ============================================
-- 完整数据库更新脚本
-- 包含：
-- 1. 添加台面材质表
-- 2. 更新部件表（双价格+分类）
-- ============================================

-- ============================================
-- 第1步：创建台面材质表
-- ============================================

-- 检查并创建 table_materials 表
CREATE TABLE IF NOT EXISTS public.table_materials (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price_per_sqm NUMERIC(10, 2) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ
);

-- 创建索引
CREATE INDEX IF NOT EXISTS table_materials_is_active_idx ON public.table_materials(is_active);

-- 启用行级安全策略
ALTER TABLE public.table_materials ENABLE ROW LEVEL SECURITY;

-- 创建全访问策略
CREATE POLICY IF NOT EXISTS "Enable full access for all users"
  ON public.table_materials
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 插入示例数据
INSERT INTO public.table_materials (name, price_per_sqm, description, is_active)
VALUES
  ('刨花板', 38.00, '标准刨花板，经济实惠', TRUE),
  ('多层板', 55.00, '实木多层板，稳定性好', TRUE),
  ('密度板', 45.00, '高密度纤维板', TRUE)
ON CONFLICT DO NOTHING;

-- ============================================
-- 第2步：更新部件表（添加双价格字段）
-- ============================================

-- 检查并添加刨花板价格字段
ALTER TABLE parts
ADD COLUMN IF NOT EXISTS unit_price_particle NUMERIC(10, 2);

-- 检查并添加多层板价格字段
ALTER TABLE parts
ADD COLUMN IF NOT EXISTS unit_price_plywood NUMERIC(10, 2);

-- 将现有的 unit_price 数据复制到 unit_price_particle（作为默认值）
UPDATE parts
SET unit_price_particle = unit_price
WHERE unit_price_particle IS NULL AND unit_price IS NOT NULL;

-- 将 unit_price_particle 的值复制到 unit_price_plywood 作为默认值
UPDATE parts
SET unit_price_plywood = unit_price_particle
WHERE unit_price_plywood IS NULL;

-- ============================================
-- 第3步：更新部件表（添加分类字段）
-- ============================================

-- 检查并添加分类字段
ALTER TABLE parts
ADD COLUMN IF NOT EXISTS category VARCHAR(20) DEFAULT 'wood' NOT NULL;

-- 创建分类索引
CREATE INDEX IF NOT EXISTS parts_category_idx ON public.parts(category);

-- ============================================
-- 第4步：设置默认值（可选）
-- ============================================

-- 如果您想要给新字段设置默认值（可选）
-- ALTER TABLE parts
-- ALTER COLUMN unit_price_particle SET DEFAULT 0;

-- ALTER TABLE parts
-- ALTER COLUMN unit_price_plywood SET DEFAULT 0;

-- ============================================
-- 更新完成！
-- ============================================
