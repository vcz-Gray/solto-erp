'use client';

/**
 * PO 파싱 상세 — D09 Screen 02
 * 좌측: 원본 뷰어 / 우측: 헤더 + 라인 카드 + 액션 버튼
 * Realtime parse_progress 구독, 확정 시 confirmPoToWeekly 호출.
 */

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, RefreshCw, ArrowLeft, CheckCircle2, ScrollText } from 'lucide-react';
import { Button } from '@solto/ui';
import { PoLogPanel } from '@/components/po/log-panel';
import { useT } from '@/i18n/use-t';
import { getParseResult, retryParse, confirmPoToWeekly, type ConfirmLine } from '@/actions/po';
import { PoViewer } from '@/components/po/parse/po-viewer';
import { LineCard, type ParseLineState } from '@/components/po/parse/line-card';
import { createClient as createBrowserSupabaseClient } from '@solto/supabase/client';
import { getInboxEmailDetail } from '@/actions/email-inbox';
import { EmailPreviewWorkspace } from '@/components/po/email-preview-workspace';

interface ParseHeader {
    sp_id: string | null;
    sp_name: string | null;
    sp_confidence: number;
    po_number: string | null;
    brand: string | null;
    detected_language: string;
}

export default function PoParsePage() {
    const t = useT('po_parse');
    const params = useParams<{ po_file_id: string }>();
    const router = useRouter();
    const qc = useQueryClient();
    const poFileId = params.po_file_id;

    const [progress, setProgress] = useState<{
        stage: string;
        progress: number;
        message: string;
    } | null>(null);
    const [logOpen, setLogOpen] = useState(false);

    // 데이터 로드
    const { data: file, isLoading } = useQuery({
        queryKey: ['po-parse', poFileId],
        queryFn: async () => {
            const r = await getParseResult({ po_file_id: poFileId });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
        refetchInterval: (q) => {
            const data = q.state.data as { status: string } | undefined;
            return data && (data.status === 'PARSING' || data.status === 'PENDING') ? 2000 : false;
        },
    });

    const { data: emailDetail } = useQuery({
        queryKey: ['po-email-detail', file?.source_email_id],
        queryFn: async () => {
            if (!file?.source_email_id) return null;
            const result = await getInboxEmailDetail({ email_id: file.source_email_id });
            if (!result.success) throw new Error(result.error.message);
            return result.data;
        },
        enabled: Boolean(file?.source_email_id),
    });

    // Realtime parse_progress
    useEffect(() => {
        const sb = createBrowserSupabaseClient();
        const ch = sb
            .channel(`po_files:${poFileId}`)
            .on('broadcast', { event: 'parse_progress' }, (payload) => {
                const p = payload.payload as { stage: string; progress: number; message: string };
                setProgress(p);
                if (p.stage === 'COMPLETE' || p.stage === 'FAILED') {
                    qc.invalidateQueries({ queryKey: ['po-parse', poFileId] });
                    setTimeout(() => setProgress(null), 1500);
                }
            })
            .subscribe();
        return () => {
            void sb.removeChannel(ch);
        };
    }, [poFileId, qc]);

    // 헤더 + 라인 사용자 편집 state
    const [header, setHeader] = useState<ParseHeader | null>(null);
    const [lines, setLines] = useState<ParseLineState[]>([]);

    useEffect(() => {
        if (!file) return;
        const result = file.parse_result as {
            header?: ParseHeader;
            lines?: Array<Omit<ParseLineState, 'user_confirmed' | 'register_alias'>>;
        } | null;
        if (result?.header) {
            setHeader({
                ...result.header,
                sp_id: result.header.sp_id ?? file.sp_id ?? null,
                po_number: result.header.po_number ?? null,
                sp_name: result.header.sp_name ?? null,
                brand: result.header.brand ?? file.brand ?? null,
            });
        } else {
            setHeader({
                sp_id: file.sp_id,
                sp_name: null,
                sp_confidence: 0,
                po_number: null,
                brand: file.brand,
                detected_language: 'en',
            });
        }
        if (result?.lines) {
            setLines(
                result.lines.map((l) => ({
                    ...l,
                    raw_currency: (l as { raw_currency?: string | null }).raw_currency ?? null,
                    selected_price_list_item_id: null,
                    selected_price: null,
                    selected_currency: null,
                    selected_price_source: null,
                    user_confirmed: false,
                    register_alias: false,
                })),
            );
        } else {
            setLines([]);
        }
    }, [file]);

    const retryMutation = useMutation({
        mutationFn: async () => {
            const r = await retryParse({ po_file_id: poFileId });
            if (!r.success) throw new Error(r.error.message);
        },
        onSuccess: () => {
            toast.success(t('retry_started', 'Re-analyzing...'));
            qc.invalidateQueries({ queryKey: ['po-parse', poFileId] });
        },
        onError: (e: Error) => toast.error(e.message),
    });

    const confirmMutation = useMutation({
        mutationFn: async () => {
            if (!header || (!header.sp_id && !header.sp_name?.trim()) || !header.po_number || !header.brand) {
                throw new Error(t('missing_header', 'Header (SP / PO# / brand) is incomplete.'));
            }
            const valid = lines.filter(
                (l) =>
                    l.matched_item_id &&
                    l.matched_color_id &&
                    (l.raw_qty ?? 0) > 0 &&
                    l.selected_price_list_item_id,
            );
            if (valid.length === 0) {
                throw new Error(
                    t(
                        'no_valid_lines',
                        '확정 가능한 라인이 없습니다. (아이템/컬러/수량/master 단가 모두 필요)',
                    ),
                );
            }
            const payload: ConfirmLine[] = valid.map((l) => ({
                line_number: l.line_number,
                item_id: l.matched_item_id!,
                color_id: l.matched_color_id,
                qty: l.raw_qty!,
                price_list_item_id: l.selected_price_list_item_id!,
                raw_unit_price: l.raw_unit_price ?? null,
                raw_currency: l.raw_currency ?? null,
                division: l.extracted_division ?? null,
                register_alias: l.register_alias,
                raw_description: l.raw_description,
            }));
            const r = await confirmPoToWeekly({
                po_file_id: poFileId,
                sp_id: header.sp_id,
                sp_name: header.sp_name,
                brand: header.brand,
                po_number: header.po_number,
                lines: payload,
            });
            if (!r.success) throw new Error(r.error.message);
            return r.data;
        },
        onSuccess: (data) => {
            toast.success(t('confirmed', `Created ${data.created_orders.length} order(s).`));
            router.push('/weekly');
        },
        onError: (e: Error) => toast.error(e.message),
    });

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin" />
            </div>
        );
    }

    if (!file) {
        return (
            <div className="p-6 text-center text-muted-foreground">
                {t('not_found', 'PO file not found.')}
                <div className="mt-4 flex justify-center">
                    <Button variant="secondary" onClick={() => router.push('/po')}>
                        {t('back_to_po', 'Back to PO list')}
                    </Button>
                </div>
            </div>
        );
    }

    const isParsing = file.status === 'PARSING' || file.status === 'PENDING';
    const isFailed = file.status === 'FAILED';
    const isConfirmed = file.status === 'CONFIRMED';

    return (
        <div className="grid h-[calc(100dvh-3rem)] max-h-[calc(100dvh-3rem)] min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
            {/* 헤더 바 */}
            <div className="z-20 flex min-h-14 shrink-0 items-center justify-between border-b bg-background p-3 shadow-sm overflow-x-hidden">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" onClick={() => router.push('/po')}>
                        <ArrowLeft /> {t('back', 'Back')}
                    </Button>
                    <h1 className="text-lg font-semibold ml-2 whitespace-nowrap">
                        {header?.sp_name ?? '—'}
                        <span className="text-muted-foreground font-mono ml-2 text-sm">
                            {header?.po_number ?? ''}
                        </span>
                    </h1>
                </div>
                <div className="flex items-center gap-2 overflow-x-hidden">
                    {isParsing && (
                        <span className="text-xs inline-flex items-center gap-1 text-info">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {progress?.message ?? t('parsing', 'Analyzing...')}
                            {progress && ` ${progress.progress}%`}
                        </span>
                    )}
                    {isFailed && (
                        <span className="text-xs text-danger whitespace-nowrap line-clamp-1">
                            ⚠️ {file.error_message ?? t('failed', 'Failed')}
                        </span>
                    )}
                    {isConfirmed && (
                        <span className="text-xs text-success inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />{' '}
                            {t('already_confirmed', 'Already reflected to weekly')}
                        </span>
                    )}
                    <Button
                        variant="secondary"
                        onClick={() => setLogOpen(true)}
                        title={t('view_logs', 'View processing log')}
                    >
                        <ScrollText /> {t('logs', 'Logs')}
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => retryMutation.mutate()}
                        disabled={retryMutation.isPending || isParsing}
                    >
                        <RefreshCw /> {t('reparse', 'Re-analyze')}
                    </Button>
                    <Button
                        onClick={() => confirmMutation.mutate()}
                        disabled={
                            confirmMutation.isPending ||
                            isParsing ||
                            isConfirmed ||
                            lines.length === 0
                        }
                    >
                        {confirmMutation.isPending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                        {t('confirm_to_weekly', 'Confirm → Weekly')}
                    </Button>
                </div>
            </div>

            {/* 본문 — 미리보기 + 파싱 결과 */}
            <div className="grid min-h-0 grid-cols-[minmax(0,1.2fr)_minmax(420px,1fr)] overflow-hidden">
                <div className="min-h-0 overflow-hidden border-r">
                    {emailDetail ? (
                        <EmailPreviewWorkspace email={emailDetail} activeAttachmentId={file.source_attachment_id ?? null} />
                    ) : (
                        <PoViewer
                            storagePath={file.storage_path}
                            format={file.file_format}
                            filename={file.original_filename}
                        />
                    )}
                </div>

                <div className="min-h-0 overflow-y-auto p-4 space-y-4">
                    {/* 헤더 정보 */}
                    <div className="card-elevated p-3">
                        <h3 className="text-sm font-semibold mb-2">{t('header_info', 'Header')}</h3>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                            <div>
                                <label className="text-xs text-muted-foreground">
                                    {t('field_sp', 'SP')}
                                </label>
                                <input
                                    type="text"
                                    value={header?.sp_name ?? ''}
                                    onChange={(e) =>
                                        setHeader((h) =>
                                            h
                                                ? {
                                                      ...h,
                                                      sp_name: e.target.value || null,
                                                      sp_id: null,
                                                      sp_confidence: 0,
                                                  }
                                                : h,
                                        )
                                    }
                                    className="erp-select w-full text-xs font-medium"
                                    placeholder={t('field_sp_placeholder', 'Customer / SP')}
                                />
                                <p className="mt-1 min-h-4 text-xs font-mono text-muted-foreground">
                                    {header?.sp_id && (
                                        <span>{header.sp_id}</span>
                                    )}
                                </p>
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground">
                                    {t('field_po', 'PO #')}
                                </label>
                                <input
                                    type="text"
                                    value={header?.po_number ?? ''}
                                    onChange={(e) =>
                                        setHeader((h) =>
                                            h ? { ...h, po_number: e.target.value } : h,
                                        )
                                    }
                                    className="erp-select w-full font-mono text-xs"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground">
                                    {t('field_brand', 'Brand')}
                                </label>
                                <select
                                    value={header?.brand ?? ''}
                                    onChange={(e) =>
                                        setHeader((h) =>
                                            h ? { ...h, brand: e.target.value || null } : h,
                                        )
                                    }
                                    className="erp-select w-full text-xs"
                                >
                                    <option value="">—</option>
                                    <option value="MK">MK</option>
                                    <option value="COACH">COACH</option>
                                    <option value="KS">KS</option>
                                    <option value="DOMESTIC">DOMESTIC</option>
                                </select>
                            </div>
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                            {t('confidence', 'Confidence')}:{' '}
                            {file.parse_confidence != null
                                ? `${(Number(file.parse_confidence) * 100).toFixed(0)}%`
                                : '—'}
                        </div>
                    </div>

                    {/* 라인 */}
                    <div>
                        <h3 className="text-sm font-semibold mb-2">
                            {t('lines', 'Line items')} ({lines.length})
                        </h3>
                        <div className="space-y-2">
                            {lines.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-8 text-center">
                                    {isParsing
                                        ? t(
                                              'parsing_lines',
                                              'Lines will appear after analysis completes.',
                                          )
                                        : t('no_lines', 'No lines analyzed.')}
                                </p>
                            ) : (
                                lines.map((line, idx) => (
                                    <LineCard
                                        key={idx}
                                        line={line}
                                        spId={header?.sp_id ?? null}
                                        onChange={(next) =>
                                            setLines((prev) =>
                                                prev.map((l, i) => (i === idx ? next : l)),
                                            )
                                        }
                                    />
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <PoLogPanel
                open={logOpen}
                onClose={() => setLogOpen(false)}
                poFileId={poFileId}
                filename={file.original_filename}
            />
        </div>
    );
}
