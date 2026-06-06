'use client';

import { useEffect, useState } from 'react';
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

interface QuoteFormula {
  id: number;
  name: string;
  formula_key: string;
  item_type: string;
  expression: string;
  unit_price: string;
  unit: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

const DEFAULT_SCREEN_FORMULA = {
  name: '\u5c4f\u98ce\u9762\u79ef\u62a5\u4ef7',
  formula_key: 'screen',
  item_type: 'screen',
  expression: '\u957f \u00d7 \u9ad8 \u00f7 1000000 \u00d7 \u5355\u4ef7/\u5e73\u65b9\u7c73 \u00d7 \u6570\u91cf',
  unit_price: '',
  unit: '\u5143/\u5e73\u65b9\u7c73',
  description: '\u957f=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u957f\uff0c\u5bbd=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u5bbd\uff0c\u9ad8=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u9ad8\uff1b\u5355\u4ef7\u4f18\u5148\u6839\u636e\u5c4f\u98ce\u539a\u5ea6\u4ece\u4ef7\u683c\u5e93\u5e26\u51fa\u3002',
  is_active: true,
};

function getFormulaExpression(formula: QuoteFormula) {
  if (formula.formula_key === 'screen') {
    return DEFAULT_SCREEN_FORMULA.expression;
  }

  return formula.expression;
}

export default function QuoteFormulasAdminPage() {
  const [formulas, setFormulas] = useState<QuoteFormula[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFormula, setEditingFormula] = useState<QuoteFormula | null>(null);
  const [formData, setFormData] = useState(DEFAULT_SCREEN_FORMULA);

  const fetchFormulas = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/quote-formulas');
      const result = await response.json();
      if (result.success) {
        setFormulas(result.data || []);
      } else {
        alert(result.error || '获取失败');
      }
    } catch (error) {
      console.error('获取报价公式失败:', error);
      alert('获取失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormulas();
  }, []);

  const openAddDialog = () => {
    setEditingFormula(null);
    setFormData(DEFAULT_SCREEN_FORMULA);
    setDialogOpen(true);
  };

  const openEditDialog = (formula: QuoteFormula) => {
    setEditingFormula(formula);
    setFormData({
      name: formula.name,
      formula_key: formula.formula_key,
      item_type: formula.item_type,
      expression: getFormulaExpression(formula),
      unit_price: String(formula.unit_price),
      unit: formula.formula_key === 'screen' ? DEFAULT_SCREEN_FORMULA.unit : formula.unit,
      description: formula.formula_key === 'screen' ? DEFAULT_SCREEN_FORMULA.description : formula.description || '',
      is_active: formula.is_active,
    });
    setDialogOpen(true);
  };

  const saveFormula = async () => {
    const unitPrice = Number(formData.unit_price);

    if (!formData.name.trim()) {
      alert('请输入公式名称');
      return;
    }
    if (!formData.formula_key.trim()) {
      alert('请输入公式标识');
      return;
    }
    if (!formData.item_type.trim()) {
      alert('请输入适用类型');
      return;
    }
    if (!formData.expression.trim()) {
      alert('请输入公式内容');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      alert('请输入有效单价');
      return;
    }

    try {
      const response = await fetch('/api/quote-formulas', {
        method: editingFormula ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingFormula?.id,
          ...formData,
          unit_price: unitPrice,
        }),
      });
      const result = await response.json();
      if (result.success) {
        setDialogOpen(false);
        fetchFormulas();
      } else {
        alert(result.error || '保存失败');
      }
    } catch (error) {
      console.error('保存报价公式失败:', error);
      alert('保存失败');
    }
  };

  const deleteFormula = async (id: number) => {
    if (!confirm('确定要删除这条报价公式吗？')) return;

    try {
      const response = await fetch(`/api/quote-formulas?id=${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        fetchFormulas();
      } else {
        alert(result.error || '删除失败');
      }
    } catch (error) {
      console.error('删除报价公式失败:', error);
      alert('删除失败');
    }
  };

  const toggleActive = async (formula: QuoteFormula) => {
    try {
      const response = await fetch('/api/quote-formulas', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formula,
          unit_price: Number(formula.unit_price),
          is_active: !formula.is_active,
        }),
      });
      const result = await response.json();
      if (result.success) {
        fetchFormulas();
      } else {
        alert(result.error || '操作失败');
      }
    } catch (error) {
      console.error('切换报价公式状态失败:', error);
      alert('操作失败');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">报价公式管理</h1>
        <Button onClick={openAddDialog}>
          <Plus className="h-4 w-4 mr-2" />
          添加公式
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>公式列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">加载中...</div>
          ) : formulas.length === 0 ? (
            <div className="text-center py-4 text-slate-500">暂无报价公式，请添加</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>标识</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>公式</TableHead>
                  <TableHead>单价</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formulas.map((formula) => (
                  <TableRow key={formula.id}>
                    <TableCell className="font-medium">{formula.name}</TableCell>
                    <TableCell>{formula.formula_key}</TableCell>
                    <TableCell>{formula.item_type}</TableCell>
                    <TableCell className="max-w-[320px] truncate">
                      {getFormulaExpression(formula)}
                    </TableCell>
                    <TableCell>
                      ¥{Number(formula.unit_price).toFixed(2)} / {formula.unit}
                    </TableCell>
                    <TableCell>
                      <Switch checked={formula.is_active} onCheckedChange={() => toggleActive(formula)} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEditDialog(formula)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteFormula(formula.id)}>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{editingFormula ? '编辑报价公式' : '添加报价公式'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">公式名称</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="formula_key">公式标识</Label>
                <Input
                  id="formula_key"
                  value={formData.formula_key}
                  onChange={(e) => setFormData({ ...formData, formula_key: e.target.value })}
                  placeholder="screen"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="item_type">适用类型</Label>
                <Input
                  id="item_type"
                  value={formData.item_type}
                  onChange={(e) => setFormData({ ...formData, item_type: e.target.value })}
                  placeholder="screen"
                />
              </div>
              <div>
                <Label htmlFor="unit_price">{"\u5907\u7528\u5355\u4ef7"}</Label>
                <Input
                  id="unit_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                  placeholder="例如 180"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="unit">单位</Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="expression">{"\u4e2d\u6587\u516c\u5f0f"}</Label>
              <Textarea
                id="expression"
                value={formData.expression}
                onChange={(e) => setFormData({ ...formData, expression: e.target.value })}
                rows={3}
              />
              <p className="text-xs text-slate-500 mt-1">
                {"\u957f=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u957f\uff0c\u5bbd=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u5bbd\uff0c\u9ad8=\u5355\u4eba\u4f4d\u5c3a\u5bf8\u7684\u9ad8\uff1b\u5c4f\u98ce\u5355\u4ef7\u6309\u6240\u9009\u539a\u5ea6\u7ec4\u5408\u53bb\u5c4f\u98ce\u4ef7\u683c\u5e93\u5339\u914d\u3002"}
              </p>
            </div>

            <div>
              <Label htmlFor="description">说明</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
            <Button onClick={saveFormula}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
