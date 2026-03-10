'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Input,
    Button,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { createClient } from '@solto/supabase/client';
import { Search, FileIcon, Download } from 'lucide-react';
import { formatDate, formatFileSize } from '@/lib/format';

interface FileResult {
    id: string;
    file_name: string;
    storage_path: string;
    file_size: number;
    mime_type: string;
    entity_type: string;
    entity_id: string;
    uploaded_at: string;
    version: number;
}

/** SPEC-02 Task 10.3-10.4: 파일 버전 관리 + 파일 검색 */
export default function FileSearchPage() {
    const [query, setQuery] = useState('');
    const [entityType, setEntityType] = useState<string>('all');
    const [fileType, setFileType] = useState<string>('all');
    const [results, setResults] = useState<FileResult[]>([]);
    const [loading, setLoading] = useState(false);

    async function handleSearch() {
        setLoading(true);
        const supabase = createClient();
        let q = supabase
            .from('file_attachments')
            .select('*')
            .is('deleted_at', null)
            .order('uploaded_at', { ascending: false })
            .limit(100);

        if (query) q = q.ilike('file_name', `%${query}%`);
        if (entityType !== 'all') q = q.eq('entity_type', entityType);
        if (fileType !== 'all') {
            const mimeMap: Record<string, string> = {
                pdf: 'application/pdf',
                excel: 'application/vnd',
                image: 'image/',
            };
            if (mimeMap[fileType]) q = q.ilike('mime_type', `${mimeMap[fileType]}%`);
        }

        const { data } = await q;
        setResults((data || []) as unknown as FileResult[]);
        setLoading(false);
    }

    async function handleDownload(file: FileResult) {
        const supabase = createClient();
        const { data } = await supabase.storage.from('solto-files').download(file.storage_path);
        if (data) {
            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = file.file_name;
            a.click();
            URL.revokeObjectURL(url);
        }
    }

    const columns: ColumnDef<FileResult>[] = [
        {
            accessorKey: 'file_name',
            header: '파일명',
            cell: ({ row }) => (
                <span className="flex items-center gap-2">
                    <FileIcon className="h-4 w-4 text-muted-foreground" />
                    {row.original.file_name}
                </span>
            ),
        },
        {
            accessorKey: 'mime_type',
            header: '유형',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.mime_type.split('/').pop()}</Badge>
            ),
        },
        {
            accessorKey: 'file_size',
            header: '크기',
            cell: ({ row }) => formatFileSize(row.original.file_size),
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
            accessorKey: 'entity_type',
            header: '엔티티',
            cell: ({ row }) => <Badge variant="secondary">{row.original.entity_type}</Badge>,
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <Button variant="ghost" size="icon" onClick={() => handleDownload(row.original)}>
                    <Download className="h-4 w-4" />
                </Button>
            ),
        },
    ];

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold">파일 검색</h1>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <Input
                            placeholder="파일명 검색..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            className="flex-1"
                        />
                        <Select value={entityType} onValueChange={setEntityType}>
                            <SelectTrigger className="w-40">
                                <SelectValue placeholder="엔티티 유형" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="purchase_order">PO</SelectItem>
                                <SelectItem value="shipment">출고</SelectItem>
                                <SelectItem value="development">개발</SelectItem>
                                <SelectItem value="design">도안</SelectItem>
                                <SelectItem value="test_result">테스트</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={fileType} onValueChange={setFileType}>
                            <SelectTrigger className="w-40">
                                <SelectValue placeholder="파일 유형" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">전체</SelectItem>
                                <SelectItem value="pdf">PDF</SelectItem>
                                <SelectItem value="excel">Excel</SelectItem>
                                <SelectItem value="image">이미지</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button onClick={handleSearch} disabled={loading}>
                            <Search className="mr-2 h-4 w-4" />
                            검색
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>검색 결과 ({results.length}건)</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={results}
                        emptyMessage="검색 결과 없음"
                        emptyDescription="검색 조건을 변경해 보세요"
                    />
                </CardContent>
            </Card>
        </div>
    );
}
