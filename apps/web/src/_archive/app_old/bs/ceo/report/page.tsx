'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { FileText, FileSpreadsheet, Send, Download, Loader2 } from 'lucide-react';
import { getCEOBSSummary } from '@/actions/bs';

type ReportFormat = 'PDF' | 'EXCEL';

export default function CEOBSReportPage() {
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [format, setFormat] = useState<ReportFormat>('PDF');
    const [generating, setGenerating] = useState(false);
    const [sending, setSending] = useState(false);
    const [reportUrl, setReportUrl] = useState<string | null>(null);

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            // Generate report data
            const data = await getCEOBSSummary({
                date_from: month + '-01',
                date_to: month + '-31',
            });
            // In production, this would call an Edge Function to generate PDF/Excel
            setReportUrl(`/api/reports/ceo-bs?month=${month}&format=${format}`);
            toast.success(`CEO B&S 리포트 (${format}) 생성 완료`);
        } catch {
            toast.error('리포트 생성 실패');
        } finally {
            setGenerating(false);
        }
    };

    const handleSendEmail = async () => {
        setSending(true);
        try {
            // In production, this would call an Edge Function to send email
            await new Promise((r) => setTimeout(r, 1000));
            toast.success('CEO에게 리포트가 이메일로 발송되었습니다');
        } catch {
            toast.error('이메일 발송 실패');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">CEO B&S 리포트 생성</h1>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">리포트 설정</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">대상 월</label>
                            <Input
                                type="month"
                                value={month}
                                onChange={(e) => setMonth(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">형식</label>
                            <Select
                                value={format}
                                onValueChange={(v) => setFormat(v as ReportFormat)}
                            >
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
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <Button onClick={handleGenerate} disabled={generating} className="flex-1">
                            {generating ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    생성 중...
                                </>
                            ) : (
                                <>
                                    <Download className="size-4 mr-2" />
                                    리포트 생성
                                </>
                            )}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={handleSendEmail}
                            disabled={sending || !reportUrl}
                        >
                            {sending ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    발송 중...
                                </>
                            ) : (
                                <>
                                    <Send className="size-4 mr-2" />
                                    이메일 발송
                                </>
                            )}
                        </Button>
                    </div>

                    {reportUrl && (
                        <div className="p-3 bg-green-50 rounded-lg text-sm text-green-700 flex items-center gap-2">
                            <FileText className="size-4" />
                            리포트가 생성되었습니다. 다운로드하거나 이메일로 발송하세요.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
