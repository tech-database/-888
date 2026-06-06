create table if not exists quote_formulas (
  id serial primary key,
  name varchar(100) not null,
  formula_key varchar(50) not null,
  item_type varchar(50) not null,
  expression text not null,
  unit_price numeric(10, 2) not null default 0,
  unit varchar(50) not null default '元/平方米',
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create index if not exists quote_formulas_formula_key_idx on quote_formulas(formula_key);
create index if not exists quote_formulas_item_type_idx on quote_formulas(item_type);
create index if not exists quote_formulas_is_active_idx on quote_formulas(is_active);

insert into quote_formulas (
  name,
  formula_key,
  item_type,
  expression,
  unit_price,
  unit,
  description,
  is_active
) values (
  '屏风面积报价',
  'screen',
  'screen',
  '长 × 高 ÷ 1000000 × 单价/平方米 × 数量',
  0,
  '元/平方米',
  '长=单人位尺寸的长，宽=单人位尺寸的宽，高=单人位尺寸的高；单价优先根据屏风厚度从价格库带出。',
  true
);
