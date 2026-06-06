import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseCredentials, getSupabaseServiceRoleKey } from '@/storage/database/supabase-client';

interface ScreenCountRule {
  id: number;
  style_id: number;
  style_name: string;
  formula1: string;
  formula2: string;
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

// GET - 获取屏风数量规则
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const styleId = searchParams.get('style_id');

    let query = 'select=*';
    if (styleId) {
      query += `&style_id=eq.${parseInt(styleId)}`;
    }

    const data = await restFetch('screen_count_rules', { query });
    if (!data || !Array.isArray(data)) {
      return NextResponse.json({ success: true, data: [] as ScreenCountRule[] });
    }
    data.sort((a: ScreenCountRule, b: ScreenCountRule) => a.id - b.id);
    return NextResponse.json({ success: true, data: data as ScreenCountRule[] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '获取失败';
    console.error('获取屏风数量规则失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST - 创建屏风数量规则
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { style_id, style_name, formula1, formula2, description, is_active } = body;

    if (!style_id || !style_name || !formula1 || !formula2) {
      return NextResponse.json({ success: false, error: '屏风形状ID、名称和公式必填' }, { status: 400 });
    }

    const data = await restFetch('screen_count_rules', {
      method: 'POST',
      body: {
        style_id,
        style_name,
        formula1,
        formula2,
        description,
        is_active: is_active ?? true,
      },
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as ScreenCountRule });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '创建失败';
    console.error('创建屏风数量规则失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT - 更新屏风数量规则
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, style_id, style_name, formula1, formula2, description, is_active } = body;

    if (!id || !style_id || !style_name || !formula1 || !formula2) {
      return NextResponse.json({ success: false, error: 'ID、屏风形状ID、名称和公式必填' }, { status: 400 });
    }

    const data = await restFetch('screen_count_rules', {
      method: 'PATCH',
      query: `select=*&id=eq.${id}`,
      body: {
        style_id,
        style_name,
        formula1,
        formula2,
        description,
        is_active,
        updated_at: new Date().toISOString(),
      },
    });
    
    const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
    return NextResponse.json({ success: true, data: result as ScreenCountRule });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '更新失败';
    console.error('更新屏风数量规则失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE - 删除屏风数量规则
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'ID必填' }, { status: 400 });
    }

    await restFetch('screen_count_rules', {
      method: 'DELETE',
      query: `id=eq.${parseInt(id)}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '删除失败';
    console.error('删除屏风数量规则失败:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
