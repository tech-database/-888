'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { Pencil, Trash2, Plus, Package, ArrowRight, ArrowLeft } from 'lucide-react';
import { ImageUpload } from '@/components/ui/image-upload';

interface Part {
  id: number;
  name: string;
  category: string; // 'wood' (木制部件) 或 'steel' (钢制部件)
  pricing_type: string;
  unit_price_particle: number; // 刨花板价格
  unit_price_plywood: number; // 多层板价格
  unit: string;
  length: number | null;
  width: number | null;
  height: number | null;
  image_path: string | null;
  is_active: boolean;
  created_at: string;
}

interface SystemConfig {
  config_key: string;
  config_value: string;
}

const PRICING_TYPES = [
  { value: 'fixed', label: '按件计价' },
  { value: 'area', label: '按面积计价' },
  { value: 'length', label: '按米计价' },
  { value: 'unit', label: '按单位计价' },
];

export default function PartsManagementPage() {
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // 系数状态
  const [woodScreenCoefficient, setWoodScreenCoefficient] = useState<number>(1);
  const [steelScreenCoefficient, setSteelScreenCoefficient] = useState<number>(1);
  const [steelPartCoefficient, setSteelPartCoefficient] = useState<number>(1);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Part | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'wood',
    pricing_type: 'fixed',
    unit_price_particle: 0,
    unit_price_plywood: 0,
    unit: '件',
    length: 0,
    width: 0,
    height: 0,
    image_path: '',
    is_active: true,
  });
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    fetchData();
    fetchCoefficients();
  }, []);
  
  // 从数据库读取系数
  const fetchCoefficients = async () => {
    try {
      const response = await fetch('/api/system-configs');
      const result = await response.json();
      
      if (result.success) {
        const configs = result.data;
        
        // 查找木制屏风系数，兼容旧配置
        const woodScreenConfig = (configs as SystemConfig[]).find((c) => c.config_key === 'woodScreenCoefficient')
          ?? (configs as SystemConfig[]).find((c) => c.config_key === 'woodPartCoefficient')
          ?? (configs as SystemConfig[]).find((c) => c.config_key === 'particleCoefficient');
        if (woodScreenConfig) {
          setWoodScreenCoefficient(parseFloat(woodScreenConfig.config_value));
        }

        // 查找钢屏风系数，兼容旧配置
        const steelScreenConfig = (configs as SystemConfig[]).find((c) => c.config_key === 'steelScreenCoefficient')
          ?? (configs as SystemConfig[]).find((c) => c.config_key === 'steelCoefficient');
        if (steelScreenConfig) {
          setSteelScreenCoefficient(parseFloat(steelScreenConfig.config_value));
        }

        // 查找钢制部件系数，兼容旧配置
        const steelPartConfig = (configs as SystemConfig[]).find((c) => c.config_key === 'steelPartCoefficient')
          ?? (configs as SystemConfig[]).find((c) => c.config_key === 'steelCoefficient');
        if (steelPartConfig) {
          setSteelPartCoefficient(parseFloat(steelPartConfig.config_value));
        }
      }
    } catch (error) {
      console.error('读取系数失败:', error);
    }
  };
  
  // 保存系数到数据库
  const saveCoefficient = async (configKey: string, value: number, description: string) => {
    try {
      await fetch('/api/system-configs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config_key: configKey,
          config_value: value.toString(),
          description,
        }),
      });
    } catch (error) {
      console.error('保存系数失败:', error);
      toast.error('保存系数失败');
    }
  };
  
  // 木制屏风系数变化处理
  const handleWoodScreenCoefficientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 1;
    setWoodScreenCoefficient(value);
    saveCoefficient('woodScreenCoefficient', value, '木制屏风系数');
  };
  
  // 钢屏风系数变化处理
  const handleSteelScreenCoefficientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 1;
    setSteelScreenCoefficient(value);
    saveCoefficient('steelScreenCoefficient', value, '钢屏风系数');
  };

  // 钢制部件系数变化处理
  const handleSteelPartCoefficientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 1;
    setSteelPartCoefficient(value);
    saveCoefficient('steelPartCoefficient', value, '钢制部件系数');
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const partsRes = await fetch('/api/parts');
      const partsData = await partsRes.json();
      
      if (partsData.success) {
        // 如果部件没有 category 字段，默认为 'wood'
        const normalizedParts = partsData.data.map((p: Part) => ({
          ...p,
          category: p.category || 'wood',
        }));
        setParts(normalizedParts);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
      toast.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (part?: Part, defaultCategory?: string) => {
    if (part) {
      setEditingPart(part);
      setFormData({
        name: part.name,
        category: part.category || 'wood',
        pricing_type: part.pricing_type,
        unit_price_particle: part.unit_price_particle,
        unit_price_plywood: part.unit_price_plywood,
        unit: part.unit,
        length: part.length || 0,
        width: part.width || 0,
        height: part.height || 0,
        image_path: part.image_path || '',
        is_active: part.is_active,
      });
    } else {
      setEditingPart(null);
      setFormData({
        name: '',
        category: defaultCategory || 'wood',
        pricing_type: 'fixed',
        unit_price_particle: 0,
        unit_price_plywood: 0,
        unit: '件',
        length: 0,
        width: 0,
        height: 0,
        image_path: '',
        is_active: true,
      });
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.category || formData.unit_price_particle < 0 || formData.unit_price_plywood < 0) {
      toast.error('请填写必填项且两个价格都不能为负数');
      return;
    }

    try {
      const url = '/api/parts';
      const method = editingPart ? 'PUT' : 'POST';
      const body = editingPart 
        ? { ...formData, id: editingPart.id }
        : formData;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingPart ? '更新成功' : '创建成功');
        setDialogOpen(false);
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('保存失败:', error);
      toast.error('保存失败');
    }
  };

  const handleMovePart = async (part: Part, newCategory: string) => {
    try {
      const res = await fetch('/api/parts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: part.id,
          name: part.name,
          category: newCategory,
          pricing_type: part.pricing_type,
          unit_price_particle: part.unit_price_particle,
          unit_price_plywood: part.unit_price_plywood,
          unit: part.unit,
          image_path: part.image_path,
          is_active: part.is_active,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success('移动成功');
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('操作失败:', error);
      toast.error('操作失败');
    }
  };

  const handleToggleActive = async (part: Part) => {
    try {
      const res = await fetch('/api/parts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: part.id,
          name: part.name,
          category: part.category,
          pricing_type: part.pricing_type,
          unit_price_particle: part.unit_price_particle,
          unit_price_plywood: part.unit_price_plywood,
          unit: part.unit,
          image_path: part.image_path,
          is_active: !part.is_active,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(part.is_active ? '已停用' : '已启用');
        fetchData();
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('操作失败:', error);
      toast.error('操作失败');
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      const res = await fetch(`/api/parts?id=${deletingId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        toast.success('删除成功');
        setDeleteDialogOpen(false);
        setDeletingId(null);
        fetchData();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      console.error('删除失败:', error);
      toast.error('删除失败');
    }
  };

  const woodParts = parts.filter(p => p.category === 'wood');
  const steelParts = parts.filter(p => p.category === 'steel');

  const renderPartTable = (partsList: Part[], category: string, oppositeCategory: string, moveIcon: React.ReactNode) => {
    if (loading) {
      return <div className="text-center py-8">加载中...</div>;
    }
    if (partsList.length === 0) {
      return <div className="text-center py-8 text-gray-500">暂无数据</div>;
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>图片</TableHead>
            <TableHead>名称</TableHead>
            <TableHead>计价方式</TableHead>
            <TableHead>刨花板(元)</TableHead>
            <TableHead>多层板(元)</TableHead>
            <TableHead>单位</TableHead>
            <TableHead>状态</TableHead>
            <TableHead>操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {partsList.map((part) => (
            <TableRow key={part.id}>
              <TableCell>
                {part.image_path ? (
                  <img 
                    src={part.image_path} 
                    alt={part.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                ) : (
                  <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-400">
                    <Package className="w-4 h-4" />
                  </div>
                )}
              </TableCell>
              <TableCell>{part.name}</TableCell>
              <TableCell>
                {PRICING_TYPES.find(t => t.value === part.pricing_type)?.label || part.pricing_type}
              </TableCell>
              <TableCell>{part.unit_price_particle}</TableCell>
              <TableCell>{part.unit_price_plywood}</TableCell>
              <TableCell>{part.unit}</TableCell>
              <TableCell>
                <Badge variant={part.is_active ? 'default' : 'secondary'}>
                  {part.is_active ? '启用' : '停用'}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(part)}
                  >
                    {part.is_active ? '停用' : '启用'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenDialog(part)}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMovePart(part, oppositeCategory)}
                    title={oppositeCategory === 'steel' ? '移动到钢制部件' : '移动到木制部件'}
                  >
                    {moveIcon}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500"
                    onClick={() => {
                      setDeletingId(part.id);
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  if (!mounted) return null;

  return (
    <div className="p-6 space-y-6">
      {/* 木制部件卡片 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-8">
            <CardTitle>木制部件</CardTitle>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Label htmlFor="woodScreenCoefficient" className="text-sm text-gray-600">木制屏风系数：</Label>
                <Input
                  id="woodScreenCoefficient"
                  type="number"
                  step="0.01"
                  value={woodScreenCoefficient}
                  onChange={handleWoodScreenCoefficientChange}
                  className="w-24"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="steelScreenCoefficient" className="text-sm text-gray-600">钢屏风系数：</Label>
                <Input
                  id="steelScreenCoefficient"
                  type="number"
                  step="0.01"
                  value={steelScreenCoefficient}
                  onChange={handleSteelScreenCoefficientChange}
                  className="w-24"
                />
              </div>
            </div>
          </div>
          <Button onClick={() => handleOpenDialog(undefined, 'wood')}>
            <Plus className="w-4 h-4 mr-2" />
            新增部件
          </Button>
        </CardHeader>
        <CardContent>
          {renderPartTable(woodParts, 'wood', 'steel', <ArrowRight className="w-4 h-4" />)}
        </CardContent>
      </Card>

      {/* 钢制部件卡片 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-8">
            <CardTitle>钢制部件</CardTitle>
            <div className="flex items-center gap-2">
              <Label htmlFor="steelPartCoefficient" className="text-sm text-gray-600">钢制部件系数：</Label>
              <Input
                id="steelPartCoefficient"
                type="number"
                step="0.01"
                value={steelPartCoefficient}
                onChange={handleSteelPartCoefficientChange}
                className="w-24"
              />
            </div>
          </div>
          <Button onClick={() => handleOpenDialog(undefined, 'steel')}>
            <Plus className="w-4 h-4 mr-2" />
            新增部件
          </Button>
        </CardHeader>
        <CardContent>
          {renderPartTable(steelParts, 'steel', 'wood', <ArrowLeft className="w-4 h-4" />)}
        </CardContent>
      </Card>

      {/* 编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingPart ? '编辑部件' : '新增部件'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="category">分类</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wood">木制部件</SelectItem>
                  <SelectItem value="steel">钢制部件</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">名称 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="请输入部件名称"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pricing_type">计价方式</Label>
              <Select
                value={formData.pricing_type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, pricing_type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="unit_price_particle">刨花板价格(元) *</Label>
                <Input
                  id="unit_price_particle"
                  type="number"
                  value={formData.unit_price_particle}
                  onChange={(e) => setFormData(prev => ({ ...prev, unit_price_particle: parseFloat(e.target.value) || 0 }))}
                  placeholder="请输入刨花板价格"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit_price_plywood">多层板价格(元) *</Label>
                <Input
                  id="unit_price_plywood"
                  type="number"
                  value={formData.unit_price_plywood}
                  onChange={(e) => setFormData(prev => ({ ...prev, unit_price_plywood: parseFloat(e.target.value) || 0 }))}
                  placeholder="请输入多层板价格"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="length">长(mm)</Label>
                <Input
                  id="length"
                  type="number"
                  value={formData.length}
                  onChange={(e) => setFormData(prev => ({ ...prev, length: parseInt(e.target.value) || 0 }))}
                  placeholder="长度"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="width">宽(mm)</Label>
                <Input
                  id="width"
                  type="number"
                  value={formData.width}
                  onChange={(e) => setFormData(prev => ({ ...prev, width: parseInt(e.target.value) || 0 }))}
                  placeholder="宽度"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">高(mm)</Label>
                <Input
                  id="height"
                  type="number"
                  value={formData.height}
                  onChange={(e) => setFormData(prev => ({ ...prev, height: parseInt(e.target.value) || 0 }))}
                  placeholder="高度"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">单位</Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                placeholder="件、米、平方米等"
              />
            </div>

            <ImageUpload
              value={formData.image_path}
              onChange={(path) => setFormData(prev => ({ ...prev, image_path: path }))}
              type="parts"
              label="部件图片"
            />

            <div className="flex items-center gap-2">
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label>启用</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              此操作不可恢复，确定要删除这个部件吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
