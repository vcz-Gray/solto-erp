'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@solto/ui/components/ui/card';
import { Input } from '@solto/ui/components/ui/input';
import { Button } from '@solto/ui/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui/components/ui/select';
import { Badge } from '@solto/ui/components/ui/badge';
import { DataTable } from '@/components/data-table';
import { FilePreview } from '@/components/file-preview';
import { createClient } from '@solto/supabase/client';
import { Search, Download, Eye, FileIcon, Image, FileText, Table2 } from 'lucide-react';
import { formatDate } from '@/lib/format';
import type { ColumnDef } from '@tanstack/react-table';

interface FileRecord {
    id: string;
    entity_type: string;
    entity_id: string;
    storage_path: string;
    file_name: string;
    file_size: number;
    mime_type: string;
    version: number;
    uploaded_at: string;
    uploaded_by: string | null;
}

const FILE_TYPE_ICONS: Record<string, React.ReactNode> = {
    image: <Image className="h-4 w-4 text-blue-500" />,
    pdf: <FileText className="h-4 w-4 text-red-500" />,
    excel: <Table2 className="h-4 w-4 text-green-500" />,
    default: <FileIcon className="h-4 w-4 text-gray-500" />,
};

function getFileTypeKey(mime: string, name: string): string {
    if (mime.startsWith('image/')) return 'image';
    if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
    if (/\.(xls|xlsx|xlsm|csv)$/i.test(name)) return 'excel';
    return 'default';
}

function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const ENTITY_LABELS: Record<string, string> = {
    purchase_order: 'PO',
    shipment: '출고',
    development: '개발',
    pi_document: 'PI',
    email: '이메일',
    label: '라벨',
    transfer: '전사지',
    design: '도안',
    test: '테스트',
    general: '일반',
};

export default function FilesPage() {
    const [files, setFiles] = useState<FileRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [entityFilter, setEntityFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
    const supabase = createClient();

    const loadFiles = useCallback(async () => {
        setLoading(true);
        let query = supabase
            .from('file_attachments')
            .select('*')
            .is('deleted_at', null)
            .order('uploaded_at', { ascending: false })
            .limit(100);
        if (entityFilter !== 'all') query = query.eq('entity_type', entityFilter);
        if (search) query = query.ilike('file_name', `%${search}%`);
        const { data } = await query;
        let result = (data || []) as unknown as FileRecord[];
        if (typeFilter !== 'all') {
            result = result.filter((f) => getFileTypeKey(f.mime_type, f.file_name) === typeFilter);
        }
        setFiles(result);
        setLoading(false);
    }, [supabase, entityFilter, typeFilter, search]);

    useEffect(() => {
        loadFiles();
    }, [loadFiles]);

    const handleDownload = async (file: FileRecord) => {
        const { data } = await supabase.storage.from('solto-files').download(file.storage_path);
        if (data) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(data);
            a.download = file.file_name;
            a.click();
            URL.revokeObjectURL(a.href);
        }
    };

    const columns: ColumnDef<FileRecord>[] = [
        {
            accessorKey: 'file_name',
            header: '파일명',
            cell: ({ row }) => {
                const f = row.original;
                return (
                    <div className="flex items-center gap-2">
                        {FILE_TYPE_ICONS[getFileTypeKey(f.mime_type, f.file_name)]}
                        <span className="truncate max-w-[300px]">{f.file_name}</span>
                    </div>
                );
            },
        },
        {
            accessorKey: 'entity_type',
            header: '연결 유형',
            cell: ({ row }) => (
                <Badge variant="outline">
                    {ENTITY_LABELS[row.original.entity_type] || row.original.entity_type}
                </Badge>
            ),
        },
        {
            accessorKey: 'file_size',
            header: '크기',
            cell: ({ row }) => formatSize(row.original.file_size),
        },
        {
            accessorKey: 'version',
            header: '버전',
            cell: ({ row }) => `v${row.original.version || 1}`,
        },
        {
            accessorKey: 'uploaded_at',
            header: '업로드일',
            cell: ({ row }) => formatDate(row.original.uploaded_at),
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setPreviewFile(row.original)}
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleDownload(row.original)}
                    >
                        <Download className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>파일 중앙 저장소</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="파일명 검색..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') loadFiles();
                                }}
                            />
                        </div>
                        <Select value={entityFilter} onValueChange={setEntityFilter}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="연결 유형" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                {Object.entries(ENTITY_LABELS).map(([k, v]) => (
                                    <SelectItem key={k} value={k}>
                                        {v}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={typeFilter} onValueChange={setTypeFilter}>
                            <SelectTrigger className="w-[120px]">
                                <SelectValue placeholder="파일 유형" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="image">이미지</SelectItem>
                                <SelectItem value="pdf">PDF</SelectItem>
                                <SelectItem value="excel">Excel</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button onClick={loadFiles} variant="outline" size="sm">
                            검색
                        </Button>
                    </div>
                    <DataTable
                        columns={columns}
                        data={files}
                        emptyMessage={loading ? '로딩 중...' : '파일이 없습니다'}
                    />
                </CardContent>
            </Card>
            {previewFile && (
                <FilePreview
                    open={!!previewFile}
                    onOpenChange={() => setPreviewFile(null)}
                    storagePath={previewFile.storage_path}
                    fileName={previewFile.file_name}
                    mimeType={previewFile.mime_type}
                />
            )}
        </div>
    );
}
