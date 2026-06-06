import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from '@/storage/database/supabase-client';

interface ScreenPrice {
  id: number;
  style_category_id: number | null;
  material_type: 'wood' | 'steel';
  thickness: number;
  price_per_sqm: string;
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

export async function GET() {
  try {
    const data = await restFetch('screen_prices', { query: 'select=*&order=thickness.asc' });
    const prices = (Array.isArray(data) ? data : []).map((price) => ({
      ...price,
      material_type: price.material_type || 'wood',
    })) as ScreenPrice[];
    return NextResponse.json({ success: true, data: prices });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '获取失败';
    console.error('获取屏风价格失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const thickness = Number(body.thickness);
    const pricePerSqm = Number(body.price_per_sqm);
    const styleCategoryId = body.style_category_id ? Number(body.style_category_id) : null;
    const materialType = body.material_type === 'steel' ? 'steel' : 'wood';

    if (!Number.isFinite(thickness) || thickness <= 0) {
      return NextResponse.json({ success: false, error: '厚度必须大于0' }, { status: 400 });
    }
    if (!Number.isFinite(pricePerSqm) || pricePerSqm < 0) {
      return NextResponse.json({ success: false, error: '每平方米价格不能小于0' }, { status: 400 });
    }

    const data = await restFetch('screen_prices', {
      method: 'POST',
      body: {
        style_category_id: styleCategoryId,
        material_type: materialType,
        thickness,
        price_per_sqm: pricePerSqm,
        description: body.description || null,
        is_active: body.is_active ?? true,
      },
    });

    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as ScreenPrice | null });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '创建失败';
    console.error('创建屏风价格失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const id = Number(body.id);
    const thickness = Number(body.thickness);
    const pricePerSqm = Number(body.price_per_sqm);
    const styleCategoryId = body.style_category_id !== undefined ? (body.style_category_id ? Number(body.style_category_id) : null) : undefined;
    const materialType = body.material_type === 'steel' ? 'steel' : 'wood';

    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ success: false, error: '缺少ID' }, { status: 400 });
    }
    if (!Number.isFinite(thickness) || thickness <= 0) {
      return NextResponse.json({ success: false, error: '厚度必须大于0' }, { status: 400 });
    }
    if (!Number.isFinite(pricePerSqm) || pricePerSqm < 0) {
      return NextResponse.json({ success: false, error: '每平方米价格不能小于0' }, { status: 400 });
    }

    const updateBody: {
      thickness: number;
      material_type: 'wood' | 'steel';
      price_per_sqm: number;
      description: string | null;
      is_active: boolean;
      updated_at: string;
      style_category_id?: number | null;
    } = {
      thickness,
      material_type: materialType,
      price_per_sqm: pricePerSqm,
      description: body.description || null,
      is_active: body.is_active,
      updated_at: new Date().toISOString(),
    };
    
    if (styleCategoryId !== undefined) {
      updateBody.style_category_id = styleCategoryId;
    }

    const data = await restFetch('screen_prices', {
      method: 'PATCH',
      query: `select=*&id=eq.${id}`,
      body: updateBody,
    });

    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as ScreenPrice | null });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '更新失败';
    console.error('更新屏风价格失败:', error);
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

    await restFetch('screen_prices', {
      method: 'DELETE',
      query: `id=eq.${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '删除失败';
    console.error('删除屏风价格失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
