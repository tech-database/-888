'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface TableMaterial {
  id: number;
  name: string;
  price_per_sqm: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export default function TableMaterialsAdminPage() {
  const [materials, setMaterials] = useState<TableMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<TableMaterial | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price_per_sqm: '',
    description: '',
    is_active: true,
  });

  // 获取台面材质列表
  const fetchMaterials = async () => {
    try {
      const response = await fetch('/api/table-materials');
      const result = await response.json();
      if (result.success) {
        setMaterials(result.data);
      }
    } catch (error) {
      console.error('获取台面材质失败:', error);
      toast.error('获取台面材质失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  // 打开新建对话框
  const handleAdd = () => {
    setEditingMaterial(null);
    setFormData({
      name: '',
      price_per_sqm: '',
      description: '',
      is_active: true,
    });
    setDialogOpen(true);
  };

  // 打开编辑对话框
  const handleEdit = (material: TableMaterial) => {
    setEditingMaterial(material);
    setFormData({
      name: material.name,
      price_per_sqm: material.price_per_sqm.toString(),
      description: material.description || '',
      is_active: material.is_active,
    });
    setDialogOpen(true);
  };

  // 保存台面材质
  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('请输入材质名称');
      return;
    }
    if (!formData.price_per_sqm || parseFloat(formData.price_per_sqm) <= 0) {
      toast.error('请输入有效的价格');
      return;
    }

    try {
      const url = '/api/table-materials';
      const method = editingMaterial ? 'PUT' : 'POST';
      const body = editingMaterial
        ? { 
            id: editingMaterial.id, 
            name: formData.name,
            price_per_sqm: parseFloat(formData.price_per_sqm),
            description: formData.description,
            is_active: formData.is_active 
          }
        : { 
            name: formData.name,
            price_per_sqm: parseFloat(formData.price_per_sqm),
            description: formData.description,
            is_active: formData.is_active 
          };

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (result.success) {
        setDialogOpen(false);
        toast.success(editingMaterial ? '更新成功' : '创建成功');
        fetchMaterials();
      } else {
        toast.error(result.error || '保存失败');
      }
    } catch (error) {
      console.error('保存台面材质失败:', error);
      toast.error('保存失败');
    }
  };

  // 删除台面材质
  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个台面材质吗？')) return;

    try {
      const response = await fetch(`/api/table-materials?id=${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      if (result.success) {
        toast.success('删除成功');
        fetchMaterials();
      } else {
        toast.error(result.error || '删除失败');
      }
    } catch (error) {
      console.error('删除台面材质失败:', error);
      toast.error('删除失败');
    }
  };

  // 切换启用状态
  const handleToggleActive = async (material: TableMaterial) => {
    try {
      const response = await fetch('/api/table-materials', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: material.id,
          name: material.name,
          price_per_sqm: material.price_per_sqm,
          description: material.description,
          is_active: !material.is_active,
        }),
      });

      const result = await response.json();
      if (result.success) {
        fetchMaterials();
      }
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">台面材质管理</h1>
        <Button onClick={handleAdd}>
          <Plus className="h-4 w-4 mr-2" />
          添加台面材质
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>台面材质列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">加载中...</div>
          ) : materials.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              暂无台面材质，请添加
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>材质名称</TableHead>
                  <TableHead>价格（元/平方米）</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map((material) => (
                  <TableRow key={material.id}>
                    <TableCell className="font-medium">{material.name}</TableCell>
                    <TableCell>¥{Number(material.price_per_sqm).toFixed(2)}</TableCell>
                    <TableCell>{material.description || '-'}</TableCell>
                    <TableCell>
                      <Switch
                        checked={material.is_active}
                        onCheckedChange={() => handleToggleActive(material)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(material)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(material.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingMaterial ? '编辑台面材质' : '添加台面材质'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">材质名称</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="例如：刨花板"
              />
            </div>
            <div>
              <Label htmlFor="price_per_sqm">价格（元/平方米）</Label>
              <Input
                id="price_per_sqm"
                type="number"
                step="0.01"
                min="0"
                value={formData.price_per_sqm}
                onChange={(e) =>
                  setFormData({ ...formData, price_per_sqm: e.target.value })
                }
                placeholder="例如：38"
              />
            </div>
            <div>
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="可选，输入描述信息"
                rows={3}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="is_active">启用</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
