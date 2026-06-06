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
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { ImageUpload } from '@/components/ui/image-upload';

interface TableShape {
  id: number;
  name: string;
  description: string | null;
  image_path: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export default function TableShapesAdminPage() {
  const [tableShapes, setTableShapes] = useState<TableShape[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingShape, setEditingShape] = useState<TableShape | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image_path: '',
    is_active: true,
  });

  // 获取台面形状列表
  const fetchTableShapes = async () => {
    try {
      const response = await fetch('/api/table-shapes');
      const result = await response.json();
      if (result.success) {
        setTableShapes(result.data);
      }
    } catch (error) {
      console.error('获取台面形状失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTableShapes();
  }, []);

  // 打开新建对话框
  const handleAdd = () => {
    setEditingShape(null);
    setFormData({
      name: '',
      description: '',
      image_path: '',
      is_active: true,
    });
    setDialogOpen(true);
  };

  // 打开编辑对话框
  const handleEdit = (shape: TableShape) => {
    setEditingShape(shape);
    setFormData({
      name: shape.name,
      description: shape.description || '',
      image_path: shape.image_path || '',
      is_active: shape.is_active,
    });
    setDialogOpen(true);
  };

  // 保存台面形状
  const handleSave = async () => {
    if (!formData.name.trim()) {
      alert('请输入台面形状名称');
      return;
    }

    try {
      const url = '/api/table-shapes';
      const method = editingShape ? 'PUT' : 'POST';
      const body = editingShape
        ? { id: editingShape.id, ...formData }
        : formData;

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (result.success) {
        setDialogOpen(false);
        fetchTableShapes();
      } else {
        alert(result.error || '保存失败');
      }
    } catch (error) {
      console.error('保存台面形状失败:', error);
      alert('保存失败');
    }
  };

  // 删除台面形状
  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个台面形状吗？')) return;

    try {
      const response = await fetch(`/api/table-shapes?id=${id}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      if (result.success) {
        fetchTableShapes();
      } else {
        alert(result.error || '删除失败');
      }
    } catch (error) {
      console.error('删除台面形状失败:', error);
      alert('删除失败');
    }
  };

  // 切换启用状态
  const handleToggleActive = async (shape: TableShape) => {
    try {
      const response = await fetch('/api/table-shapes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: shape.id,
          name: shape.name,
          description: shape.description,
          image_path: shape.image_path,
          is_active: !shape.is_active,
        }),
      });

      const result = await response.json();
      if (result.success) {
        fetchTableShapes();
      }
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">台面形状管理</h1>
        <Button onClick={handleAdd}>
          <Plus className="h-4 w-4 mr-2" />
          添加台面形状
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>台面形状列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">加载中...</div>
          ) : tableShapes.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              暂无台面形状，请添加
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>图片</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableShapes.map((shape) => (
                  <TableRow key={shape.id}>
                    <TableCell>
                      {shape.image_path ? (
                        <img
                          src={shape.image_path}
                          alt={shape.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center">
                          <Package className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{shape.name}</TableCell>
                    <TableCell>{shape.description || '-'}</TableCell>
                    <TableCell>
                      <Switch
                        checked={shape.is_active}
                        onCheckedChange={() => handleToggleActive(shape)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(shape)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(shape.id)}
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
              {editingShape ? '编辑台面形状' : '添加台面形状'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">名称</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="请输入台面形状名称"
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
                placeholder="请输入描述"
                rows={3}
              />
            </div>
            <div>
              <Label>图片</Label>
              <ImageUpload
                value={formData.image_path}
                onChange={(path: string) =>
                  setFormData({ ...formData, image_path: path })
                }
                type="table-shapes"
                label="台面形状图片"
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