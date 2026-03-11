'use client';

import { useCallback, useState } from 'react';
import { Button } from '@solto/ui/components/ui/button';
import { Upload, X, FileIcon } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';

interface FileUploadProps {
    entityType?: string;
    entityId?: string;
    bucket?: string;
    maxSizeMB?: number;
    accept?: string;
    multiple?: boolean;
    onUploadComplete?: (files: Array<{ path: string; name: string; size: number }>) => void;
    // Additional props for standalone usage
    maxFiles?: number;
    maxSize?: number;
    onUpload?: (files: File[]) => void | Promise<void>;
    uploading?: boolean;
}

export function FileUpload({
    entityType = '',
    entityId = '',
    bucket = 'solto-files',
    maxSizeMB = 50,
    accept,
    multiple = true,
    onUploadComplete,
}: FileUploadProps) {
    const [files, setFiles] = useState<File[]>([]);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const supabase = createClient();

    const onDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            const dropped = Array.from(e.dataTransfer.files);
            const valid = dropped.filter((f) => f.size <= maxSizeMB * 1024 * 1024);
            if (valid.length < dropped.length) toast.error(`${maxSizeMB}MB 초과 파일은 제외됩니다`);
            setFiles((prev) => (multiple ? [...prev, ...valid] : valid.slice(0, 1)));
        },
        [maxSizeMB, multiple, toast],
    );

    const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(e.target.files || []);
        const valid = selected.filter((f) => f.size <= maxSizeMB * 1024 * 1024);
        setFiles((prev) => (multiple ? [...prev, ...valid] : valid.slice(0, 1)));
    };

    const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

    const handleUpload = async () => {
        if (files.length === 0) return;
        setUploading(true);
        setProgress(0);
        const uploaded: Array<{ path: string; name: string; size: number }> = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i]!;
            const now = new Date();
            const path = `${entityType}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${entityId}_${Date.now()}_${file.name}`;
            const { error } = await supabase.storage.from(bucket).upload(path, file);
            if (!error) {
                await supabase.from('file_attachments').insert({
                    entity_type: entityType,
                    entity_id: entityId,
                    storage_path: path,
                    file_name: file.name,
                    file_size: file.size,
                    mime_type: file.type || 'application/octet-stream',
                    uploaded_by: 'anonymous',
                });
                uploaded.push({ path, name: file.name, size: file.size });
            }
            setProgress(Math.round(((i + 1) / files.length) * 100));
        }
        setUploading(false);
        setFiles([]);
        toast(`${uploaded.length}개 파일 업로드 완료`);
        onUploadComplete?.(uploaded);
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes}B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    };

    return (
        <div className="space-y-3">
            <div
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
                className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('file-input')?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') document.getElementById('file-input')?.click();
                }}
            >
                <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">파일을 드래그하거나 클릭하여 업로드</p>
                <p className="text-xs text-muted-foreground mt-1">최대 {maxSizeMB}MB</p>
                <input
                    id="file-input"
                    type="file"
                    className="hidden"
                    accept={accept}
                    multiple={multiple}
                    onChange={onFileSelect}
                />
            </div>
            {files.length > 0 && (
                <div className="space-y-2">
                    {files.map((f, i) => (
                        <div
                            key={i}
                            className="flex items-center gap-2 text-sm border rounded px-3 py-2"
                        >
                            <FileIcon className="h-4 w-4 shrink-0" />
                            <span className="truncate flex-1">{f.name}</span>
                            <span className="text-muted-foreground text-xs">
                                {formatSize(f.size)}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() => removeFile(i)}
                            >
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    ))}
                    {uploading && (
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    )}
                    <Button onClick={handleUpload} disabled={uploading} size="sm">
                        {uploading ? `업로드 중... ${progress}%` : `${files.length}개 파일 업로드`}
                    </Button>
                </div>
            )}
        </div>
    );
}
