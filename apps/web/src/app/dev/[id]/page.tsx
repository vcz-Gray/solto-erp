'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import {
    getDevelopmentRecord,
    getColorComments,
    updateDevelopmentRecord,
} from '@/actions/development';
import type { DevelopmentRecord, ColorComment, DevStatus } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';

const STATUS_LABELS: Record<DevStatus, string> = {
    DEVELOPING: '개발중',
    SAMPLE: '샘플',
    CONFIRM_PENDING: '컨펌대기',
    CONFIRMED: '컨펌완료',
    PRODUCTION: '양산',
};

const STATUS_COLORS: Record<DevStatus, string> = {
    DEVELOPING: 'bg-blue-100 text-blue-700',
    SAMPLE: 'bg-yellow-100 text-yellow-700',
    CONFIRM_PENDING: 'bg-orange-100 text-orange-700',
    CONFIRMED: 'bg-green-100 text-green-700',
    PRODUCTION: 'bg-purple-100 text-purple-700',
};

const COMMENT_TYPE_LABELS: Record<string, string> = {
    APPROVE: '승인',
    REJECT: '반려',
    REVISE: '수정요청',
};

export default function DevDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [record, setRecord] = useState<DevelopmentRecord | null>(null);
    const [comments, setComments] = useState<ColorComment[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, [id]);

    async function loadData() {
        setLoading(true);
        const [rec, cmts] = await Promise.all([getDevelopmentRecord(id), getColorComments(id)]);
        setRecord(rec);
        setComments(cmts as ColorComment[]);
        setLoading(false);
    }

    async function handleStatusChange(status: string) {
        if (!record) return;
        await updateDevelopmentRecord(record.id, { dev_status: status });
        await loadData();
    }

    if (loading) return <div className="p-4 text-sm text-gray-500">로딩 중...</div>;
    if (!record) return <div className="p-4 text-sm text-gray-500">레코드를 찾을 수 없습니다</div>;

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={() => router.push('/dev')}>
                        ← 목록
                    </Button>
                    <h1 className="text-lg font-semibold">{record.item_name || '(이름 없음)'}</h1>
                    <Badge variant="outline" className={STATUS_COLORS[record.dev_status]}>
                        {STATUS_LABELS[record.dev_status]}
                    </Badge>
                </div>
                <Select value={record.dev_status} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-32">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                            <SelectItem key={k} value={k}>
                                {v}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* 기본 정보 */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">기본 정보</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-xs md:grid-cols-4">
                        <div>
                            <span className="text-gray-500">브랜드</span>
                            <p className="font-medium">{record.brand}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">T코드</span>
                            <p className="font-medium">{record.t_code || '-'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">P코드</span>
                            <p className="font-medium">{record.p_code || '-'}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">디자인코드</span>
                            <p className="font-medium">{record.design_code || '-'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* 테스트 결과 */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">테스트 결과</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                            <span className="text-gray-500">물성 테스트</span>
                            <p
                                className={`font-medium ${record.test_physical === 'PASS' ? 'text-green-600' : record.test_physical === 'FAIL' ? 'text-red-600' : 'text-gray-400'}`}
                            >
                                {record.test_physical || 'PENDING'}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-500">화학 테스트</span>
                            <p
                                className={`font-medium ${record.test_chemical === 'PASS' ? 'text-green-600' : record.test_chemical === 'FAIL' ? 'text-red-600' : 'text-gray-400'}`}
                            >
                                {record.test_chemical || 'PENDING'}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* FDS 데이터 */}
            {record.fds_data && Object.keys(record.fds_data).length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">FDS 데이터</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <pre className="text-xs bg-gray-50 p-3 rounded overflow-auto max-h-60">
                            {JSON.stringify(record.fds_data, null, 2)}
                        </pre>
                    </CardContent>
                </Card>
            )}

            {/* 칼라 코멘트 */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">칼라 코멘트 ({comments.length})</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>유형</TableHead>
                                <TableHead>날짜</TableHead>
                                <TableHead>내용</TableHead>
                                <TableHead>확인</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {comments.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="py-4 text-center text-xs text-gray-500"
                                    >
                                        코멘트가 없습니다
                                    </TableCell>
                                </TableRow>
                            ) : (
                                comments.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell>
                                            <Badge variant="outline" className="text-[10px]">
                                                {COMMENT_TYPE_LABELS[c.comment_type] ||
                                                    c.comment_type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            {new Date(c.comment_date).toLocaleDateString('ko-KR')}
                                        </TableCell>
                                        <TableCell className="text-xs max-w-xs truncate">
                                            {c.parsed_summary || c.raw_content || '-'}
                                        </TableCell>
                                        <TableCell className="text-xs">
                                            {c.is_confirmed ? '✓' : '-'}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* 메모 */}
            {record.notes && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">메모</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-gray-700 whitespace-pre-wrap">{record.notes}</p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
