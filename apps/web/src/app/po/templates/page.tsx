'use client';

import { useEffect, useState } from 'react';
import { getParseTemplates, toggleTemplateActive } from '@/actions/po-templates';
import type { POParseTemplate } from '@solto/shared';
import { Badge, Button, VirtualDataTable, Skeleton } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

export default function TemplatesPage() {
    const [templates, setTemplates] = useState<POParseTemplate[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        const data = await getParseTemplates();
        setTemplates(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleToggle = async (id: string) => {
        const result = await toggleTemplateActive(id);
        if (result.success) {
            toast.success('상태가 변경되었습니다');
            fetchData();
        } else {
            toast.error(result.message);
        }
    };

    const columns: ColumnDef<POParseTemplate>[] = [
        { accessorKey: 'template_name', header: '템플릿명' },
        {
            accessorKey: 'file_format',
            header: '파일 형식',
            cell: ({ row }) => <Badge variant="outline">{row.original.file_format}</Badge>,
        },
        { accessorKey: 'header_row', header: '헤더 행' },
        { accessorKey: 'data_start_row', header: '데이터 시작 행' },
        { accessorKey: 'version', header: '버전', cell: ({ row }) => `v${row.original.version}` },
        {
            accessorKey: 'is_active',
            header: '상태',
            cell: ({ row }) => (
                <Badge
                    className={
                        row.original.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-500'
                    }
                >
                    {row.original.is_active ? '활성' : '비활성'}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <Button size="sm" variant="ghost" onClick={() => handleToggle(row.original.id)}>
                    {row.original.is_active ? '비활성화' : '활성화'}
                </Button>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">파싱 템플릿 관리</h1>
                <Button size="sm" disabled>
                    템플릿 추가
                </Button>
            </div>

            {loading ? (
                <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                    ))}
                </div>
            ) : templates.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-500">
                    등록된 파싱 템플릿이 없습니다.
                </div>
            ) : (
                <div className="flex-1 min-h-0">
                    <VirtualDataTable data={templates} columns={columns} />
                </div>
            )}
        </div>
    );
}
