'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pencil, Plus, Trash2 } from 'lucide-react';

interface ScreenPrice {
  id: number;
  style_category_id: number | null;
  material_type?: 'wood' | 'steel' | string | null;
  thickness: number;
  price_per_sqm: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

interface ThicknessCombo {
  id: number;
  thickness_values: string;
  is_active: boolean;
}

interface StyleCategory {
  id: number;
  name: string;
  is_active: boolean;
}

type ScreenMaterial = 'wood' | 'steel';

const SCREEN_MATERIAL_OPTIONS: { value: ScreenMaterial; label: string }[] = [
  { value: 'wood', label: '木制' },
  { value: 'steel', label: '钢制' },
];

const getMaterialLabel = (materialType?: string | null) =>
  materialType === 'steel' ? '钢制' : '木制';

export default function ScreenPricesAdminPage() {
  const [prices, setPrices] = useState<ScreenPrice[]>([]);
  const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
  const [availableThicknesses, setAvailableThicknesses] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<ScreenPrice | null>(null);
  const [formData, setFormData] = useState({
    style_category_id: '',
    material_type: 'wood' as ScreenMaterial,
    thickness: '',
    price_per_sqm: '',
    description: '',
    is_active: true,
  });

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/screen-prices');
      const result = await response.json();
      if (result.success) {
        setPrices(result.data || []);
      } else {
        alert(result.error || '获取失败');
      }
    } catch (error) {
      console.error('获取屏风价格失败:', error);
      alert('获取失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchStyleCategories = async () => {
    try {
      const response = await fetch('/api/style-categories');
      const result = await response.json();
      if (result.success) {
        setStyleCategories(result.data || []);
      }
    } catch (error) {
      console.error('获取款式分类失败:', error);
    }
  };

  const parseThicknessValues = (value: string): number[] => {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map(Number).filter((item) => Number.isFinite(item) && item > 0);
      }
      if (typeof parsed === 'number' && parsed > 0) {
        return [parsed];
      }
    } catch {
      // Fall through to plus-separated parsing.
    }

