import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET - 获取所有配置或单个配置
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const configKey = searchParams.get('config_key');
    const client = getSupabaseClient();
    
    let query = client.from('system_configs').select('*');
    
    if (configKey) {
      query = query.eq('config_key', configKey);
    }
    
    const { data, error } = await query;
    
    if (error) throw new Error(`获取配置失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data: data || [] });
  } catch (error) {
    console.error('获取配置失败:', error);
    return NextResponse.json({ success: false, error: '获取配置失败' }, { status: 500 });
  }
}

// POST - 创建新配置
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { config_key, config_value, description } = body;

    if (!config_key || config_value === undefined) {
      return NextResponse.json({ success: false, error: '配置键和值不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('system_configs')
      .insert({ config_key, config_value, description })
      .select('*')
      .single();
    
    if (error) throw new Error(`创建配置失败: ${error.message}`);
    
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('创建配置失败:', error);
    return NextResponse.json({ success: false, error: '创建配置失败' }, { status: 500 });
  }
}

// PUT - 更新配置
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { config_key, config_value, description } = body;

    if (!config_key || config_value === undefined) {
      return NextResponse.json({ success: false, error: '配置键和值不能为空' }, { status: 400 });
    }

    const client = getSupabaseClient();
    
    // 先检查是否存在
    const { data: existingData, error: checkError } = await client
      .from('system_configs')
      .select('id')
      .eq('config_key', config_key)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      throw new Error(`检查配置失败: ${checkError.message}`);
    }
    
    let result;
    
    if (existingData) {
      // 更新现有记录
      const { data, error } = await client
        .from('system_configs')
        .update({ config_value, description, updated_at: new Date().toISOString() })
        .eq('config_key', config_key)
        .select('*')
        .single();
      
      if (error) throw new Error(`更新配置失败: ${error.message}`);
      result = data;
    } else {
      // 创建新记录
      const { data, error } = await client
        .from('system_configs')
        .insert({ config_key, config_value, description })
        .select('*')
        .single();
      
      if (error) throw new Error(`创建配置失败: ${error.message}`);
      result = data;
    }
    
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('更新配置失败:', error);
    return NextResponse.json({ success: false, error: '更新配置失败' }, { status: 500 });
  }
}
