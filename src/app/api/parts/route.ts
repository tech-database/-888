import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface Part {
  id: number;
  name: string;
  category: string; // 'wood' (木制部件) 或 'steel' (钢制部件)
  length: number; // 部件长度(mm)
  width: number; // 部件宽度(mm)
  height: number; // 部件高度(mm)
  pricing_type: string;
  unit_price_particle: string; // 刨花板价格
  unit_price_plywood: string; // 多层板价格
  unit: string;
  image_path: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

// GET - 获取所有部件
export async function GET() {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('parts')
      .select('id, name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path, is_active, created_at, updated_at')
      .order('created_at', { ascending: false });
    
    if (error) throw new Error(`查询部件失败: ${error.message}`);
    
    // 确保返回数组
    const result = data || [];
    return NextResponse.json({ success: true, data: result as Part[] });
  } catch (error) {
    console.error('获取部件失败:', error);
    return NextResponse.json({ success: false, error: '获取部件失败' }, { status: 500 });
  }
}

// POST - 创建新部件
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path } = body;

    if (!name || !category || !pricing_type || !unit_price_particle || !unit_price_plywood || !unit) {
      return NextResponse.json({ success: false, error: '部件名称、分类、计价方式、两个价格和单位不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('parts')
      .insert({ 
        name, 
        category,
        length: length || 0, 
        width: width || 0, 
        height: height || 0, 
        pricing_type, 
        unit_price_particle, 
        unit_price_plywood, 
        unit, 
        image_path 
      })
      .select('id, name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path, is_active, created_at, updated_at')
      .single();
    
    if (error) throw new Error(`创建部件失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data: data as Part });
  } catch (error) {
    console.error('创建部件失败:', error);
    return NextResponse.json({ success: false, error: '创建部件失败' }, { status: 500 });
  }
}

// PUT - 更新部件
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path, is_active } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: '缺少部件ID' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('parts')
      .update({ name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path, is_active })
      .eq('id', id)
      .select('id, name, category, length, width, height, pricing_type, unit_price_particle, unit_price_plywood, unit, image_path, is_active, created_at, updated_at')
      .single();
    
    if (error) throw new Error(`更新部件失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data: data as Part });
  } catch (error) {
    console.error('更新部件失败:', error);
    return NextResponse.json({ success: false, error: '更新部件失败' }, { status: 500 });
  }
}

// DELETE - 删除部件
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少部件ID' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { error } = await client
      .from('parts')
      .delete()
      .eq('id', parseInt(id));
    
    if (error) throw new Error(`删除部件失败: ${error.message}`);
    
    return NextResponse.json({ success: true, message: '删除成功' });
  } catch (error) {
    console.error('删除部件失败:', error);
    return NextResponse.json({ success: false, error: '删除部件失败' }, { status: 500 });
  }
}
