import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from '@/storage/database/supabase-client';

interface StyleCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

// 直接使用REST API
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

// GET - 获取所有款式分类
export async function GET() {
  try {
    const data = await restFetch('style_categories', { query: 'select=*' });
    if (!data || !Array.isArray(data)) {
      return NextResponse.json({ success: true, data: [] as StyleCategory[] });
    }
    data.sort((a: StyleCategory, b: StyleCategory) => a.id - b.id);
    return NextResponse.json({ success: true, data: data as StyleCategory[] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '获取失败';
    console.error('获取款式分类失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST - 创建款式分类
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, is_active } = body;

    if (!name) {
      return NextResponse.json({ success: false, error: '名称必填' }, { status: 400 });
    }

    const data = await restFetch('style_categories', {
      method: 'POST',
      body: {
        name,
        description: description || null,
        is_active: is_active ?? true,
      },
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as StyleCategory });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '创建失败';
    console.error('创建款式分类失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT - 更新款式分类
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, is_active } = body;

    if (!id || !name) {
      return NextResponse.json({ success: false, error: 'ID和名称必填' }, { status: 400 });
    }

    const data = await restFetch('style_categories', {
      method: 'PATCH',
      query: `select=*&id=eq.${id}`,
      body: {
        name,
        description: description || null,
        is_active,
        updated_at: new Date().toISOString(),
      },
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as StyleCategory });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '更新失败';
    console.error('更新款式分类失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE - 删除款式分类
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID必填' }, { status: 400 });
    }

    // 先删除关联的厚度组合
    await restFetch('thickness_combos', {
      method: 'DELETE',
      query: `style_category_id=eq.${parseInt(id)}`,
    });
    
    // 再删除款式分类
    await restFetch('style_categories', {
      method: 'DELETE',
      query: `id=eq.${parseInt(id)}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '删除失败';
    console.error('删除款式分类失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
