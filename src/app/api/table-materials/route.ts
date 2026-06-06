import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from '@/storage/database/supabase-client';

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
    'apikey': apiKey,
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  if (options.method === 'POST' || options.method === 'PATCH') {
    headers['Prefer'] = 'return=representation';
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

// GET - 获取所有台面材质
export async function GET() {
  try {
    const data = await restFetch('table_materials', {
      query: 'select=*&order=created_at.desc'
    });
    
    if (!data || !Array.isArray(data)) {
      return NextResponse.json({ success: true, data: [] });
    }
    
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('获取台面材质失败:', error);
    return NextResponse.json(
      { success: false, error: '获取台面材质失败' },
      { status: 500 }
    );
  }
}

// POST - 创建新台面材质
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const data = await restFetch('table_materials', {
      method: 'POST',
      body: {
        name: body.name,
        price_per_sqm: body.price_per_sqm,
        description: body.description || null,
        is_active: body.is_active ?? true,
        created_at: new Date().toISOString(),
      },
      query: 'select=*'
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('创建台面材质失败:', error);
    return NextResponse.json(
      { success: false, error: '创建台面材质失败' },
      { status: 500 }
    );
  }
}

// PUT - 更新台面材质
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少台面材质ID' },
        { status: 400 }
      );
    }
    
    const data = await restFetch('table_materials', {
      method: 'PATCH',
      body: {
        ...updateData,
        updated_at: new Date().toISOString(),
      },
      query: `id=eq.${id}&select=*`
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('更新台面材质失败:', error);
    return NextResponse.json(
      { success: false, error: '更新台面材质失败' },
      { status: 500 }
    );
  }
}

// DELETE - 删除台面材质
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少台面材质ID' },
        { status: 400 }
      );
    }
    
    await restFetch('table_materials', {
      method: 'DELETE',
      query: `id=eq.${id}`
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('删除台面材质失败:', error);
    return NextResponse.json(
      { success: false, error: '删除台面材质失败' },
      { status: 500 }
    );
  }
}
