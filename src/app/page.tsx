"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Ruler, ShoppingCart, ImagePlus, Trash2, Plus, Printer, FileDown, Layers, X } from "lucide-react";
import { calculateQuote } from "@/lib/quote-calculator";

// 类型定义
interface StyleCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
}

interface ThicknessCombo {
  id: number;
  style_category_id: number;
  name: string;
  thickness_values: string;
  is_active: boolean;
}

interface Style {
  id: number;
  name: string;
  description: string | null;
  image_path: string | null;
  is_active: boolean;
}

interface Part {
  id: number;
  name: string;
  category?: 'wood' | 'steel' | string;
  length?: number | null;
  width?: number | null;
  height?: number | null;
  pricing_type: string;
  unit_price?: number; // 兼容旧字段
  unit_price_particle?: number; // 刨花板价格
  unit_price_plywood?: number; // 多层板价格
  unit: string;
  image_path: string | null;
  is_active: boolean;
}

interface TableShape {
  id: number;
  name: string;
  description: string | null;
  image_path: string | null;
  is_active: boolean;
}

interface ScreenCountRule {
  id: number;
  style_id: number;
  style_name: string;
  formula1: string;
  formula2: string;
  description: string | null;
  is_active: boolean;
}

interface QuoteFormula {
  id: number;
  name: string;
  formula_key: string;
  item_type: string;
  expression: string;
  unit_price: string | number;
  unit: string;
  is_active: boolean;
}

interface ScreenPrice {
  id: number;
  style_category_id: number | null;
  material_type?: 'wood' | 'steel' | string | null;
  thickness: number;
  price_per_sqm: string | number;
  is_active: boolean;
}

interface TableMaterial {
  id: number;
  name: string;
  price_per_sqm: number;
  description: string | null;
  is_active: boolean;
}

interface SelectedPart {
  partId: number;
  part: Part;
  quantity: number | '';
  customPrice?: number;
}

interface QuoteResult {
  styleFee: number;
  shapeFee: number;
  partsFee: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  items: { itemType: string; itemName: string; unitPrice: number; quantity: number; subtotal: number }[];
}

interface ApiResult<T> {
  success: boolean;
  data: T;
  error?: string;
}

type ScreenMaterial = 'wood' | 'steel';

const SCREEN_MATERIAL_OPTIONS: { value: ScreenMaterial; label: string }[] = [
  { value: 'wood', label: '木制' },
  { value: 'steel', label: '钢制' },
];

