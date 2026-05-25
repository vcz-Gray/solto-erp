'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@solto/ui';
import { Download, ExternalLink, Loader2, Mail, Paperclip } from 'lucide-react';
import {
    ensureInboxAttachmentPreview,
    getPreviewTabPreference,
    setPreviewTabPreference,
    type InboxAttachmentRow,
    type InboxEmailDetail,
} from '@/actions/email-inbox';
import { getPoFileSignedUrl } from '@/actions/po';

type PreviewTab = 'clean' | 'raw';

interface WorkspaceItem {
    id: string;
    label: string;
    subtitle: string;
    kind: 'email' | 'attachment';
    attachment?: InboxAttachmentRow;
}

function RawHtmlFrame({ html }: { html: string }) {
    return <iframe title="email-html" sandbox="allow-popups allow-popups-to-escape-sandbox" className="h-full w-full bg-white" srcDoc={html} />;
}

function TextPreview({ text }: { text: string }) {
    return <pre className="whitespace-pre-wrap break-words p-4 text-sm leading-6 text-foreground">{text}</pre>;
}

export function EmailPreviewWorkspace({
    email,
    activeAttachmentId,
}: {
    email: InboxEmailDetail;
    activeAttachmentId?: string | null;
}) {
    const qc = useQueryClient();
    const items = useMemo<WorkspaceItem[]>(() => {
        const bodyText = email.body_blocks.map((block) => block.text).join('\n') || email.body_preview || 'Email body';
        return [
            {
                id: 'email-body',
                label: email.subject || 'Email body',
                subtitle: bodyText.slice(0, 120),
                kind: 'email',
            },
            ...email.attachments.map((attachment) => ({
                id: attachment.attachment_id,
                label: attachment.filename || '(unnamed attachment)',
                subtitle: attachment.mime_type || 'attachment',
                kind: 'attachment' as const,
                attachment,
            })),
        ];
    }, [email]);

    const [selectedId, setSelectedId] = useState<string>(activeAttachmentId || 'email-body');
    useEffect(() => {
        if (activeAttachmentId && items.some((item) => item.id === activeAttachmentId)) setSelectedId(activeAttachmentId);
    }, [activeAttachmentId, items]);

    const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null;
    const attachment = selected?.attachment;

    const { data: pref } = useQuery({
        queryKey: ['po-preview-tab-preference'],
        queryFn: async () => {
            const result = await getPreviewTabPreference({});
            if (!result.success) throw new Error(result.error.message);
            return result.data.preview_tab as PreviewTab;
        },
        staleTime: 60_000,
    });
    const previewTab = pref ?? 'clean';

    const setPrefMutation = useMutation({
        mutationFn: async (tab: PreviewTab) => {
            const result = await setPreviewTabPreference({ preview_tab: tab });
            if (!result.success) throw new Error(result.error.message);
            return result.data.preview_tab as PreviewTab;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['po-preview-tab-preference'] }),
    });

    const previewMutation = useMutation({
        mutationFn: async (attachmentId: string) => {
            const result = await ensureInboxAttachmentPreview({ attachment_id: attachmentId });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['po-inbox-detail', email.email_id] });
            qc.invalidateQueries({ queryKey: ['po-email-detail', email.email_id] });
        },
    });

    useEffect(() => {
        if (
            attachment &&
            previewTab === 'clean' &&
            attachment.preview_status !== 'READY' &&
            attachment.storage_path &&
            !previewMutation.isPending
        ) {
            previewMutation.mutate(attachment.attachment_id);
        }
    }, [attachment, previewMutation, previewTab]);

    const selectedKind = selected?.kind ?? 'email';
    const rawPath = attachment?.storage_path ?? null;
    const cleanPath =
        attachment?.preview_status === 'READY'
            ? attachment.preview_storage_path || (attachment.preview_kind === 'image' ? attachment.storage_path : null)
            : null;
    const activePath = selectedKind === 'attachment' ? (previewTab === 'raw' ? rawPath : cleanPath || rawPath) : null;

    const { data: signedUrl } = useQuery({
        queryKey: ['po-preview-url', activePath],
        queryFn: async () => {
            if (!activePath) return null;
            const result = await getPoFileSignedUrl({ storage_path: activePath, expires_in: 3600 });
            if (!result.success) throw new Error(result.error.message);
            return result.data.url;
        },
        enabled: Boolean(activePath),
        staleTime: 50 * 60_000,
    });

    if (!selected) {
        return null;
    }

    return (
        <div className="grid min-h-0 grid-cols-[260px_minmax(0,1fr)] overflow-hidden rounded-lg border bg-background">
            <aside className="min-h-0 overflow-y-auto border-r bg-muted/20">
                <div className="border-b px-3 py-2 text-xs font-semibold text-muted-foreground">미리보기 소스</div>
                <div className="space-y-1 p-2">
                    {items.map((item) => {
                        const active = item.id === selectedId;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedId(item.id)}
                                className={`flex w-full items-start gap-2 rounded-md px-3 py-2 text-left text-sm ${active ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`}
                            >
                                {item.kind === 'email' ? <Mail className="mt-0.5 h-4 w-4" /> : <Paperclip className="mt-0.5 h-4 w-4" />}
                                <span className="min-w-0">
                                    <span className="block truncate font-medium">{item.label}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{item.subtitle}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </aside>

            <section className="flex min-h-0 flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b px-3 py-2">
                    <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{selected?.label}</div>
                        <div className="truncate text-xs text-muted-foreground">{selected?.subtitle}</div>
                    </div>
                    <div className="flex items-center gap-2">
                        {selectedKind === 'email' && (
                            <div className="flex rounded-md border p-0.5 text-xs">
                                {(['clean', 'raw'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        className={`rounded px-2 py-1 ${previewTab === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                                        onClick={() => setPrefMutation.mutate(tab)}
                                    >
                                        {tab === 'clean' ? '정제 보기' : '원본 HTML'}
                                    </button>
                                ))}
                            </div>
                        )}
                        {activePath && signedUrl && (
                            <>
                                <a href={signedUrl} download>
                                    <Button variant="secondary" size="sm">
                                        <Download className="h-3 w-3" /> 다운로드
                                    </Button>
                                </a>
                                <a href={signedUrl} target="_blank" rel="noopener noreferrer">
                                    <Button variant="secondary" size="sm">
                                        <ExternalLink className="h-3 w-3" /> 열기
                                    </Button>
                                </a>
                            </>
                        )}
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto bg-zinc-100">
                    {selectedKind === 'email' ? (
                        previewTab === 'raw' && email.body_html ? (
                            <RawHtmlFrame html={email.body_html} />
                        ) : email.body_sanitized_html ? (
                            <RawHtmlFrame html={email.body_sanitized_html} />
                        ) : (
                            <TextPreview text={email.body_blocks.map((block) => block.text).join('\n') || email.body_text || email.body_preview || '(empty body)'} />
                        )
                    ) : previewMutation.isPending && previewTab === 'clean' ? (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 첨부 미리보기 생성 중
                        </div>
                    ) : !signedUrl ? (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">미리보기를 불러오는 중</div>
                    ) : attachment?.preview_kind === 'image' || /image\//i.test(attachment?.mime_type || '') ? (
                        <div className="flex h-full items-start justify-center overflow-auto p-4">
                            <img src={signedUrl} alt={attachment?.filename || 'attachment'} className="max-w-full" />
                        </div>
                    ) : (previewTab === 'clean' && attachment?.preview_kind === 'html') || /\.html?(\?|$)/i.test(signedUrl) ? (
                        <iframe src={signedUrl} className="h-full w-full bg-white" title={attachment?.filename || 'attachment'} />
                    ) : attachment?.mime_type?.includes('pdf') && previewTab === 'raw' ? (
                        <iframe src={signedUrl} className="h-full w-full bg-white" title={attachment?.filename || 'attachment'} />
                    ) : (
                        <iframe src={signedUrl} className="h-full w-full bg-white" title={attachment?.filename || 'attachment'} />
                    )}
                </div>
            </section>
        </div>
    );
}
