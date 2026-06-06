-- 更新 parts 表，添加两个新的价格列
-- 注意：先备份您的数据！

-- 添加刨花板价格列
ALTER TABLE parts
ADD COLUMN IF NOT EXISTS unit_price_particle NUMERIC(10, 2);

-- 添加多层板价格列
ALTER TABLE parts
ADD COLUMN IF NOT EXISTS unit_price_plywood NUMERIC(10, 2);

-- 将现有的 unit_price 数据复制到 unit_price_particle（作为默认值）
UPDATE parts
SET unit_price_particle = unit_price
WHERE unit_price_particle IS NULL;

-- 确保新列有合理的默认值
UPDATE parts
SET unit_price_plywood = unit_price_particle
WHERE unit_price_plywood IS NULL;

-- 可选：如果您想让新列有默认值
-- ALTER TABLE parts
-- ALTER COLUMN unit_price_particle SET DEFAULT 0;
--
-- ALTER TABLE parts
-- ALTER COLUMN unit_price_plywood SET DEFAULT 0;

-- 注意：执行完这个脚本后，旧的 unit_price 列可以保留作为兼容性用途
-- 或者您可以选择删除它（但不建议立即删除）
