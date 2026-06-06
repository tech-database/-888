export interface PartLike {
  id: number;
  name: string;
  pricing_type: 'fixed' | 'area' | 'length' | 'unit' | string;
  unit_price?: number; // 兼容旧字段
  unit_price_particle?: number; // 刨花板价格
  unit_price_plywood?: number; // 多层板价格
  unit: string;
  image_path?: string | null;
  length?: number | null;
  width?: number | null;
  height?: number | null;
}

export interface QuoteInput {
  length: number;
  width: number;
  height: number;
  personCount: number;
  thickness: number;
  styleCategoryId?: number | null;
  styleCategoryName?: string | null;
  thicknessValues?: number[];
  screenCounts?: number[];
  tableCount?: number;
  stylePrice?: number;
  shapePrice?: number;
  selectedParts: SelectedPart[];
  quoteFormulas?: QuoteFormulaLike[];
  screenPrices?: ScreenPriceLike[];
  discountPercent?: number;
  taxPercent?: number;
  selectedTableMaterial?: TableMaterialLike | null;
  selectedScreenMaterial?: 'wood' | 'steel';
}

export interface SelectedPart {
  partId: number;
  part: PartLike;
  quantity: number | '';
  customPrice?: number;
}

export interface QuoteResult {
  singleArea: number;
  totalArea: number;
  screenFee: number;
  tableFee: number;
  styleFee: number;
  shapeFee: number;
  partsFee: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  items: QuoteResultItem[];
}

export interface QuoteResultItem {
  itemType: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface QuoteFormulaLike {
  id?: number;
  name: string;
  formula_key: string;
  item_type: string;
  expression: string;
  unit_price: number | string;
  unit?: string | null;
  is_active: boolean;
}

export interface ScreenPriceLike {
  style_category_id?: number | string | null;
  material_type?: 'wood' | 'steel' | string | null;
  thickness: number | string;
  price_per_sqm: number | string;
  is_active: boolean;
}

export interface TableMaterialLike {
  id?: number;
  name: string;
  price_per_sqm: number | string;
  description?: string | null;
  is_active?: boolean;
}

function getScreenUnitPrice(input: QuoteInput, thickness?: number) {
  if (!thickness) {
    throw new Error('缺少屏风厚度，请检查厚度组合配置');
  }

  const styleCategoryId = Number(input.styleCategoryId);
  if (!Number.isFinite(styleCategoryId) || styleCategoryId <= 0) {
    throw new Error('缺少款式分类，请先选择款式');
  }

  const selectedMaterial = input.selectedScreenMaterial || 'wood';
  const matchedPrice = input.screenPrices?.find((price) =>
    price.is_active &&
    Number(price.style_category_id) === styleCategoryId &&
    (price.material_type || 'wood') === selectedMaterial &&
    Number(price.thickness) === Number(thickness)
  );

  if (!matchedPrice) {
    const categoryName = input.styleCategoryName || `ID ${styleCategoryId}`;
    const materialLabel = selectedMaterial === 'steel' ? '钢制' : '木制';
    throw new Error(`未找到 ${categoryName} ${materialLabel}${thickness}mm 屏风价格，请先在后台配置屏风价格`);
  }

  const unitPrice = Number(matchedPrice.price_per_sqm);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error(`${thickness}mm 屏风价格配置无效，请检查后台屏风价格`);
  }

  return unitPrice;
}

function calculateScreenItems(input: QuoteInput): QuoteResultItem[] {
  const screenCounts = input.screenCounts || [];
  const length = Number(input.length) || 0;
  const height = Number(input.height) || 0;
  const singleArea = (length * height) / 1_000_000;
  const materialLabel = input.selectedScreenMaterial === 'steel' ? '钢制' : '木制';

  return screenCounts
    .map((quantity, index) => {
      const safeQuantity = Number(quantity) || 0;
      if (safeQuantity <= 0) return null;

      const thickness = input.thicknessValues?.[index];
      const unitPrice = getScreenUnitPrice(input, thickness);
      const subtotal = singleArea * unitPrice * safeQuantity;

      return {
        itemType: 'screen',
        itemName: thickness ? `${materialLabel}${thickness}mm屏风` : `${materialLabel}屏风`,
        unitPrice,
        quantity: safeQuantity,
        subtotal,
      };
    })
    .filter((item): item is QuoteResultItem => Boolean(item));
}

