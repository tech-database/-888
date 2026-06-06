import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

// 确保上传目录存在
function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

// POST - 上传图片
export async function POST(request: NextRequest) {
  try {
    ensureUploadDir();
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as string; // styles, shapes, parts
    
    if (!file) {
      return NextResponse.json({ success: false, error: '未找到文件' }, { status: 400 });
    }
    
    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ success: false, error: '只支持图片文件 (JPEG, PNG, GIF, WebP)' }, { status: 400 });
    }
    
    // 生成文件名
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = file.name.split('.').pop() || 'jpg';
    const fileName = `${type || 'misc'}_${timestamp}_${randomStr}.${ext}`;
    
    // 保存文件
    const filePath = path.join(UPLOAD_DIR, fileName);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    fs.writeFileSync(filePath, buffer);
    
    // 返回相对路径（用于数据库存储和前端显示）
    const relativePath = `/uploads/${fileName}`;
    
    return NextResponse.json({
      success: true,
      data: {
        path: relativePath,
        fileName,
        originalName: file.name,
        size: file.size,
        type: file.type
      }
    });
  } catch (error) {
    console.error('上传图片失败:', error);
    return NextResponse.json({ success: false, error: '上传图片失败' }, { status: 500 });
  }
}

// DELETE - 删除图片
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const path_param = searchParams.get('path');
    
    if (!path_param) {
      return NextResponse.json({ success: false, error: '缺少文件路径' }, { status: 400 });
    }
    
    // 安全检查：只允许删除 uploads 目录下的文件
    const fileName = path_param.replace('/uploads/', '');
    const filePath = path.join(UPLOAD_DIR, fileName);
    
    if (!filePath.startsWith(UPLOAD_DIR)) {
      return NextResponse.json({ success: false, error: '非法路径' }, { status: 400 });
    }
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return NextResponse.json({ success: true, message: '删除成功' });
    } else {
      return NextResponse.json({ success: false, error: '文件不存在' }, { status: 404 });
    }
  } catch (error) {
    console.error('删除图片失败:', error);
    return NextResponse.json({ success: false, error: '删除图片失败' }, { status: 500 });
  }
}