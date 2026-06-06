
-- 创建台面材质表 (table_materials)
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

-- 启用行级安全策略 (RLS)
ALTER TABLE public.table_materials ENABLE ROW LEVEL SECURITY;

-- 创建全访问策略 (开发环境)
CREATE POLICY "Enable full access for all users"
  ON public.table_materials
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 插入一些示例数据
INSERT INTO public.table_materials (name, price_per_sqm, description, is_active)
VALUES
  ('刨花板', 38.00, '标准刨花板，经济实惠', TRUE),
  ('多层板', 55.00, '实木多层板，稳定性好', TRUE),
  ('密度板', 45.00, '高密度纤维板', TRUE);
