'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { getPIDocument, confirmAndSendPI, resendPI } from '@/actions/pi';
import type { PIDocumentDetail } from '@solto/shared';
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
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@solto/ui';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PIPdfButton } from '@/components/pdf/pi-pdf-button';

const STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    DRAFT: { label: '초안', variant: 'secondary' },
    CONFIRMED: { label: '확인', variant: 'outline' },
    SENT: { label: '발송완료', variant: 'default' },
    RESENT: { label: '재발송', variant: 'default' },
};

const SEND_STATUS_BADGE: Record<
    string,
    { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
    PENDING: { label: '대기', variant: 'outline' },
    SENT: { label: '발송', variant: 'default' },
    FAILED: { label: '실패', variant: 'destructive' },
    BOUNCED: { label: '반송', variant: 'destructive' },
};

export default function PIDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [pi, setPI] = useState<PIDocumentDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [showResend, setShowResend] = useState(false);

    useEffect(() => {
        loadData();
    }, [id]);

    async function loadData() {
        setLoading(true);
        const data = await getPIDocument(id);
        setPI(data);
        setLoading(false);
    }

    async function handleSend() {
        setShowConfirm(false);
        setSending(true);
        const result = await confirmAndSendPI(id);
        setSending(false);
        if (result.success) {
            toast.success('PI 발송 완료');
            loadData();
        } else {
            toast.error(result.message);
        }
    }

    async function handleResend() {
        setShowResend(false);
        setSending(true);
        const result = await resendPI(id);
        setSending(false);
        if (result.success) {
            toast.success('PI 재발송 완료');
            loadData();
        } else {
            toast.error(result.message);
        }
    }

    const fmt = (n: number) =>
        n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (loading) return <div className="p-4 text-sm text-gray-500">로딩 중...</div>;
    if (!pi) return <div className="p-4 text-sm text-gray-500">PI를 찾을 수 없습니다</div>;

    const badge = STATUS_BADGE[pi.status] ?? { label: pi.status, variant: 'secondary' as const };

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/pi/history')}>
                        ← 목록
                    </Button>
                    <h1 className="text-lg font-semibold">{pi.pi_number}</h1>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <div className="flex gap-2">
                    <PIPdfButton pi={pi} />
                    {pi.status === 'DRAFT' && (
                        <Button size="sm" disabled={sending} onClick={() => setShowConfirm(true)}>
                            {sending ? '발송 중...' : '확인 및 발송'}
                        </Button>
                    )}
                    {(pi.status === 'SENT' || pi.status === 'RESENT') && (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={sending}
                            onClick={() => setShowResend(true)}
                        >
                            재발송
                        </Button>
                    )}
                </div>
            </div>

            {/* PI 헤더 정보 */}
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm">PI 정보</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-4 gap-3 text-xs">
                        <div>
                            <span className="text-gray-500">업체:</span> {pi.supplier?.name || '-'}
                        </div>
                        <div>
                            <span className="text-gray-500">브랜드:</span> {pi.brand}
                        </div>
                        <div>
                            <span className="text-gray-500">시즌:</span> {pi.season?.code || '-'}
                        </div>
                        <div>
                            <span className="text-gray-500">형식:</span> {pi.document_format}
                        </div>
                        <div>
                            <span className="text-gray-500">라인 수:</span> {pi.total_lines}
                        </div>
                        <div>
                            <span className="text-gray-500">총 수량:</span> {fmt(pi.total_quantity)}
                        </div>
                        <div>
                            <span className="text-gray-500">총 금액:</span> ${fmt(pi.total_amount)}
                        </div>
                        <div>
                            <span className="text-gray-500">통화:</span> {pi.currency}
                        </div>
                        <div>
                            <span className="text-gray-500">결제 조건:</span>{' '}
                            {pi.payment_terms || '-'}
                        </div>
                        <div>
                            <span className="text-gray-500">수신 이메일:</span>{' '}
                            {pi.supplier?.contact_email || '미등록'}
                        </div>
                        <div>
                            <span className="text-gray-500">확인일:</span>{' '}
                            {pi.confirmed_at?.split('T')[0] || '-'}
                        </div>
                        <div>
                            <span className="text-gray-500">생성일:</span>{' '}
                            {pi.created_at?.split('T')[0]}
                        </div>
                    </div>
                    {pi.notes && <p className="mt-2 text-xs text-gray-500">메모: {pi.notes}</p>}
                </CardContent>
            </Card>

            <Tabs defaultValue="lines">
                <TabsList>
                    <TabsTrigger value="lines">오더 라인 ({pi.lines.length})</TabsTrigger>
                    <TabsTrigger value="logs">발송 로그 ({pi.send_logs.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="lines">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>No.</TableHead>
                                        <TableHead>PO번호</TableHead>
                                        <TableHead>제품명</TableHead>
                                        <TableHead>칼라</TableHead>
                                        <TableHead className="text-right">수량</TableHead>
                                        <TableHead>단위</TableHead>
                                        <TableHead className="text-right">단가</TableHead>
                                        <TableHead className="text-right">합계</TableHead>
                                        <TableHead>납기일</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pi.lines.map((line) => (
                                        <TableRow key={line.id}>
                                            <TableCell className="text-xs">
                                                {line.line_number}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {line.po_number || '-'}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {line.product_name || '-'}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {line.color_name || '-'}
                                            </TableCell>
                                            <TableCell className="text-right text-xs">
                                                {fmt(line.quantity)}
                                            </TableCell>
                                            <TableCell className="text-xs">{line.unit}</TableCell>
                                            <TableCell className="text-right text-xs">
                                                ${line.unit_price?.toFixed(4) || '-'}
                                            </TableCell>
                                            <TableCell className="text-right text-xs">
                                                ${line.line_total ? fmt(line.line_total) : '-'}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {line.delivery_date || '-'}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="logs">
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>수신자</TableHead>
                                        <TableHead>제목</TableHead>
                                        <TableHead>상태</TableHead>
                                        <TableHead>발송 시각</TableHead>
                                        <TableHead>오류</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {pi.send_logs.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="py-4 text-center text-xs text-gray-500"
                                            >
                                                발송 로그가 없습니다
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pi.send_logs.map((log) => {
                                            const sb = SEND_STATUS_BADGE[log.send_status] ?? {
                                                label: log.send_status,
                                                variant: 'outline' as const,
                                            };
                                            return (
                                                <TableRow key={log.id}>
                                                    <TableCell className="text-xs">
                                                        {log.recipient_email || '-'}
                                                    </TableCell>
                                                    <TableCell className="text-xs max-w-[200px] truncate">
                                                        {log.email_subject || '-'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={sb.variant}
                                                            className="text-xs"
                                                        >
                                                            {sb.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-xs">
                                                        {log.sent_at
                                                            ? new Date(log.sent_at).toLocaleString(
                                                                  'ko-KR',
                                                              )
                                                            : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-xs text-red-500">
                                                        {log.error_message || ''}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <ConfirmDialog
                open={showConfirm}
                onOpenChange={setShowConfirm}
                title="PI 발송 확인"
                description={`${pi.pi_number}을(를) ${pi.supplier?.contact_email || ''}로 발송하시겠습니까?`}
                onConfirm={handleSend}
            />
            <ConfirmDialog
                open={showResend}
                onOpenChange={setShowResend}
                title="PI 재발송 확인"
                description={`${pi.pi_number}을(를) 재발송하시겠습니까?`}
                onConfirm={handleResend}
            />
        </div>
    );
}
