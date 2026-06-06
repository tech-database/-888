# AGENTS.md

## 项目概览
屏风报价应用 - 用于给客户快速配置屏风产品并自动生成报价。包含前台报价配置页面和后台数据库管理页面，适合门店/工厂销售人员使用。

## 版本技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **数据库**: Supabase PostgreSQL（云端数据库）
- **PDF导出**: jspdf + html2canvas

## 目录结构
```
├── public/uploads/         # 图片上传目录
├── src/
│   ├── app/
│   │   ├── api/           # API 接口
│   │   │   ├── style-categories/  # 款式分类 API
│   │   │   ├── thickness-combos/  # 厚度组合 API
│   │   │   ├── styles/    # 屏风形状 API
│   │   │   ├── table-shapes/ # 台面形状 API
│   │   │   ├── parts/     # 部件管理 API
│   │   │   └── upload/    # 图片上传 API
│   │   ├── admin/         # 后台管理页面
│   │   │   ├── style-categories/  # 款式分类管理页面
│   │   │   ├── styles/    # 屏风形状管理页面
│   │   │   ├── table-shapes/ # 台面形状管理页面
│   │   │   ├── parts/     # 部件管理页面
│   │   │   └── page.tsx   # 后台首页
│   │   ├── page.tsx       # 前台报价配置页面（首页）
│   │   └── layout.tsx     # 根布局
│   ├── components/ui/     # Shadcn UI 组件库
│   │   └── image-upload.tsx # 图片上传组件（支持粘贴上传）
│   ├── lib/
│   │   ├── quote-calculator.ts  # 报价计算逻辑（独立封装）
│   │   └── utils.ts       # 通用工具函数
│   └── storage/database/
│       ├── supabase-client.ts  # Supabase 客户端配置
│       └── shared/schema.ts    # 数据库 Schema 定义
├── .env.local              # 环境变量配置（Supabase URL 和密钥）
├── package.json
└── tsconfig.json
```

## 核心功能

### 前台报价页面（首页）
1. 款式选择 - A款、B款、C款等（款式分类）
2. 厚度组合选择 - 20+20、32+32等（根据款式动态过滤）
3. 屏风形状选择 - F形、T形、直排等
4. 台面形状选择 - 直台面、L台面、120度台面等
5. 部件选择 - 钢制柜、木脚、钢脚、活动柜等
6. 尺寸输入 - 宽度、高度、数量
7. 实时报价计算
8. 报价单生成和打印

### 后台管理页面
1. 款式分类管理 - 新增、编辑、删除、启用/停用
2. 厚度组合管理 - 每个款式分类下可添加多个厚度组合
3. 屏风形状管理 - 新增、编辑、删除、启用/停用
4. 台面形状管理 - 新增、编辑、删除、启用/停用
5. 部件管理 - 支持多种计价方式

## 构建和测试命令
- `pnpm dev` - 启动开发环境（端口5000）
- `pnpm build` - 构建生产版本
- `pnpm start` - 启动生产环境
- `pnpm lint` - ESLint 检查
- `pnpm ts-check` - TypeScript 类型检查

## 数据库结构（Supabase PostgreSQL）
- **style_categories** - 款式分类表（A款、B款等）
- **thickness_combos** - 厚度组合表（关联款式分类）
- **styles** - 屏风形状表（F形、T形等）
- **table_shapes** - 台面形状表（直台面、L台面等）
- **parts** - 部件表

## 报价计算逻辑
报价计算逻辑位于 `src/lib/quote-calculator.ts`，独立封装，方便修改公式。

核心公式：
- 面积 = 宽 × 高 ÷ 1,000,000（平方米）
- 部件费用 = 根据计价方式计算
- 小计 = 部件费 + 加工费
- 总价 = 小计

## 开发注意事项
1. 所有图片上传保存在 `public/uploads/` 目录
2. 数据库使用 Supabase PostgreSQL，配置在 `.env.local` 中
3. 页面响应式设计，支持电脑和平板
4. 使用 shadcn/ui 组件，保持界面一致性
5. 图片上传组件支持点击上传和 Ctrl+V 粘贴上传

## 环境变量配置
需要在 `.env.local` 中配置以下变量：
- `COZE_SUPABASE_URL` - Supabase 项目 URL
- `COZE_SUPABASE_SERVICE_ROLE_KEY` - Supabase 服务角色密钥