    return value
      .split('+')
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isFinite(item) && item > 0);
  };

  const fetchAvailableThicknesses = useCallback(async () => {
    try {
      const response = await fetch('/api/thickness-combos');
      const result = await response.json();
      if (result.success) {
        const combos = (result.data || []) as ThicknessCombo[];
        const values = combos
          .filter((combo) => combo.is_active)
          .flatMap((combo) => parseThicknessValues(combo.thickness_values));
        setAvailableThicknesses(Array.from(new Set(values)).sort((a, b) => a - b));
      }
    } catch (error) {
      console.error('获取厚度失败:', error);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    fetchStyleCategories();
    fetchAvailableThicknesses();
  }, [fetchAvailableThicknesses]);

  const openAddDialog = () => {
    setEditingPrice(null);
    setFormData({
      style_category_id: '',
      material_type: 'wood',
      thickness: '',
      price_per_sqm: '',
      description: '',
      is_active: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (price: ScreenPrice) => {
    setEditingPrice(price);
    setFormData({
      style_category_id: price.style_category_id ? String(price.style_category_id) : '',
      material_type: price.material_type === 'steel' ? 'steel' : 'wood',
      thickness: String(price.thickness),
      price_per_sqm: String(price.price_per_sqm),
      description: price.description || '',
      is_active: price.is_active,
    });
    setDialogOpen(true);
  };

  const savePrice = async () => {
    const thickness = Number(formData.thickness);
    const pricePerSqm = Number(formData.price_per_sqm);
    const styleCategoryId = formData.style_category_id ? Number(formData.style_category_id) : null;

    if (!Number.isFinite(thickness) || thickness <= 0) {
      alert('请输入有效厚度');
      return;
    }
    if (!Number.isFinite(pricePerSqm) || pricePerSqm < 0) {
      alert('请输入有效每平方米价格');
      return;
    }

    try {
      const response = await fetch('/api/screen-prices', {
        method: editingPrice ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingPrice?.id,
          style_category_id: styleCategoryId,
          material_type: formData.material_type,
          thickness,
          price_per_sqm: pricePerSqm,
          description: formData.description,
          is_active: formData.is_active,
        }),
      });
      const result = await response.json();
      if (result.success) {
        setDialogOpen(false);
        fetchPrices();
      } else {
        alert(result.error || '保存失败');
      }
    } catch (error) {
      console.error('保存屏风价格失败:', error);
      alert('保存失败');
    }
  };

  const deletePrice = async (id: number) => {
    if (!confirm('确定要删除这条屏风价格吗？')) return;

    try {
      const response = await fetch(`/api/screen-prices?id=${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        fetchPrices();
      } else {
        alert(result.error || '删除失败');
      }
    } catch (error) {
      console.error('删除屏风价格失败:', error);
      alert('删除失败');
    }
  };

  const toggleActive = async (price: ScreenPrice) => {
    try {
      const response = await fetch('/api/screen-prices', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: price.id,
          style_category_id: price.style_category_id,
          material_type: price.material_type === 'steel' ? 'steel' : 'wood',
          thickness: price.thickness,
          price_per_sqm: Number(price.price_per_sqm),
          description: price.description,
          is_active: !price.is_active,
        }),
      });
      const result = await response.json();
      if (result.success) {
        fetchPrices();
      } else {
        alert(result.error || '操作失败');
      }
    } catch (error) {
      console.error('切换屏风价格状态失败:', error);
      alert('操作失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">屏风价格管理</h1>
        <Button onClick={openAddDialog}>
          <Plus className="h-4 w-4 mr-2" />
          添加屏风价格
        </Button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-4">加载中...</div>
        ) : prices.length === 0 ? (
          <div className="text-center py-4 text-slate-500">暂无屏风价格，请添加</div>
        ) : (
          <>
            {(() => {
              const pricesByCategory: Record<number | 'default', ScreenPrice[]> = { default: [] };
              prices.forEach((price) => {
                const key = price.style_category_id || 'default';
                if (!pricesByCategory[key]) pricesByCategory[key] = [];
                pricesByCategory[key].push(price);
              });
              Object.values(pricesByCategory).forEach((categoryPrices) => {
                categoryPrices.sort((a, b) => {
                  const materialOrder = (a.material_type === 'steel' ? 1 : 0) - (b.material_type === 'steel' ? 1 : 0);
                  if (materialOrder !== 0) return materialOrder;
                  return Number(a.thickness) - Number(b.thickness);
                });
              });

              return Object.entries(pricesByCategory).map(([categoryIdStr, categoryPrices]) => {
                const categoryId = categoryIdStr === 'default' ? null : Number(categoryIdStr);
                const category = categoryId ? styleCategories.find((c) => c.id === categoryId) : null;
                const title = category ? category.name : '通用（所有款式）';

                return (
                  <Card key={categoryIdStr}>
                    <CardHeader>
                      <CardTitle>{title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>材质</TableHead>
                            <TableHead>屏风厚度</TableHead>
                            <TableHead>每平方米价格</TableHead>
                            <TableHead>说明</TableHead>
                            <TableHead>状态</TableHead>
                            <TableHead className="text-right">操作</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {categoryPrices.map((price) => (
                            <TableRow key={price.id}>
                              <TableCell>{getMaterialLabel(price.material_type)}</TableCell>
                              <TableCell className="font-medium">{price.thickness}mm</TableCell>
                              <TableCell>¥{Number(price.price_per_sqm).toFixed(2)} / ㎡</TableCell>
                              <TableCell>{price.description || '-'}</TableCell>
                              <TableCell>
                                <Switch checked={price.is_active} onCheckedChange={() => toggleActive(price)} />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="sm" onClick={() => openEditDialog(price)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => deletePrice(price.id)}>
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                );
              });
            })()}
          </>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{editingPrice ? '编辑屏风价格' : '添加屏风价格'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="style_category_id">适用款式（可选）</Label>
              <select
                id="style_category_id"
                value={formData.style_category_id}
                onChange={(e) => setFormData({ ...formData, style_category_id: e.target.value })}
                className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">通用（所有款式）</option>
                {styleCategories.filter((c) => c.is_active).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="material_type">屏风材质</Label>
              <select
                id="material_type"
                value={formData.material_type}
                onChange={(e) => setFormData({ ...formData, material_type: e.target.value as ScreenMaterial })}
                className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:border-blue-500 focus:outline-none"
              >
                {SCREEN_MATERIAL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="thickness">屏风厚度(mm)</Label>
              <select
                id="thickness"
                value={formData.thickness}
                onChange={(e) => setFormData({ ...formData, thickness: e.target.value })}
                className="w-full h-10 px-3 border border-slate-200 rounded-md text-sm bg-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">请选择厚度</option>
                {availableThicknesses.map((thickness) => (
                  <option key={thickness} value={thickness}>
                    {thickness}mm
                  </option>
                ))}
              </select>
              {availableThicknesses.length === 0 && (
                <p className="text-xs text-slate-500 mt-1">请先在款式分类里添加厚度组合</p>
              )}
            </div>
            <div>
              <Label htmlFor="price_per_sqm">每平方米价格</Label>
              <Input
                id="price_per_sqm"
                type="number"
                min="0"
                step="0.01"
                value={formData.price_per_sqm}
                onChange={(e) => setFormData({ ...formData, price_per_sqm: e.target.value })}
                placeholder="例如 180"
              />
            </div>
            <div>
              <Label htmlFor="description">说明</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="可选"
                rows={3}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">启用</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={savePrice}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
