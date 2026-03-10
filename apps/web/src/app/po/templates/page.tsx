'use client';

import { useEffect, useState } from 'react';
import { getParseTemplates, toggleTemplateActive } from '@/actions/po-templates';
import type { POParseTemplate } from '@solto/shared';
import {
    Badge,
    Button,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Skeleton,
} from '@solto/ui';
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

    return (
        <div className="space-y-4 p-4">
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
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>템플릿명</TableHead>
                            <TableHead>파일 형식</TableHead>
                            <TableHead>헤더 행</TableHead>
                            <TableHead>데이터 시작 행</TableHead>
                            <TableHead>버전</TableHead>
                            <TableHead>상태</TableHead>
                            <TableHead>액션</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {templates.map((t) => (
                            <TableRow key={t.id}>
                                <TableCell className="font-medium">{t.template_name}</TableCell>
                                <TableCell>
                                    <Badge variant="outline">{t.file_format}</Badge>
                                </TableCell>
                                <TableCell>{t.header_row}</TableCell>
                                <TableCell>{t.data_start_row}</TableCell>
                                <TableCell>v{t.version}</TableCell>
                                <TableCell>
                                    <Badge
                                        className={
                                            t.is_active
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-gray-100 text-gray-500'
                                        }
                                    >
                                        {t.is_active ? '활성' : '비활성'}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleToggle(t.id)}
                                    >
                                        {t.is_active ? '비활성화' : '활성화'}
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </div>
    );
}