function calculatePartsItems(input: QuoteInput): QuoteResultItem[] {
  return input.selectedParts.map((sp) => {
    const quantity = Number(sp.quantity) || 1;
    
    // 根据选择的材质决定使用哪个价格
    let unitPrice: number;
    if (input.selectedTableMaterial) {
      const materialName = input.selectedTableMaterial.name || '';
      if (materialName.includes('多层') || materialName.includes('plywood') || materialName.includes('Plywood')) {
        // 多层板材质
        unitPrice = sp.customPrice ?? Number(sp.part.unit_price_plywood) ?? Number(sp.part.unit_price_particle) ?? Number(sp.part.unit_price) ?? 0;
      } else {
        // 刨花板材质或其他材质
        unitPrice = sp.customPrice ?? Number(sp.part.unit_price_particle) ?? Number(sp.part.unit_price_plywood) ?? Number(sp.part.unit_price) ?? 0;
      }
    } else {
      // 默认使用刨花板价格
      unitPrice = sp.customPrice ?? Number(sp.part.unit_price_particle) ?? Number(sp.part.unit_price_plywood) ?? Number(sp.part.unit_price) ?? 0;
    }
    
    let subtotal: number;
    
    // 根据部件的计价方式计算
    switch (sp.part.pricing_type) {
      case 'area':
        // 按面积计价，假设用单人位面积
        const singleArea = ((Number(input.length) || 0) * (Number(input.height) || 0)) / 1_000_000;
        subtotal = singleArea * unitPrice * quantity;
        break;
      case 'length':
        // 按长度计价，单位是mm，转成米
        const length = (Number(sp.part.length) || Number(input.length) || 0) / 1000;
        subtotal = length * unitPrice * quantity;
        break;
      case 'fixed':
        // 固定价格，不考虑数量
        subtotal = unitPrice;
        break;
      case 'unit':
      default:
        // 按件计价
        subtotal = unitPrice * quantity;
        break;
    }
    
    return {
      itemType: 'part',
      itemName: sp.part.name,
      unitPrice,
      quantity,
      subtotal,
    };
  });
}

function calculateTableItems(input: QuoteInput): QuoteResultItem[] {
  const tableCount = Number(input.tableCount) || 0;
  if (!input.selectedTableMaterial || tableCount <= 0) return [];

  const length = Number(input.length) || 0;
  const width = Number(input.width) || 0;
  const singleTableArea = (length * width) / 1_000_000; // 平方毫米转平方米
  const unitPrice = Number(input.selectedTableMaterial.price_per_sqm) || 0;
  const subtotal = singleTableArea * unitPrice * tableCount;

  return [
    {
      itemType: 'table',
      itemName: `${input.selectedTableMaterial.name}台面`,
      unitPrice,
      quantity: tableCount,
      subtotal,
    },
  ];
}

export function calculateQuote(input: QuoteInput): QuoteResult {
  const screenItems = calculateScreenItems(input);
  const screenFee = screenItems.reduce((sum, item) => sum + item.subtotal, 0);

  const partsItems = calculatePartsItems(input);
  const partsFee = partsItems.reduce((sum, item) => sum + item.subtotal, 0);

  const tableItems = calculateTableItems(input);
  const tableFee = tableItems.reduce((sum, item) => sum + item.subtotal, 0);

  const allItems = [...screenItems, ...tableItems, ...partsItems];
  const subtotal = screenFee + tableFee + partsFee;
  
  const singleArea = ((Number(input.length) || 0) * (Number(input.height) || 0)) / 1_000_000;

  return {
    singleArea,
    totalArea: singleArea * (Number(input.personCount) || 0),
    screenFee,
    tableFee,
    styleFee: 0,
    shapeFee: 0,
    partsFee,
    subtotal,
    discount: 0,
    tax: 0,
    total: subtotal,
    items: allItems,
  };
}
