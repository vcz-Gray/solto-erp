'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Switch,
    Label,
} from '@solto/ui';
import { Send, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { getPIDocument, sendPIViaGmail, getPIExcelData } from '@/actions/pi';

type SendFormat = 'PDF' | 'EXCEL' | 'BOTH';

export default function PISendPage() {
    const searchParams = useSearchParams();
    const piId = searchParams.get('id');
    const [piDoc, setPiDoc] = useState<Awaited<ReturnType<typeof getPIDocument>>>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [format, setFormat] = useState<SendFormat>('PDF');
    const [showConfirm, setShowConfirm] = useState(false);
    const [includeCC, setIncludeCC] = useState(false);
    const [ccEmail, setCcEmail] = useState('');

    useEffect(() => {
        if (!piId) return;
        getPIDocument(piId).then((doc) => {
            setPiDoc(doc);
            setLoading(false);
        });
    }, [piId]);

    const handleSend = async () => {
        if (!piId) return;
        setSending(true);
        try {
            const result = await sendPIViaGmail(piId, {
                format: format === 'BOTH' ? 'PDF' : format,
                cc: includeCC && ccEmail ? [ccEmail] : undefined,
            });
            if (result.success) {
                toast.success(`PI가 ${format} 형식으로 발송되었습니다`);
                setShowConfirm(false);
            } else {
                toast.error(result.message || 'PI 발송에 실패했습니다');
            }
        } catch {
            toast.error('PI 발송 중 오류가 발생했습니다');
        } finally {
            setSending(false);
        }
    };

    if (loading) {
        return (
            <div className="p-6">
                <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                        PI 정보를 불러오는 중...
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!piDoc) {
        return (
            <div className="p-6">
                <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                        PI를 찾을 수 없습니다
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">PI 발송</h1>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">PI 정보</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="text-muted-foreground">PI 번호:</span>{' '}
                            <span className="font-medium">{piDoc.pi_number}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">업체:</span>{' '}
                            <span className="font-medium">{piDoc.supplier?.name || '-'}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">라인 수:</span>{' '}
                            <span className="font-medium">{piDoc.total_lines}건</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">총 금액:</span>{' '}
                            <span className="font-medium">
                                ${piDoc.total_amount?.toLocaleString() || '0'}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">발송 옵션</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>발송 형식</Label>
                        <Select value={format} onValueChange={(v) => setFormat(v as SendFormat)}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="PDF">
                                    <div className="flex items-center gap-2">
                                        <FileText className="size-4" />
                                        PDF
                                    </div>
                                </SelectItem>
                                <SelectItem value="EXCEL">
                                    <div className="flex items-center gap-2">
                                        <FileSpreadsheet className="size-4" />
                                        Excel
                                    </div>
                                </SelectItem>
                                <SelectItem value="BOTH">
                                    <div className="flex items-center gap-2">
                                        <FileText className="size-4" />
                                        PDF + Excel 모두
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center gap-3">
                        <Switch checked={includeCC} onCheckedChange={setIncludeCC} id="cc-toggle" />
                        <Label htmlFor="cc-toggle">CC 수신자 추가</Label>
                    </div>
                    {includeCC && (
                        <input
                            type="email"
                            placeholder="CC 이메일 주소"
                            value={ccEmail}
                            onChange={(e) => setCcEmail(e.target.value)}
                            className="w-full px-3 py-2 border rounded-md text-sm"
                        />
                    )}

                    <Button className="w-full" onClick={() => setShowConfirm(true)}>
                        <Send className="size-4 mr-2" />
                        발송하기
                    </Button>
                </CardContent>
            </Card>

            <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>PI 발송 확인</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 text-sm">
                        <p>
                            PI 번호: <span className="font-medium">{piDoc.pi_number}</span>
                        </p>
                        <p>
                            업체: <span className="font-medium">{piDoc.supplier?.name}</span>
                        </p>
                        <p>
                            형식: <Badge>{format}</Badge>
                        </p>
                        {includeCC && ccEmail && <p>CC: {ccEmail}</p>}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowConfirm(false)}>
                            취소
                        </Button>
                        <Button onClick={handleSend} disabled={sending}>
                            {sending ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    발송 중...
                                </>
                            ) : (
                                '발송 확인'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
