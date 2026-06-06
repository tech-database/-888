'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus, Package } from 'lucide-react';

interface StyleCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

interface ThicknessCombo {
  id: number;
  style_category_id: number;
  name: string;
  thickness_values: string;
  is_active: boolean;
  created_at: string;
}

export default function StyleCategoriesManagementPage() {
  const [categories, setCategories] = useState<StyleCategory[]>([]);
  const [combos, setCombos] = useState<ThicknessCombo[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // 对话框状态
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [comboDialogOpen, setComboDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<StyleCategory | null>(null);
  const [editingCombo, setEditingCombo] = useState<ThicknessCombo | null>(null);
  
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: '',
    is_active: true,
  });
  
  const [comboForm, setComboForm] = useState({
    style_category_id: 0,
    name: '',
    thickness_values: '',
    is_active: true,
  });
  
  // 删除确认
  const [deleteCategoryDialogOpen, setDeleteCategoryDialogOpen] = useState(false);
  const [deleteComboDialogOpen, setDeleteComboDialogOpen] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
  const [deletingComboId, setDeletingComboId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catRes, comboRes] = await Promise.all([
        fetch('/api/style-categories'),
        fetch('/api/thickness-combos'),
      ]);
      
      const catData = await catRes.json();
      const comboData = await comboRes.json();
      
      if (catData.success) setCategories(catData.data);
      if (comboData.success) setCombos(comboData.data);
    } catch (error) {
      console.error('获取数据失败:', error);
      toast.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 款式分类操作
  const handleOpenCategoryDialog = (category?: StyleCategory) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({
        name: category.name,
        description: category.description || '',
        is_active: category.is_active,
      });
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '', is_active: true });
    }
    setCategoryDialogOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.name) {
      toast.error('请输入名称');
      return;
    }

    try {
      const url = '/api/style-categories';
      const method = editingCategory ? 'PUT' : 'POST';
      const body = editingCategory 
        ? { ...categoryForm, id: editingCategory.id }
        : categoryForm;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingCategory ? '更新成功' : '创建成功');
        setCategoryDialogOpen(false);
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('保存失败:', error);
      toast.error('保存失败');
    }
  };

  const handleToggleCategoryActive = async (category: StyleCategory) => {
    try {
      const res = await fetch('/api/style-categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: category.id,
          name: category.name,
          description: category.description,
          is_active: !category.is_active,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(category.is_active ? '已停用' : '已启用');
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('操作失败:', error);
      toast.error('操作失败');
    }
  };

  const handleDeleteCategory = async () => {
    if (!deletingCategoryId) return;
    
    try {
      const res = await fetch(`/api/style-categories?id=${deletingCategoryId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        toast.success('删除成功');
        setDeleteCategoryDialogOpen(false);
        fetchData();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      console.error('删除失败:', error);
      toast.error('删除失败');
    }
  };

  // 厚度组合操作
  const handleOpenComboDialog = (categoryId: number, combo?: ThicknessCombo) => {
    if (combo) {
      setEditingCombo(combo);
      setComboForm({
        style_category_id: combo.style_category_id,
        name: combo.name,
        thickness_values: combo.thickness_values,
        is_active: combo.is_active,
      });
    } else {
      setEditingCombo(null);
      setComboForm({
        style_category_id: categoryId,
        name: '',
        thickness_values: '',
        is_active: true,
      });
    }
    setComboDialogOpen(true);
  };

  const handleSaveCombo = async () => {
    if (!comboForm.name || !comboForm.thickness_values) {
      toast.error('请输入名称和厚度值');
      return;
    }

    try {
      const url = '/api/thickness-combos';
      const method = editingCombo ? 'PUT' : 'POST';
      const body = editingCombo 
        ? { ...comboForm, id: editingCombo.id }
        : comboForm;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingCombo ? '更新成功' : '创建成功');
        setComboDialogOpen(false);
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('保存失败:', error);
      toast.error('保存失败');
    }
  };

  const handleToggleComboActive = async (combo: ThicknessCombo) => {
    try {
      const res = await fetch('/api/thickness-combos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: combo.id,
          style_category_id: combo.style_category_id,
          name: combo.name,
          thickness_values: combo.thickness_values,
          is_active: !combo.is_active,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(combo.is_active ? '已停用' : '已启用');
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('操作失败:', error);
      toast.error('操作失败');
    }
  };

  const handleDeleteCombo = async () => {
    if (!deletingComboId) return;
    
    try {
      const res = await fetch(`/api/thickness-combos?id=${deletingComboId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        toast.success('删除成功');
        setDeleteComboDialogOpen(false);
        fetchData();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      console.error('删除失败:', error);
      toast.error('删除失败');
    }
  };

  // 获取某个款式分类的厚度组合
  const getCombosForCategory = (categoryId: number) => {
    return combos.filter(c => c.style_category_id === categoryId);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl">款式分类与厚度组合管理</CardTitle>
          <Button onClick={() => handleOpenCategoryDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            新增款式分类
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-slate-500">加载中...</div>
          ) : categories.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              暂无款式分类，请先添加款式分类（如A款、B款等）
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((category) => (
                <div key={category.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Package className="h-5 w-5 text-blue-500" />
                      <span className="font-medium text-lg">{category.name}</span>
                      {category.description && (
                        <span className="text-sm text-slate-500">({category.description})</span>
                      )}
                      <Badge variant={category.is_active ? 'default' : 'secondary'}>
                        {category.is_active ? '启用' : '停用'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleCategoryActive(category)}
                      >
                        {category.is_active ? '停用' : '启用'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenCategoryDialog(category)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500"
                        onClick={() => {
                          setDeletingCategoryId(category.id);
                          setDeleteCategoryDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {/* 厚度组合列表 */}
                  <div className="bg-slate-50 rounded-md p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-600">厚度组合</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenComboDialog(category.id)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        添加厚度组合
                      </Button>
                    </div>
                    
                    {getCombosForCategory(category.id).length === 0 ? (
                      <div className="text-sm text-slate-400 py-2">
                        暂无厚度组合，请添加（如20+20、20+30等）
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {getCombosForCategory(category.id).map((combo) => (
                          <div
                            key={combo.id}
                            className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm ${
                              combo.is_active 
                                ? 'bg-blue-100 text-blue-700' 
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            <span>{combo.name}</span>
                            <button
                              className="ml-1 hover:text-blue-500"
                              onClick={() => handleOpenComboDialog(category.id, combo)}
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              className="hover:text-red-500"
                              onClick={() => {
                                setDeletingComboId(combo.id);
                                setDeleteComboDialogOpen(true);
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                            <button
                              className="hover:text-green-500"
                              onClick={() => handleToggleComboActive(combo)}
                            >
                              {combo.is_active ? '停' : '启'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 款式分类编辑对话框 */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCategory ? '编辑款式分类' : '新增款式分类'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">款式名称 *</Label>
              <Input
                id="name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                placeholder="如：A款、B款、C款等"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">说明</Label>
              <Textarea
                id="description"
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                placeholder="款式特点说明"
                rows={2}
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                checked={categoryForm.is_active}
                onCheckedChange={(checked) => setCategoryForm({ ...categoryForm, is_active: checked })}
              />
              <Label>启用</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveCategory}>
              {editingCategory ? '保存' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 厚度组合编辑对话框 */}
      <Dialog open={comboDialogOpen} onOpenChange={setComboDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCombo ? '编辑厚度组合' : '新增厚度组合'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="combo-name">厚度组合名称 *</Label>
              <Input
                id="combo-name"
                value={comboForm.name}
                onChange={(e) => setComboForm({ ...comboForm, name: e.target.value })}
                placeholder="如：20+20、20+30+40等"
              />
              <p className="text-xs text-slate-500">
                格式：用+号连接厚度值，如20+20表示两块20mm厚度
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="thickness-values">厚度值数组 *</Label>
              <Input
                id="thickness-values"
                value={comboForm.thickness_values}
                onChange={(e) => setComboForm({ ...comboForm, thickness_values: e.target.value })}
                placeholder="如：[20,20] 或 [20,30,40]"
              />
              <p className="text-xs text-slate-500">
                JSON数组格式，用于计算时的具体厚度值
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Switch
                checked={comboForm.is_active}
                onCheckedChange={(checked) => setComboForm({ ...comboForm, is_active: checked })}
              />
              <Label>启用</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setComboDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveCombo}>
              {editingCombo ? '保存' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除款式分类确认 */}
      <AlertDialog open={deleteCategoryDialogOpen} onOpenChange={setDeleteCategoryDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              删除款式分类会同时删除该分类下的所有厚度组合，此操作不可恢复，确定要删除吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCategory} className="bg-red-500 hover:bg-red-600">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删除厚度组合确认 */}
      <AlertDialog open={deleteComboDialogOpen} onOpenChange={setDeleteComboDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作不可恢复，确定要删除这个厚度组合吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCombo} className="bg-red-500 hover:bg-red-600">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
