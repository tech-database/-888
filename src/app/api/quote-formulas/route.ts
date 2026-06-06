import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from '@/storage/database/supabase-client';

interface QuoteFormula {
  id: number;
  name: string;
  formula_key: string;
  item_type: string;
  expression: string;
  unit_price: string;
  unit: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

function getApiKey() {
  const serviceKey = getSupabaseServiceRoleKey();
  return serviceKey || process.env.COZE_SUPABASE_ANON_KEY!;
}

function getBaseUrl() {
  const { url } = getSupabaseCredentials();
  return url;
}

async function restFetch(table: string, options: {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: string;
  body?: unknown;
} = {}) {
  const baseUrl = getBaseUrl();
  const apiKey = getApiKey();

  let url = `${baseUrl}/rest/v1/${table}`;
  if (options.query) {
    url += `?${options.query}`;
  }

  const headers: Record<string, string> = {
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (options.method === 'POST' || options.method === 'PATCH') {
    headers.Prefer = 'return=representation';
  }

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Request failed: ${text}`);
  }

  if (options.method === 'DELETE') {
    return null;
  }

  return response.json();
}

function validateFormulaBody(body: Record<string, unknown>) {
  const name = String(body.name || '').trim();
  const formulaKey = String(body.formula_key || '').trim();
  const itemType = String(body.item_type || '').trim();
  const expression = String(body.expression || '').trim();
  const unitPrice = Number(body.unit_price);
  const unit = String(body.unit || '元/平方米').trim();

  if (!name) return { error: '公式名称不能为空' };
  if (!formulaKey) return { error: '公式标识不能为空' };
  if (!itemType) return { error: '适用类型不能为空' };
  if (!expression) return { error: '公式内容不能为空' };
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return { error: '单价不能小于0' };
  if (!unit) return { error: '单位不能为空' };

  return {
    value: {
      name,
      formula_key: formulaKey,
      item_type: itemType,
      expression,
      unit_price: unitPrice,
      unit,
      description: body.description ? String(body.description) : null,
      is_active: body.is_active ?? true,
    },
  };
}

export async function GET() {
  try {
    const data = await restFetch('quote_formulas', { query: 'select=*&order=created_at.desc' });
    return NextResponse.json({ success: true, data: (Array.isArray(data) ? data : []) as QuoteFormula[] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '获取失败';
    console.error('获取报价公式失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = validateFormulaBody(body);
    if ('error' in validated) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const data = await restFetch('quote_formulas', {
      method: 'POST',
      body: validated.value,
    });

    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as QuoteFormula | null });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '创建失败';
    console.error('创建报价公式失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ success: false, error: '缺少ID' }, { status: 400 });
    }

    const validated = validateFormulaBody(body);
    if ('error' in validated) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const data = await restFetch('quote_formulas', {
      method: 'PATCH',
      query: `select=*&id=eq.${id}`,
      body: {
        ...validated.value,
        updated_at: new Date().toISOString(),
      },
    });

    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as QuoteFormula | null });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '更新失败';
    console.error('更新报价公式失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));

    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ success: false, error: '缺少ID' }, { status: 400 });
    }

    await restFetch('quote_formulas', {
      method: 'DELETE',
      query: `id=eq.${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '删除失败';
    console.error('删除报价公式失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
