'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

interface ActiveItem {
  is_active?: boolean;
}

export default function AdminHomePage() {
  const [stats, setStats] = useState({
    styleCategories: 0,
    screenShapes: 0,
    tableShapes: 0,
    parts: 0,
    screenCountRules: 0,
  });

  useEffect(() => {
    // 获取统计数据
    Promise.all([
      fetch('/api/style-categories').then(r => r.json()),
      fetch('/api/styles').then(r => r.json()),
      fetch('/api/table-shapes').then(r => r.json()),
      fetch('/api/parts').then(r => r.json()),
      fetch('/api/screen-count-rules').then(r => r.json()),
    ]).then(([catRes, stylesRes, tableRes, partsRes, rulesRes]) => {
      // 只统计活跃（is_active为true）的数据
      const countActive = (data?: ActiveItem[]) => (data || []).filter((item) => item.is_active === true).length;
      
      setStats({
        styleCategories: countActive(catRes.data),
        screenShapes: countActive(stylesRes.data),
        tableShapes: countActive(tableRes.data),
        parts: countActive(partsRes.data),
        screenCountRules: countActive(rulesRes.data),
      });
    });
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">后台管理首页</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Link href="/admin/style-categories">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="text-lg">款式分类管理</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.styleCategories}</p>
              <p className="text-sm text-gray-500">个款式分类</p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/styles">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="text-lg">屏风形状管理</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.screenShapes}</p>
              <p className="text-sm text-gray-500">个屏风形状</p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/table-shapes">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="text-lg">台面形状管理</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.tableShapes}</p>
              <p className="text-sm text-gray-500">个台面形状</p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/parts">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="text-lg">部件管理</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.parts}</p>
              <p className="text-sm text-gray-500">个部件</p>
            </CardContent>
          </Card>
        </Link>
        
        <Link href="/admin/screen-count-rules">
          <Card className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="text-lg">数量规则管理</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{stats.screenCountRules}</p>
              <p className="text-sm text-gray-500">条计算规则</p>
            </CardContent>
          </Card>
        </Link>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>快速操作</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4 flex-wrap">
          <Link href="/admin/style-categories" className="text-blue-600 hover:underline">
            添加款式分类
          </Link>
          <Link href="/admin/styles" className="text-blue-600 hover:underline">
            添加屏风形状
          </Link>
          <Link href="/admin/table-shapes" className="text-blue-600 hover:underline">
            添加台面形状
          </Link>
          <Link href="/admin/parts" className="text-blue-600 hover:underline">
            添加部件
          </Link>
          <Link href="/admin/screen-count-rules" className="text-blue-600 hover:underline">
            配置数量规则
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
