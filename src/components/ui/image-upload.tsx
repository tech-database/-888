'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { ImagePlus, X, Clipboard } from 'lucide-react';

interface ImageUploadProps {
  value: string;
  onChange: (path: string) => void;
  type: 'styles' | 'shapes' | 'parts' | 'table-shapes';
  label?: string;
}

export function ImageUpload({ value, onChange, type, label = '图片' }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [pasteHint, setPasteHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const uploadFile = useCallback(async (file: File) => {
    try {
      setUploading(true);
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);
      formDataUpload.append('type', type);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formDataUpload,
      });

      const data = await res.json();
      if (data.success) {
        onChange(data.data.path);
        toast.success('图片上传成功');
      } else {
        toast.error(data.error || '上传失败');
      }
    } catch (error) {
      console.error('上传失败:', error);
      toast.error('上传失败');
    } finally {
      setUploading(false);
    }
  }, [type, onChange]);

  // 监听粘贴事件
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            await uploadFile(file);
            break;
          }
        }
      }
    };

    // 监听整个文档的粘贴事件
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [uploadFile]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
    // 清空 input 以便重复上传同一文件
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleRemoveImage = async () => {
    if (value) {
      try {
        await fetch(`/api/upload?path=${encodeURIComponent(value)}`, {
          method: 'DELETE',
        });
      } catch (error) {
        console.error('删除图片失败:', error);
      }
    }
    onChange('');
  };

  const handleButtonClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-2">
      {label && <Label>{label}</Label>}
      <div 
        ref={containerRef}
        className="flex items-center gap-4"
        onMouseEnter={() => setPasteHint(true)}
        onMouseLeave={() => setPasteHint(false)}
      >
        {value ? (
          <div className="relative w-24 h-24 border rounded-md overflow-hidden">
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover"
            />
            <Button
              variant="destructive"
              size="icon"
              className="absolute top-1 right-1 h-5 w-5"
              onClick={handleRemoveImage}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <div className="w-24 h-24 border rounded-md flex items-center justify-center bg-slate-50 relative">
            <Input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              disabled={uploading}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleButtonClick}
              disabled={uploading}
            >
              {uploading ? '上传中...' : <ImagePlus className="h-4 w-4" />}
            </Button>
          </div>
        )}
        {!value && (
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleButtonClick}
              disabled={uploading}
            >
              {uploading ? '上传中...' : '上传图片'}
            </Button>
            {pasteHint && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                <Clipboard className="h-3 w-3" />
                或按 Ctrl+V 粘贴图片
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// 简化的 Label 组件（避免导入问题）
function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-sm font-medium text-slate-600">{children}</label>;
}
