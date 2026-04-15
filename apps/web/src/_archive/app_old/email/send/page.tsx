'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Textarea,
    Badge,
} from '@solto/ui';
import { Send, Paperclip, Loader2 } from 'lucide-react';

export default function EmailSendPage() {
    const [to, setTo] = useState('');
    const [cc, setCc] = useState('');
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [sending, setSending] = useState(false);
    const [attachments, setAttachments] = useState<File[]>([]);

    const handleSend = async () => {
        if (!to || !subject) {
            toast.error('수신자와 제목을 입력하세요');
            return;
        }
        setSending(true);
        try {
            const supabase = createClient();
            const { data, error } = await supabase.functions.invoke('notification-email', {
                body: {
                    to: to.split(',').map((e) => e.trim()),
                    cc: cc ? cc.split(',').map((e) => e.trim()) : [],
                    subject,
                    body,
                    source: 'ERP_MANUAL',
                },
            });
            if (error) throw error;

            // Log to email_logs
            await supabase.from('email_logs').insert({
                direction: 'OUTBOUND',
                from_address: 'erp@solto.co.kr',
                to_address: to,
                subject,
                body_text: body,
                category: 'MANUAL',
                status: 'SENT',
                sent_at: new Date().toISOString(),
            });

            toast.success('이메일이 발송되었습니다');
            setTo('');
            setCc('');
            setSubject('');
            setBody('');
        } catch {
            toast.error('이메일 발송에 실패했습니다');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="p-6 max-w-2xl mx-auto space-y-6">
            <h1 className="text-2xl font-semibold">이메일 발송</h1>

            <Card>
                <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">
                            수신자 (쉼표로 구분)
                        </label>
                        <Input
                            placeholder="recipient@example.com"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">CC (선택)</label>
                        <Input
                            placeholder="cc@example.com"
                            value={cc}
                            onChange={(e) => setCc(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">제목</label>
                        <Input
                            placeholder="이메일 제목"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs text-muted-foreground">본문</label>
                        <Textarea
                            placeholder="이메일 내용을 입력하세요..."
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={8}
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => document.getElementById('email-attach')?.click()}
                        >
                            <Paperclip className="size-4 mr-1" />
                            첨부파일
                        </Button>
                        <input
                            id="email-attach"
                            type="file"
                            multiple
                            className="hidden"
                            onChange={(e) => setAttachments(Array.from(e.target.files || []))}
                        />
                        <Button onClick={handleSend} disabled={sending || !to || !subject}>
                            {sending ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    발송 중...
                                </>
                            ) : (
                                <>
                                    <Send className="size-4 mr-2" />
                                    발송
                                </>
                            )}
                        </Button>
                    </div>
                    {attachments.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                            {attachments.map((f, i) => (
                                <Badge key={i} variant="secondary">
                                    {f.name}
                                </Badge>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
