-- 创建系统配置表
CREATE TABLE IF NOT EXISTS public.system_configs (
  id SERIAL PRIMARY KEY,
  config_key VARCHAR(100) NOT NULL UNIQUE,
  config_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ
);

-- 创建索引
CREATE INDEX IF NOT EXISTS system_configs_config_key_idx ON public.system_configs(config_key);

-- 启用行级安全策略
ALTER TABLE public.system_configs ENABLE ROW LEVEL SECURITY;

-- 创建全访问策略
CREATE POLICY IF NOT EXISTS "Enable full access for all users"
  ON public.system_configs
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 插入默认系数配置
INSERT INTO public.system_configs (config_key, config_value, description)
VALUES
  ('woodScreenCoefficient', '1', '木制屏风系数'),
  ('steelScreenCoefficient', '1', '钢屏风系数'),
  ('steelPartCoefficient', '1', '钢制部件系数'),
  ('woodPartCoefficient', '1', '旧版木制部件系数'),
  ('particleCoefficient', '1', '旧版刨花板系数'),
  ('plywoodCoefficient', '1', '旧版多层板系数'),
  ('steelCoefficient', '1', '旧版钢制系数')
ON CONFLICT (config_key) DO NOTHING;
