'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { Pencil, Trash2, Plus, Calculator } from 'lucide-react';

interface Style {
  id: number;
  name: string;
  is_active: boolean;
}

interface ScreenCountRule {
  id: number;
  style_id: number;
  style_name: string;
  formula1: string;
  formula2: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

type FormulaOperator = '' | '+' | '-' | '/' | '*';

interface FormulaParts {
  usesPersonCount: boolean;
  operator: FormulaOperator;
  value: string;
}

function parseFormula(formula: string): FormulaParts {
  const normalized = formula.trim().replace(/\u4f4d\u6570/g, 'personCount');
  if (normalized === '0') {
    return { usesPersonCount: false, operator: '', value: '' };
  }
  if (normalized === 'personCount') {
    return { usesPersonCount: true, operator: '', value: '' };
  }

  const match = normalized.match(/^personCount\s*([+\-/*])\s*(\d+(?:\.\d+)?)$/);
  if (match) {
    return {
      usesPersonCount: true,
      operator: match[1] as FormulaOperator,
      value: match[2],
    };
  }

  return { usesPersonCount: true, operator: '', value: '' };
}

function buildFormula(parts: FormulaParts): string {
  if (!parts.usesPersonCount) {
    return '0';
  }
  if (!parts.operator) {
    return 'personCount';
  }
  return `personCount${parts.operator}${parts.value || '0'}`;
}

function FormulaInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const parts = parseFormula(value);

  const update = (next: FormulaParts) => {
    onChange(buildFormula(next));
  };

  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1 grid grid-cols-[92px_76px_1fr] gap-2">
        <select
          value={parts.usesPersonCount ? 'personCount' : '0'}
          onChange={(e) => update({
            ...parts,
            usesPersonCount: e.target.value === 'personCount',
            operator: e.target.value === 'personCount' ? parts.operator : '',
            value: e.target.value === 'personCount' ? parts.value : '',
          })}
          className="w-full p-2 border border-slate-200 rounded-md"
        >
          <option value="personCount">{'\u4f4d\u6570'}</option>
          <option value="0">0</option>
        </select>
        <select
          value={parts.operator}
          disabled={!parts.usesPersonCount}
          onChange={(e) => update({ ...parts, operator: e.target.value as FormulaOperator })}
          className="w-full p-2 border border-slate-200 rounded-md disabled:bg-slate-100"
        >
          <option value="">{'\u4e0d\u53d8'}</option>
          <option value="+">+</option>
          <option value="-">-</option>
          <option value="/">/</option>
          <option value="*">*</option>
        </select>
        <Input
          type="number"
          min="0"
          step="1"
          value={parts.value}
          disabled={!parts.usesPersonCount || !parts.operator}
          onChange={(e) => update({ ...parts, value: e.target.value })}
          placeholder={'\u6570\u5b57'}
        />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {'\u4f4d\u6570\u662f\u56fa\u5b9a\u53d8\u91cf\uff0c\u53ef\u8bbe\u7f6e +\u3001-\u3001/\u3001* \u540e\u9762\u7684\u6570\u5b57\uff1b\u9009\u62e9 0 \u8868\u793a\u4e0d\u663e\u793a\u3002'}
      </p>
    </div>
  );
}

export default function ScreenCountRulesManagementPage() {
  const [rules, setRules] = useState<ScreenCountRule[]>([]);
  const [styles, setStyles] = useState<Style[]>([]);
  const [loading, setLoading] = useState(true);

  // 编辑对话框
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ScreenCountRule | null>(null);
  
  const [form, setForm] = useState({
    style_id: 0,
    style_name: '',
    formula1: 'personCount',
    formula2: 'personCount',
    description: '',
    is_active: true,
  });

  // 删除确认
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingRule, setDeletingRule] = useState<ScreenCountRule | null>(null);

  // 加载规则和形状数据
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 获取屏风形状
        const stylesRes = await fetch('/api/styles');
        const stylesData = await stylesRes.json();
        if (stylesData.success) {
          setStyles(stylesData.data || []);
        }

        // 获取规则
        const rulesRes = await fetch('/api/screen-count-rules');
        const rulesData = await rulesRes.json();
        if (rulesData.success) {
          setRules(rulesData.data || []);
        }
      } catch (error) {
        console.error('加载数据失败:', error);
        toast.error('加载数据失败');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // 打开编辑对话框
  const handleOpenEditDialog = (rule?: ScreenCountRule) => {
    if (rule) {
      setEditingRule(rule);
      setForm({
        style_id: rule.style_id,
        style_name: rule.style_name,
        formula1: rule.formula1,
        formula2: rule.formula2,
        description: rule.description || '',
        is_active: rule.is_active,
      });
    } else {
      setEditingRule(null);
      setForm({
        style_id: 0,
        style_name: '',
        formula1: 'personCount',
        formula2: 'personCount',
        description: '',
        is_active: true,
      });
    }
    setEditDialogOpen(true);
  };

  // 选择形状时自动填充名称
  const handleSelectStyle = (styleId: number) => {
    const style = styles.find(s => s.id === styleId);
    setForm({
      ...form,
      style_id: styleId,
      style_name: style?.name || '',
    });
  };

  // 保存规则
  const handleSaveRule = async () => {
    if (!form.style_id || !form.style_name || !form.formula1 || !form.formula2) {
      toast.error('请选择屏风形状并填写公式');
      return;
    }

    try {
      const url = '/api/screen-count-rules';
      const method = editingRule ? 'PUT' : 'POST';
      const body = editingRule 
        ? { ...form, id: editingRule.id }
        : form;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(editingRule ? '规则已更新' : '规则已创建');
        setEditDialogOpen(false);
        // 刷新列表
        const rulesRes = await fetch('/api/screen-count-rules');
        const rulesData = await rulesRes.json();
        if (rulesData.success) {
          setRules(rulesData.data || []);
        }
      } else {
        toast.error(data.error || '保存失败');
      }
    } catch (error) {
      console.error('保存规则失败:', error);
      toast.error('保存失败');
    }
  };

  // 删除规则
  const handleDeleteRule = async () => {
    if (!deletingRule) return;

    try {
      const res = await fetch(`/api/screen-count-rules?id=${deletingRule.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        toast.success('规则已删除');
        setDeleteDialogOpen(false);
        setDeletingRule(null);
        // 刷新列表
        const rulesRes = await fetch('/api/screen-count-rules');
        const rulesData = await rulesRes.json();
        if (rulesData.success) {
          setRules(rulesData.data || []);
        }
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      console.error('删除规则失败:', error);
      toast.error('删除失败');
    }
  };

  // 切换启用状态
  const handleToggleActive = async (rule: ScreenCountRule) => {
    try {
      const res = await fetch('/api/screen-count-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: rule.id,
          style_id: rule.style_id,
          style_name: rule.style_name,
          formula1: rule.formula1,
          formula2: rule.formula2,
          description: rule.description,
          is_active: !rule.is_active,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(rule.is_active ? '规则已停用' : '规则已启用');
        // 刷新列表
        const rulesRes = await fetch('/api/screen-count-rules');
        const rulesData = await rulesRes.json();
        if (rulesData.success) {
          setRules(rulesData.data || []);
        }
      } else {
        toast.error(data.error || '操作失败');
      }
    } catch (error) {
      console.error('切换状态失败:', error);
      toast.error('操作失败');
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            屏风数量计算规则管理
          </CardTitle>
          <p className="text-sm text-slate-500 mt-2">
            根据屏风形状和几人位自动计算各厚度屏风的数量。公式中 personCount 表示几人位数量。
          </p>
        </CardHeader>
        <CardContent>
          {/* 工具栏 */}
          <div className="flex justify-between items-center mb-4">
            <div className="text-sm text-slate-500">
              共 {rules.length} 条规则
            </div>
            <Button onClick={() => handleOpenEditDialog()} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              新增规则
            </Button>
          </div>

          {/* 规则表格 */}
          {loading ? (
            <div className="text-center py-8 text-slate-500">加载中...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>屏风形状</TableHead>
                  <TableHead>第一个框公式</TableHead>
                  <TableHead>第二个框公式</TableHead>
                  <TableHead>说明</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="w-[100px]">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-medium">{rule.style_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{rule.formula1}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{rule.formula2}</Badge>
                    </TableCell>
                    <TableCell className="text-slate-500">{rule.description || '-'}</TableCell>
                    <TableCell>
                      <Switch
                        checked={rule.is_active}
                        onCheckedChange={() => handleToggleActive(rule)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEditDialog(rule)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setDeletingRule(rule);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {rules.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-slate-500">
                      暂无规则，请点击&quot;新增规则&quot;添加
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          {/* 公式说明 */}
          <div className="mt-6 p-4 bg-slate-50 rounded-lg">
            <div className="text-sm font-medium mb-2">公式说明：</div>
            <div className="text-xs text-slate-500 space-y-1">
              <div><span className="font-medium">personCount</span> = {'\u4f4d\u6570'}</div>
              <div><span className="font-medium">personCount+{'\u6570\u5b57'}</span> = {'\u4f4d\u6570\u52a0\u6307\u5b9a\u6570\u91cf'}</div>
              <div><span className="font-medium">personCount-{'\u6570\u5b57'}</span> = {'\u4f4d\u6570\u51cf\u6307\u5b9a\u6570\u91cf'}</div>
              <div><span className="font-medium">personCount/{'\u6570\u5b57'}</span> = {'\u4f4d\u6570\u9664\u4ee5\u6307\u5b9a\u6570\u91cf\u540e\u5411\u4e0b\u53d6\u6574'}</div>
              <div><span className="font-medium">0</span> = {'\u4e0d\u663e\u793a'}</div>
              <div><span className="font-medium">{'\u53f0\u9762\u6570\u91cf'}</span> = {'\u4f4d\u6570'}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 编辑对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRule ? '编辑规则' : '新增规则'}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>选择屏风形状 *</Label>
              <select
                value={form.style_id}
                onChange={(e) => handleSelectStyle(Number(e.target.value))}
                className="w-full p-2 border border-slate-200 rounded-md mt-1"
              >
                <option value={0}>请选择形状</option>
                {styles.filter(s => s.is_active).map((style) => (
                  <option key={style.id} value={style.id}>
                    {style.name}
                  </option>
                ))}
              </select>
            </div>

            <FormulaInput
              label={'\u7b2c\u4e00\u4e2a\u6846\u516c\u5f0f *'}
              value={form.formula1}
              onChange={(formula) => setForm({ ...form, formula1: formula })}
            />

            <FormulaInput
              label={'\u7b2c\u4e8c\u4e2a\u6846\u516c\u5f0f *'}
              value={form.formula2}
              onChange={(formula) => setForm({ ...form, formula2: formula })}
            />

            <div>
              <Label>说明</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="可选，填写规则说明"
                className="mt-1"
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                checked={form.is_active}
                onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
              />
              <Label>启用</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveRule}>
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
              确定要删除 &quot;{deletingRule?.style_name}&quot; 的计算规则吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRule} className="bg-red-500 hover:bg-red-600">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
