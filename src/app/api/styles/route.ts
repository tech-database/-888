import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface Style {
  id: number;
  name: string;
  description: string | null;
  image_path: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

// GET - 获取所有款式
export async function GET() {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('styles')
      .select('id, name, description, image_path, is_active, created_at, updated_at')
      .order('created_at', { ascending: false });
    
    if (error) throw new Error(`查询款式失败: ${error.message}`);
    
    // 确保返回数组
    const result = data || [];
    return NextResponse.json({ success: true, data: result as Style[] });
  } catch (error) {
    console.error('获取款式失败:', error);
    return NextResponse.json({ success: false, error: '获取款式失败' }, { status: 500 });
  }
}

// POST - 创建新款式
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, image_path } = body;

    if (!name) {
      return NextResponse.json({ success: false, error: '款式名称不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('styles')
      .insert({ name, description, image_path })
      .select('id, name, description, image_path, is_active, created_at, updated_at')
      .single();
    
    if (error) throw new Error(`创建款式失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data: data as Style });
  } catch (error) {
    console.error('创建款式失败:', error);
    return NextResponse.json({ success: false, error: '创建款式失败' }, { status: 500 });
  }
}

// PUT - 更新款式
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, image_path, is_active } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: '缺少款式ID' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('styles')
      .update({ name, description, image_path, is_active })
      .eq('id', id)
      .select('id, name, description, image_path, is_active, created_at, updated_at')
      .single();
    
    if (error) throw new Error(`更新款式失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data: data as Style });
  } catch (error) {
    console.error('更新款式失败:', error);
    return NextResponse.json({ success: false, error: '更新款式失败' }, { status: 500 });
  }
}

// DELETE - 删除款式
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: '缺少款式ID' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { error } = await client
      .from('styles')
      .delete()
      .eq('id', parseInt(id));
    
    if (error) throw new Error(`删除款式失败: ${error.message}`);
    
    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('删除款式失败:', error);
    return NextResponse.json({ success: false, error: '删除款式失败' }, { status: 500 });
  }
}