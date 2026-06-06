'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  LayoutDashboard,
  Square,
  Layers,
  Package,
  ListChecks,
  BadgeDollarSign,
  Calculator,
  Menu,
  X,
  Settings
} from 'lucide-react';

const menuItems = [
  { name: '首页', href: '/', icon: LayoutDashboard },
  { name: '款式分类管理', href: '/admin/style-categories', icon: Settings },
  { name: '屏风形状管理', href: '/admin/styles', icon: Square },
  { name: '台面形状管理', href: '/admin/table-shapes', icon: Layers },
  { name: '台面材质管理', href: '/admin/table-materials', icon: Package },
  { name: '部件管理', href: '/admin/parts', icon: Package },
  { name: '\u4ef7\u683c\u7ba1\u7406', href: '/admin/screen-prices', icon: BadgeDollarSign },
  { name: '\u62a5\u4ef7\u516c\u5f0f\u7ba1\u7406', href: '/admin/quote-formulas', icon: Calculator },
  { name: '数量规则管理', href: '/admin/screen-count-rules', icon: ListChecks },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  // 前台报价页面不需要侧边栏
  if (pathname === '/' || pathname === '/quote') {
    return children;
  }

  return (
    <div className="flex h-screen bg-slate-50">
      {/* 移动端侧边栏遮罩 */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* 侧边栏 */}
      <aside
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 w-[200px] bg-white border-r border-slate-200 transform transition-transform duration-200 ease-out lg:transform-none',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <h1 className="text-lg font-semibold text-slate-900">屏风报价系统</h1>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <ScrollArea className="flex-1 h-[calc(100vh-60px)]">
          <nav className="p-2 space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 overflow-auto">
        {/* 移动端顶部栏 */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-semibold text-slate-900">屏风报价系统</span>
            <div className="w-10" />
          </div>
        </header>

        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
