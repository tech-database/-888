import { pgTable, serial, timestamp, varchar, integer, numeric, text, boolean, index } from "drizzle-orm/pg-core"

// 系统表 - 必须保留
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 款式分类表（大款式：A款、B款、C款等）
export const styleCategories = pgTable(
  "style_categories",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(), // A款、B款、C款等
    description: text("description"),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("style_categories_is_active_idx").on(table.is_active),
  ]
);

// 厚度组合表（每个款式分类对应的厚度组合）
export const thicknessCombos = pgTable(
  "thickness_combos",
  {
    id: serial().primaryKey(),
    style_category_id: integer("style_category_id").notNull(), // 关联款式分类
    name: varchar("name", { length: 100 }).notNull(), // 厚度组合名称，如"20+20"
    thickness_values: varchar("thickness_values", { length: 200 }).notNull(), // 具体厚度值JSON数组，如"[20,20]"
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("thickness_combos_style_category_idx").on(table.style_category_id),
    index("thickness_combos_is_active_idx").on(table.is_active),
  ]
);

// 款式表（形状：F形、T形等）
export const styles = pgTable(
  "styles",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    image_path: varchar("image_path", { length: 500 }),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("styles_is_active_idx").on(table.is_active),
  ]
);

// 台面形状表
export const tableShapes = pgTable(
  "table_shapes",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    image_path: varchar("image_path", { length: 500 }),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("table_shapes_is_active_idx").on(table.is_active),
  ]
);

// 部件表
export const parts = pgTable(
  "parts",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    category: varchar("category", { length: 20 }).notNull().default("wood"), // 'wood' (木制部件) 或 'steel' (钢制部件)
    length: integer("length").notNull().default(0), // 部件长度(mm)
    width: integer("width").notNull().default(0), // 部件宽度(mm)
    height: integer("height").notNull().default(0), // 部件高度(mm)
    pricing_type: varchar("pricing_type", { length: 20 }).notNull(), // 'unit', 'length', 'area', 'fixed'
    unit_price_particle: numeric("unit_price_particle", { precision: 10, scale: 2 }).notNull(), // 刨花板价格
    unit_price_plywood: numeric("unit_price_plywood", { precision: 10, scale: 2 }).notNull(), // 多层板价格
    unit: varchar("unit", { length: 20 }).notNull(),
    image_path: varchar("image_path", { length: 500 }),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("parts_is_active_idx").on(table.is_active),
    index("parts_category_idx").on(table.category),
  ]
);

// 屏风数量计算规则表（根据形状和几人位自动计算屏风数量）
export const screenCountRules = pgTable(
  "screen_count_rules",
  {
    id: serial().primaryKey(),
    style_id: integer("style_id").notNull(), // 关联屏风形状
    style_name: varchar("style_name", { length: 100 }).notNull(), // 形状名称（用于显示）
    formula1: varchar("formula1", { length: 100 }).notNull(), // 第一个框计算公式，如 "personCount", "personCount-1", "personCount/2"
    formula2: varchar("formula2", { length: 100 }).notNull(), // 第二个框计算公式
    description: text("description"), // 规则说明
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("screen_count_rules_style_id_idx").on(table.style_id),
    index("screen_count_rules_is_active_idx").on(table.is_active),
  ]
);

// 类型导出

// ?????????
export const screenPrices = pgTable(
  "screen_prices",
  {
    id: serial().primaryKey(),
    style_category_id: integer("style_category_id"),
    material_type: varchar("material_type", { length: 20 }).default("wood").notNull(),
    thickness: integer("thickness").notNull(),
    price_per_sqm: numeric("price_per_sqm", { precision: 10, scale: 2 }).notNull(),
    description: text("description"),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("screen_prices_style_category_id_idx").on(table.style_category_id),
    index("screen_prices_material_type_idx").on(table.material_type),
    index("screen_prices_thickness_idx").on(table.thickness),
    index("screen_prices_is_active_idx").on(table.is_active),
  ]
);

export const quoteFormulas = pgTable(
  "quote_formulas",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    formula_key: varchar("formula_key", { length: 50 }).notNull(),
    item_type: varchar("item_type", { length: 50 }).notNull(),
    expression: text("expression").notNull(),
    unit_price: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
    unit: varchar("unit", { length: 50 }).notNull().default("元/平方米"),
    description: text("description"),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("quote_formulas_formula_key_idx").on(table.formula_key),
    index("quote_formulas_item_type_idx").on(table.item_type),
    index("quote_formulas_is_active_idx").on(table.is_active),
  ]
);

export type StyleCategory = typeof styleCategories.$inferSelect;
export type ThicknessCombo = typeof thicknessCombos.$inferSelect;
export type Style = typeof styles.$inferSelect;
export type TableShape = typeof tableShapes.$inferSelect;
export type Part = typeof parts.$inferSelect;
export type ScreenCountRule = typeof screenCountRules.$inferSelect;
// 台面材质价格表
export const tableMaterials = pgTable(
  "table_materials",
  {
    id: serial().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(), // 材质名称，如"刨花板"、"多层板"
    price_per_sqm: numeric("price_per_sqm", { precision: 10, scale: 2 }).notNull(), // 每平方米价格
    description: text("description"),
    is_active: boolean("is_active").default(true).notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("table_materials_is_active_idx").on(table.is_active),
  ]
);

export type ScreenPrice = typeof screenPrices.$inferSelect;
export type QuoteFormula = typeof quoteFormulas.$inferSelect;
export type TableMaterial = typeof tableMaterials.$inferSelect;

// 系统配置表
export const systemConfigs = pgTable(
  "system_configs",
  {
    id: serial().primaryKey(),
    config_key: varchar("config_key", { length: 100 }).notNull().unique(), // 配置键
    config_value: text("config_value").notNull(), // 配置值
    description: text("description"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("system_configs_config_key_idx").on(table.config_key),
  ]
);

export type SystemConfig = typeof systemConfigs.$inferSelect;