export default function QuotePage() {
  // 状态
  const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
  const [thicknessCombos, setThicknessCombos] = useState<ThicknessCombo[]>([]);
  const [styles, setStyles] = useState<Style[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [tableShapes, setTableShapes] = useState<TableShape[]>([]);
  const [tableMaterials, setTableMaterials] = useState<TableMaterial[]>([]);
  const [screenCountRules, setScreenCountRules] = useState<ScreenCountRule[]>([]);
  const [quoteFormulas, setQuoteFormulas] = useState<QuoteFormula[]>([]);
  const [screenPrices, setScreenPrices] = useState<ScreenPrice[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<StyleCategory | null>(null);
  const [selectedCombo, setSelectedCombo] = useState<ThicknessCombo | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<Style | null>(null);
  const [selectedTableShape, setSelectedTableShape] = useState<TableShape | null>(null);
  const [selectedTableMaterial, setSelectedTableMaterial] = useState<TableMaterial | null>(null);
  const [selectedParts, setSelectedParts] = useState<SelectedPart[]>([]);
  const [pendingPartId, setPendingPartId] = useState<string>('');
  const [commonPartIds, setCommonPartIds] = useState<number[] | null>(null);
  const [selectedScreenMaterial, setSelectedScreenMaterial] = useState<ScreenMaterial>('wood');
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [quoteError, setQuoteError] = useState<string>('');
  const [showQuoteDialog, setShowQuoteDialog] = useState<boolean>(false);
  const [previewPart, setPreviewPart] = useState<Part | null>(null);
  
  // 单人位尺寸输入（使用空字符串避免0追加问题）
  const [singleLength, setSingleLength] = useState<string>(''); // 长
  const [singleWidth, setSingleWidth] = useState<string>(''); // 宽
  const [singleHeight, setSingleHeight] = useState<string>(''); // 高
  const [personCount, setPersonCount] = useState<string>('1'); // 几人位

  // 数量输入（台面数量，屏风数量根据规则自动计算）

  // 解析厚度组合的厚度值（支持JSON数组格式和"32+32"字符串格式）
  const calculatedTableCount = Math.max(0, parseInt(personCount) || 0);
  const parsedThicknessValues = useMemo(() => {
    if (!selectedCombo?.thickness_values) return [];

    const value = selectedCombo.thickness_values;
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map(Number).filter((item) => Number.isFinite(item) && item > 0);
      }
      if (typeof parsed === 'number' && parsed > 0) {
        return [parsed];
      }
    } catch {
      // Fall through to plus-separated parsing.
    }

    return value
      .split('+')
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isFinite(item) && item > 0);
  }, [selectedCombo]);
  const calculatedScreenCounts = useMemo(() => {
    const personCountNum = parseInt(personCount) || 1;
    const rule = screenCountRules.find((item) =>
      item.style_id === selectedStyle?.id && item.is_active
    );

    const evaluateFormula = (formula: string): number => {
      const normalized = formula.trim().replace(/\u4f4d\u6570/g, 'personCount');
      if (normalized === '0') return 0;
      if (normalized === 'personCount') return personCountNum;

      const match = normalized.match(/^personCount\s*([+\-/*])\s*(\d+(?:\.\d+)?)$/);
      if (!match) return personCountNum;

      const operator = match[1];
      const value = Number(match[2]);
      if (!Number.isFinite(value)) return personCountNum;

      if (operator === '+') return Math.max(0, Math.floor(personCountNum + value));
      if (operator === '-') return Math.max(0, Math.floor(personCountNum - value));
      if (operator === '*') return Math.max(0, Math.floor(personCountNum * value));
      if (operator === '/') return value === 0 ? 0 : Math.max(0, Math.floor(personCountNum / value));

      return personCountNum;
    };

    if (rule) {
      return [evaluateFormula(rule.formula1), evaluateFormula(rule.formula2)];
    }

    return [personCountNum, personCountNum];
  }, [selectedStyle, personCount, screenCountRules]);

  useEffect(() => {
    const fetchWithRetry = async <T,>(url: string, retries = 3): Promise<ApiResult<T[]>> => {
      for (let i = 0; i < retries; i++) {
        try {
          const res = await fetch(url);
          const data = await res.json();
          if (data.success) {
            return data as ApiResult<T[]>;
          }
          // 如果API返回失败，等待后重试
          if (i < retries - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch {
          if (i < retries - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }
      return { success: false, data: [] };
    };

    const fetchData = async () => {
      try {
        // 分别获取每个API的数据，带重试机制
        const catData = await fetchWithRetry<StyleCategory>("/api/style-categories");
        const comboData = await fetchWithRetry<ThicknessCombo>("/api/thickness-combos");
        const stylesData = await fetchWithRetry<Style>("/api/styles");
        const partsData = await fetchWithRetry<Part>("/api/parts");
        const tableData = await fetchWithRetry<TableShape>("/api/table-shapes");
        const materialData = await fetchWithRetry<TableMaterial>("/api/table-materials");
        const rulesData = await fetchWithRetry<ScreenCountRule>("/api/screen-count-rules");
        const formulaData = await fetchWithRetry<QuoteFormula>("/api/quote-formulas");
        const screenPriceData = await fetchWithRetry<ScreenPrice>("/api/screen-prices");

        setStyleCategories(catData.data || []);
        setThicknessCombos(comboData.data || []);
        setStyles(stylesData.data || []);
        setParts(partsData.data || []);
        setScreenCountRules(rulesData.data || []);
        setQuoteFormulas(formulaData.data || []);
        setScreenPrices(screenPriceData.data || []);
        if (tableData.success && tableData.data) {
          setTableShapes(tableData.data);
        }
        if (materialData.success && materialData.data) {
          setTableMaterials(materialData.data);
          // 自动选择第一个材质
          if (materialData.data.length > 0) {
            setSelectedTableMaterial(materialData.data[0]);
          }
        }
      } catch (error) {
        console.error("加载数据失败:", error);
      }
    };

    fetchData();
  }, []);

  // 获取当前选中款式分类对应的厚度组合
  const availableCombos = selectedCategory
    ? thicknessCombos.filter(c => c.style_category_id === selectedCategory.id && c.is_active)
    : [];

  // 选择款式分类时，清空厚度组合选择
  const handleSelectCategory = (category: StyleCategory | null) => {
    setSelectedCategory(category);
    setSelectedCombo(null); // 清空厚度组合选择
  };

  // 选择厚度组合
  const handleSelectCombo = (combo: ThicknessCombo | null) => {
    setSelectedCombo(combo);
  };

  useEffect(() => {
    if (selectedStyle && selectedCombo) {
      try {
        const result = calculateQuote({
          length: Number(singleLength) || 0,
          width: Number(singleWidth) || 0,
          height: Number(singleHeight) || 0,
          personCount: Number(personCount) || 1,
          thickness: 0,
          styleCategoryId: selectedCategory?.id ?? null,
          styleCategoryName: selectedCategory?.name ?? null,
          thicknessValues: parsedThicknessValues,
          screenCounts: calculatedScreenCounts,
          tableCount: calculatedTableCount,
          selectedParts,
          quoteFormulas,
          screenPrices,
          selectedTableMaterial,
          selectedScreenMaterial,
        });
        setQuoteResult(result);
        setQuoteError('');
      } catch (error) {
        setQuoteResult(null);
        setQuoteError(error instanceof Error ? error.message : '报价计算失败，请检查后台价格配置');
      }
    } else {
      setQuoteError('');
      setQuoteResult(null);
    }
  }, [selectedStyle, selectedCombo, selectedCategory, selectedParts, singleLength, singleWidth, singleHeight, personCount, calculatedScreenCounts, calculatedTableCount, parsedThicknessValues, quoteFormulas, screenPrices, selectedTableMaterial, selectedScreenMaterial]);

  const getAvailableTableShapes = (styleName: string | undefined): TableShape[] => {
    const activeTableShapes = tableShapes.filter(t => t.is_active);
    if (!styleName) return activeTableShapes;

    const normalizedStyleName = styleName.replace(/\u578b/g, '\u5f62');

    if (
      normalizedStyleName.includes('\u76f4\u53f0\u9762\u53cc\u8fb9\u5f62') ||
      normalizedStyleName.includes('\u76f4\u53f0\u9762\u5355\u8fb9\u5f62')
    ) {
      return activeTableShapes.filter(t => t.name.includes('\u76f4\u53f0\u9762'));
    }

    if (normalizedStyleName.includes('Y\u53f0\u9762Y\u5b57\u5f62')) {
      return activeTableShapes.filter(t => t.name.includes('120\u5ea6'));
    }

    return activeTableShapes.filter(t => !t.name.includes('120\u5ea6'));
  };

  // 计算当前可用的台面形状（用于渲染）
  const availableTableShapes = getAvailableTableShapes(selectedStyle?.name);

  // 选择形状
  const handleSelectStyle = (style: Style | null) => {
    setSelectedStyle(style);
    
    // 根据屏风形状自动调整台面形状选择
    const availableTableShapes = getAvailableTableShapes(style?.name);
    
    // 如果当前选中的台面形状不在可用列表中，自动选择第一个可用的
    if (selectedTableShape && !availableTableShapes.find(t => t.id === selectedTableShape.id)) {
      setSelectedTableShape(availableTableShapes[0] || null);
    }
    // 如果没有选中台面形状且有可用选项，自动选择第一个
    if (!selectedTableShape && availableTableShapes.length > 0) {
      setSelectedTableShape(availableTableShapes[0]);
    }
  };

  // 选择/取消选择部件
  const activeParts = parts.filter((part) =>
    part.is_active && (part.category || 'wood') === selectedScreenMaterial
  );
  const pendingPart = activeParts.find(part => part.id === Number(pendingPartId)) || null;
  const commonParts = commonPartIds === null
    ? activeParts.slice(0, 4)
    : commonPartIds
      .map((id) => activeParts.find((part) => part.id === id))
      .filter((part): part is Part => Boolean(part))
      .slice(0, 4);

  useEffect(() => {
    if (parts.length === 0 || commonPartIds !== null) return;

    const saved = window.localStorage.getItem(`quote-common-part-ids-${selectedScreenMaterial}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCommonPartIds(parsed.map(Number).filter(Number.isFinite).slice(0, 4));
          return;
        }
      } catch {
        // Fall back to the first four active parts when saved data is invalid.
      }
    }

    setCommonPartIds(activeParts.slice(0, 4).map((part) => part.id));
  }, [activeParts, commonPartIds, parts.length, selectedScreenMaterial]);

  useEffect(() => {
    setPendingPartId('');
    setCommonPartIds(null);
    setSelectedParts((currentParts) =>
      currentParts.filter((item) => (item.part.category || 'wood') === selectedScreenMaterial)
    );
  }, [selectedScreenMaterial]);

  const updateCommonPartIds = (nextIds: number[]) => {
    const limitedIds = nextIds.slice(0, 4);
    setCommonPartIds(limitedIds);
    window.localStorage.setItem(`quote-common-part-ids-${selectedScreenMaterial}`, JSON.stringify(limitedIds));
  };

  const handleAddCommonPart = () => {
    if (!pendingPart) return;

    const currentIds = commonPartIds ?? commonParts.map((part) => part.id);
    if (currentIds.includes(pendingPart.id)) return;
    if (currentIds.length >= 4) {
      alert('常用部件最多保留4个，请先删除一个');
      return;
    }

    updateCommonPartIds([...currentIds, pendingPart.id]);
  };

  const handleRemoveCommonPart = (partId: number) => {
    const currentIds = commonPartIds ?? commonParts.map((part) => part.id);
    updateCommonPartIds(currentIds.filter((id) => id !== partId));
  };

  const formatPartSize = (part: Part) => {
    const values = [part.length, part.width, part.height]
      .map(value => Number(value) || 0)
      .filter(value => value > 0);

    if (values.length === 0) {
      return '\u672a\u8bbe\u7f6e\u5c3a\u5bf8';
    }

    return `${values.join(' x ')}mm`;
  };

  const handleAddSelectedPart = (part: Part) => {
    const existingPart = selectedParts.find((sp) => sp.partId === part.id);
    if (existingPart) {
      setSelectedParts(
        selectedParts.map((sp) =>
          sp.partId === part.id ? { ...sp, quantity: (Number(sp.quantity) || 0) + 1 } : sp
        )
      );
      return;
    }

    setSelectedParts([
      ...selectedParts,
      { partId: part.id, part, quantity: 1 },
    ]);
  };

  // 更新部件数量
  const handleUpdatePartQuantity = (partId: number, quantity: number | '') => {
    setSelectedParts(
      selectedParts.map((sp) =>
        sp.partId === partId ? { ...sp, quantity } : sp
      )
    );
  };

  const handlePartQuantityBlur = (partId: number, quantity: number | '') => {
    if (quantity === '' || quantity < 1) {
      handleUpdatePartQuantity(partId, 1);
    }
  };

  // 移除部件
  const handleRemovePart = (partId: number) => {
    setSelectedParts(selectedParts.filter((sp) => sp.partId !== partId));
  };

  // 生成报价单
  const handleGenerateQuote = () => {
    setShowQuoteDialog(true);
  };

  // 打印报价单
  const handlePrint = () => {
    window.print();
  };

  // 导出PDF
  const handleExportPDF = async () => {
    alert("PDF导出功能即将实现");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">屏风报价系统</h1>
        <Button variant="outline" onClick={() => window.location.href = "/admin"}>
          后台管理
        </Button>
      </header>

      {/* 主内容区 */}
      <main className="p-6 max-w-6xl mx-auto">
        {/* 款式与形状选择卡片 */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4" />
              款式与形状选择
            </CardTitle>
          </CardHeader>
          {/* 单人位尺寸输入 - 横向排列 */}
          <div className="px-6 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-sm font-medium text-slate-600">单人位尺寸：</span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">长</label>
                <input
                  type="number"
                  value={singleLength}
                  onChange={(e) => setSingleLength(e.target.value)}
                  className="w-20 px-2 py-1 border border-slate-200 rounded text-sm focus:border-blue-500 focus:outline-none"
                  placeholder="长"
                />
                <span className="text-xs text-slate-500">mm</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">宽</label>
                <input
                  type="number"
                  value={singleWidth}
                  onChange={(e) => setSingleWidth(e.target.value)}
                  className="w-20 px-2 py-1 border border-slate-200 rounded text-sm focus:border-blue-500 focus:outline-none"
                  placeholder="宽"
                />
                <span className="text-xs text-slate-500">mm</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">高</label>
                <input
                  type="number"
                  value={singleHeight}
                  onChange={(e) => setSingleHeight(e.target.value)}
                  className="w-20 px-2 py-1 border border-slate-200 rounded text-sm focus:border-blue-500 focus:outline-none"
                  placeholder="高"
                />
                <span className="text-xs text-slate-500">mm</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">几人位</label>
                <input
                  type="number"
                  value={personCount}
                  onChange={(e) => setPersonCount(e.target.value)}
                  className="w-16 px-2 py-1 border border-slate-200 rounded text-sm focus:border-blue-500 focus:outline-none"
                  placeholder="几人位"
                  min="1"
                />
                <span className="text-xs text-slate-500">人位</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">屏风材质</span>
                <select
                  value={selectedScreenMaterial}
                  onChange={(event) => setSelectedScreenMaterial(event.target.value as ScreenMaterial)}
                  className="h-8 w-24 rounded border border-slate-200 bg-white px-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  {SCREEN_MATERIAL_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <CardContent>
            {/* 左侧：款式分类、厚度组合、形状选择，右侧：形状图片预览 */}
            <div className="flex gap-4 items-stretch">
              {/* 左侧：四个下拉选择 */}
              <div className="w-1/3 space-y-4 flex flex-col">
                {/* 款式选择（大款式：A款、B款等） */}
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-2 block">款式选择</label>
                  <select
                    value={selectedCategory?.id || ''}
                    onChange={(e) => {
                      const category = styleCategories.find(c => c.id === Number(e.target.value));
                      handleSelectCategory(category || null);
                    }}
                    className="w-full p-2 border border-slate-200 rounded-md text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">请选择款式</option>
                    {styleCategories.filter(c => c.is_active).map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {styleCategories.length === 0 && (
                    <p className="text-xs text-slate-500 mt-1">暂无款式，请在后台添加</p>
                  )}
                </div>
                
                {/* 厚度组合选择 */}
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-2 block">厚度组合选择</label>
                  <select
                    value={selectedCombo?.id || ''}
                    onChange={(e) => {
                      const combo = thicknessCombos.find(c => c.id === Number(e.target.value));
                      handleSelectCombo(combo || null);
                    }}
                    className="w-full p-2 border border-slate-200 rounded-md text-sm focus:border-blue-500 focus:outline-none"
                    disabled={!selectedCategory}
                  >
                    <option value="">请选择厚度组合</option>
                    {availableCombos.map((combo) => (
                      <option key={combo.id} value={combo.id}>
                        {combo.name}
                      </option>
                    ))}
                  </select>
                  {!selectedCategory && (
                    <p className="text-xs text-slate-500 mt-1">请先选择款式</p>
                  )}
                  {selectedCategory && availableCombos.length === 0 && (
                    <p className="text-xs text-slate-500 mt-1">该款式暂无厚度组合</p>
                  )}
                </div>
                
                {/* 屏风形状选择（F形、T形等） */}
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-2 block">屏风形状</label>
                  <select
                    value={selectedStyle?.id || ''}
                    onChange={(e) => {
                      const style = styles.find((s) => s.id === parseInt(e.target.value));
                      handleSelectStyle(style || null);
                    }}
                    className="w-full p-2 border border-slate-200 rounded-md text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">请选择屏风形状</option>
                    {styles.filter(s => s.is_active).map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.name}
                      </option>
                    ))}
                  </select>
                  {styles.length === 0 && (
                    <p className="text-xs text-slate-500 mt-1">暂无屏风形状，请在后台添加</p>
                  )}
                </div>
                
                {/* 台面形状选择 */}
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-2 block">台面形状</label>
                  <select
                    value={selectedTableShape?.id || ''}
                    onChange={(e) => {
                      const tableShape = availableTableShapes.find((t) => t.id === parseInt(e.target.value));
                      setSelectedTableShape(tableShape || null);
                    }}
                    className="w-full p-2 border border-slate-200 rounded-md text-sm focus:border-blue-500 focus:outline-none"
                    disabled={availableTableShapes.length === 0}
                  >
                    <option value="">请选择台面形状</option>
                    {availableTableShapes.map((tableShape) => (
                      <option key={tableShape.id} value={tableShape.id}>
                        {tableShape.name}
                      </option>
                    ))}
                  </select>
                  {availableTableShapes.length === 0 && selectedStyle && (
                    <p className="text-xs text-slate-500 mt-1">该屏风形状暂无匹配的台面形状</p>
                  )}
                  {!selectedStyle && (
                    <p className="text-xs text-slate-500 mt-1">请先选择屏风形状</p>
                  )}
                </div>

                {/* 台面材质选择 */}
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-2 block">选择材质</label>
                  <select
                    value={selectedTableMaterial?.id || ''}
                    onChange={(e) => {
                      const material = tableMaterials.find((m) => m.id === parseInt(e.target.value));
                      setSelectedTableMaterial(material || null);
                    }}
                    className="w-full p-2 border border-slate-200 rounded-md text-sm focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">请选择材质</option>
                    {tableMaterials.filter(m => m.is_active).map((material) => (
                      <option key={material.id} value={material.id}>
                        {material.name}
                      </option>
                    ))}
                  </select>
                  {tableMaterials.length === 0 && (
                    <p className="text-xs text-slate-500 mt-1">暂无台面材质，请在后台添加</p>
                  )}
                </div>
              </div>
              {/* 右侧：图片预览区（屏风形状 + 台面形状） + 单人位尺寸输入 */}
              <div className="flex-1 flex gap-3 min-h-0">
                {/* 屏风形状图片 */}
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="text-sm font-medium text-slate-600 mb-1 text-center shrink-0">
                    {selectedStyle?.name || '屏风形状'}
                  </div>
                  {selectedStyle?.image_path ? (
                    <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden border border-slate-200">
                      <Image
                        src={selectedStyle.image_path}
                        alt={selectedStyle?.name || '屏风形状'}
                        fill
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
                      请选择屏风形状
                    </div>
                  )}
                </div>
                {/* 台面形状图片 */}
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="text-sm font-medium text-slate-600 mb-1 text-center shrink-0">
                    {selectedTableShape?.name || '台面形状'}
                  </div>
                  {selectedTableShape?.image_path ? (
                    <div className="relative flex-1 min-h-0 rounded-lg overflow-hidden border border-slate-200">
                      <Image
                        src={selectedTableShape.image_path}
                        alt={selectedTableShape?.name || '台面形状'}
                        fill
                        className="object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex-1 min-h-0 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
                      请选择台面形状
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 数量卡片 */}
        {/* 数量卡片 */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Ruler className="h-4 w-4" />
              {"\u6570\u91cf\uff08\u81ea\u52a8\u8ba1\u7b97\uff09"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-6 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <span className="text-sm font-medium text-slate-600 mb-3 block">{"\u5c4f\u98ce\u6570\u91cf\uff1a"}</span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                    <div className="text-xs text-slate-500 mb-1">{"\u7b2c\u4e00\u7ec4"}</div>
                    <div className="text-2xl font-semibold text-slate-900">{calculatedScreenCounts[0]}</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                    <div className="text-xs text-slate-500 mb-1">{"\u7b2c\u4e8c\u7ec4"}</div>
                    <div className="text-2xl font-semibold text-slate-900">{calculatedScreenCounts[1]}</div>
                  </div>
                </div>
              </div>

              <div className="flex-1 min-w-[200px]">
                <span className="text-sm font-medium text-slate-600 mb-3 block">{"\u53f0\u9762\u6570\u91cf\uff1a"}</span>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                  <div className="text-xs text-slate-500 mb-1">{"\u6309\u4eba\u4f4d\u6570\u81ea\u52a8\u8ba1\u7b97"}</div>
                  <div className="text-2xl font-semibold text-slate-900">{calculatedTableCount}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 部件选择卡片 */}
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              {"\u90e8\u4ef6\u9009\u62e9"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="w-1/2 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <select
                      value={pendingPartId}
                      onChange={(e) => setPendingPartId(e.target.value)}
                      className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:border-blue-500 focus:outline-none"
                      disabled={activeParts.length === 0}
                    >
                      <option value="">{"\u8bf7\u9009\u62e9\u90e8\u4ef6"}</option>
                      {activeParts.map((part) => (
                        <option key={part.id} value={part.id}>
                          {part.name} - {formatPartSize(part)}
                        </option>
                      ))}
                    </select>

                    <div className="rounded-md border border-slate-200 bg-slate-50">
                      <div className="flex h-8 items-center justify-between border-b border-slate-200 px-2">
                        <Label className="text-xs text-slate-600">{"\u5e38\u7528\u90e8\u4ef6"}</Label>
                        <button
                          type="button"
                          onClick={handleAddCommonPart}
                          disabled={!pendingPart}
                          className="text-xs text-blue-600 disabled:text-slate-300"
                        >
                          {"\u52a0\u5165\u5e38\u7528"}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 p-2">
                        {Array.from({ length: 4 }).map((_, index) => {
                          const part = commonParts[index];

                          return (
                            <div
                              key={part?.id ?? `empty-${index}`}
                              className="relative h-8 min-w-0 rounded-md border border-slate-200 bg-white text-sm transition hover:border-blue-300 hover:bg-blue-50"
                            >
                              {part ? (
                                <>
                              <button
                                type="button"
                                onClick={() => setPendingPartId(String(part.id))}
                                    className="flex h-full w-full items-center px-2 pr-6 text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                <span className="truncate font-medium text-slate-900">{part.name}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCommonPart(part.id)}
                                className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                                title="删除常用"
                              >
                                <X className="h-3 w-3" />
                              </button>
                                </>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="min-h-[198px] rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex flex-col items-center justify-center">
                    {pendingPart?.image_path ? (
                      <button
                        type="button"
                        onClick={() => setPreviewPart(pendingPart)}
                        className="w-full flex-1 min-h-[166px] cursor-zoom-in"
                        title="点击放大查看"
                      >
                        <img src={pendingPart.image_path} alt={pendingPart.name} className="w-full h-full max-h-[166px] object-contain" />
                      </button>
                    ) : (
                      <div className="flex-1 min-h-[166px] flex flex-col items-center justify-center text-center text-slate-400">
                        <ImagePlus className="h-10 w-10 mx-auto mb-2" />
                        <p className="text-sm">{"\u56fe\u7247\u9884\u89c8"}</p>
                      </div>
                    )}
                    <div className="w-full border-t border-slate-200 bg-white/70 px-2 py-1.5 text-center text-xs text-slate-500">
                      {"\u6b64\u56fe\u4e3a\u53c2\u8003\u56fe \u4e0d\u662f\u5b9e\u7269\u56fe"}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={() => pendingPart && handleAddSelectedPart(pendingPart)}
                  disabled={!pendingPart}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {"\u6dfb\u52a0\u90e8\u4ef6"}
                </Button>

                {parts.length === 0 && (
                  <p className="text-sm text-slate-500">{"\u6682\u65e0\u90e8\u4ef6\uff0c\u8bf7\u5728\u540e\u53f0\u6dfb\u52a0"}</p>
                )}
              </div>

              <div className="w-1/2 border-l pl-4">
                <ScrollArea className="h-[250px]">
                  {selectedParts.length > 0 ? (
                    <div className="space-y-2 pr-4">
                      {selectedParts.map((sp) => (
                        <div key={sp.partId} className="flex items-center gap-2 p-2 bg-slate-50 rounded">
                          {sp.part.image_path ? (
                            <button
                              type="button"
                              onClick={() => setPreviewPart(sp.part)}
                              className="h-10 w-10 shrink-0 cursor-zoom-in overflow-hidden rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                              title="点击放大查看"
                            >
                              <img src={sp.part.image_path} alt={sp.part.name} className="w-full h-full object-cover" />
                            </button>
                          ) : (
                            <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center">
                              <ImagePlus className="h-5 w-5 text-slate-400" />
                            </div>
                          )}
                          <div className="flex-1">
                            <span className="text-sm font-medium">{sp.part.name}</span>
                            <span className="text-xs text-slate-500 block">{formatPartSize(sp.part)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">{"\u6570\u91cf"}</span>
                            <Input
                              type="number"
                              value={sp.quantity}
                              onChange={(e) => {
                                const value = e.target.value;
                                handleUpdatePartQuantity(sp.partId, value === '' ? '' : parseInt(value));
                              }}
                              onBlur={() => handlePartQuantityBlur(sp.partId, sp.quantity)}
                              className="w-16 h-8 text-sm"
                              min={1}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemovePart(sp.partId)}
                              className="h-8"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-[230px] flex items-center justify-center">
                      <div className="text-center text-slate-400">
                        <ShoppingCart className="h-8 w-8 mx-auto mb-2" />
                        <p className="text-sm">{"\u70b9\u51fb\u6dfb\u52a0\u540e\u663e\u793a\u5df2\u9009\u5217\u8868"}</p>
                      </div>
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">报价明细</CardTitle>
          </CardHeader>
            <CardContent>
              {quoteError && (
                <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {quoteError}
                </div>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名称</TableHead>
                    <TableHead>单价</TableHead>
                    <TableHead>数量</TableHead>
                    <TableHead>小计</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quoteResult?.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.itemName}</TableCell>
                      <TableCell>¥{item.unitPrice.toFixed(2)}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>¥{item.subtotal.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  {(quoteResult?.items.length === 0 || !quoteResult) && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-slate-500">
                        请输入尺寸并选择部件
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium">总价：</span>
                  <span className="text-2xl font-bold text-blue-600">
                    ¥{quoteResult?.total.toFixed(2) || "0.00"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 操作按钮 */}
        <div className="mt-4 flex gap-4 justify-center">
          <Button onClick={handleGenerateQuote} disabled={!selectedStyle || !selectedCombo || selectedParts.length === 0}>
            <Plus className="h-4 w-4 mr-2" />
            生成报价单
          </Button>
          <Button variant="outline" onClick={handlePrint} disabled={!selectedStyle || !selectedCombo}>
            <Printer className="h-4 w-4 mr-2" />
            打印
          </Button>
          <Button variant="outline" onClick={handleExportPDF} disabled={!selectedStyle || !selectedCombo}>
            <FileDown className="h-4 w-4 mr-2" />
            导出PDF
          </Button>
        </div>
      </main>

      {/* 报价单对话框 */}
      <Dialog open={showQuoteDialog} onOpenChange={setShowQuoteDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>报价单预览</DialogTitle>
          </DialogHeader>
          <div className="p-4 border rounded-lg" id="quote-preview">
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold">屏风报价单</h2>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span>报价日期：</span>
                <span>{new Date().toLocaleDateString()}</span>
                <span>款式：</span>
                <span>{selectedCategory?.name || '-'}</span>
                <span>厚度组合：</span>
                <span>{selectedCombo?.name || '-'}</span>
                <span>形状：</span>
                <span>{selectedStyle?.name}</span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>部件</TableHead>
                    <TableHead>单价</TableHead>
                    <TableHead>数量</TableHead>
                    <TableHead>小计</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {quoteResult?.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.itemName}</TableCell>
                      <TableCell>{"\u00a5"}{item.unitPrice.toFixed(2)}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{"\u00a5"}{item.subtotal.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="text-right text-xl font-bold text-blue-600">
                {"\u603b\u4ef7\uff1a\u00a5"}{quoteResult?.total.toFixed(2) || "0.00"}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuoteDialog(false)}>
              关闭
            </Button>
            <Button onClick={handlePrint}>
              打印
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewPart} onOpenChange={(open) => !open && setPreviewPart(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewPart?.name}</DialogTitle>
          </DialogHeader>
          <div className="min-h-[420px] rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
            {previewPart?.image_path ? (
              <img
                src={previewPart.image_path}
                alt={previewPart.name}
                className="max-h-[70vh] w-full object-contain"
              />
            ) : (
              <div className="text-center text-slate-400">
                <ImagePlus className="h-10 w-10 mx-auto mb-2" />
                <p className="text-sm">{"\u6682\u65e0\u56fe\u7247"}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
