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

interface PoGroupSummary {
    po_number: string;
    sp_id: string | null;
    sp_name: string | null;
    sp_confidence: number;
    brand: string | null;
    line_count: number;
    line_indices: number[];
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

    // 멀티 PO 지원 — pos[] 그룹 요약 + 그룹별 헤더 + flat lines (per-line po_number)
    const [pos, setPos] = useState<PoGroupSummary[]>([]);
    const [groupHeaders, setGroupHeaders] = useState<Record<string, ParseHeader>>({});
    const [confirmedGroups, setConfirmedGroups] = useState<Set<string>>(new Set());
    const [activePo, setActivePo] = useState<string | null>(null);
    const [lines, setLines] = useState<ParseLineState[]>([]);
    /** PO 헤더 통합 서차지 사유 — 같은 PO 내 모든 라인에 동일 적용 (INT-011 §4.9) */
    const [surchargeRemark, setSurchargeRemark] = useState<string>('');

    // 현재 활성 그룹의 헤더 + 라인 (UI 단일 PO 호환용)
    const header = activePo ? groupHeaders[activePo] ?? null : null;
    const filteredLines = activePo
        ? lines.filter((l) => (l.po_number ?? null) === activePo)
        : lines;

    const setHeader = (updater: ParseHeader | null | ((prev: ParseHeader | null) => ParseHeader | null)) => {
        if (!activePo) return;
        setGroupHeaders((map) => {
            const prev = map[activePo] ?? null;
            const next = typeof updater === 'function' ? (updater as (p: ParseHeader | null) => ParseHeader | null)(prev) : updater;
            if (next == null) return map;
            return { ...map, [activePo]: next };
        });
    };

    useEffect(() => {
        if (!file) return;
        const result = file.parse_result as {
            header?: ParseHeader;
            lines?: Array<Omit<ParseLineState, 'user_confirmed' | 'register_alias'>>;
            pos?: PoGroupSummary[];
        } | null;

        // 라인 초기화 — flat, per-line po_number 보존
        const rawLines = result?.lines ?? [];
        const nextLines: ParseLineState[] = rawLines.map((l) => ({
            ...l,
            po_number: (l as { po_number?: string | null }).po_number ?? null,
            raw_currency: (l as { raw_currency?: string | null }).raw_currency ?? null,
            selected_price_list_item_id: null,
            master_price: null,
            selected_currency: null,
            selected_price_source: null,
            base_override: null,
            surcharge: 0,
            surcharge_note: null,
            user_confirmed: false,
            register_alias: false,
        }));
        setLines(nextLines);

        // pos[] — 파서가 만든 그룹 요약. 비어있으면 라인의 po_number 기준으로 즉시 빌드
        let posList: PoGroupSummary[] = result?.pos ?? [];
        if (posList.length === 0) {
            const m = new Map<string, number[]>();
            nextLines.forEach((l, i) => {
                const k = l.po_number ?? result?.header?.po_number ?? '';
                if (!k) return;
                if (!m.has(k)) m.set(k, []);
                m.get(k)!.push(i);
            });
            posList = Array.from(m.entries()).map(([po_number, line_indices]) => ({
                po_number,
                sp_id: result?.header?.sp_id ?? file.sp_id ?? null,
                sp_name: result?.header?.sp_name ?? null,
                sp_confidence: result?.header?.sp_confidence ?? 0,
                brand: result?.header?.brand ?? file.brand ?? null,
                line_count: line_indices.length,
                line_indices,
            }));
        }
        // pos 가 여전히 비었으면 (라인도 없는 케이스) — 단일 빈 그룹 fallback
        if (posList.length === 0) {
            posList = [{
                po_number: result?.header?.po_number ?? '',
                sp_id: result?.header?.sp_id ?? file.sp_id ?? null,
                sp_name: result?.header?.sp_name ?? null,
                sp_confidence: result?.header?.sp_confidence ?? 0,
                brand: result?.header?.brand ?? file.brand ?? null,
                line_count: 0,
                line_indices: [],
            }];
        }
        setPos(posList);

        // 그룹별 헤더 빌드 (브랜드/SP 는 파서가 그룹별로 추정한 값, 없으면 file 메타)
        const hdrs: Record<string, ParseHeader> = {};
        for (const p of posList) {
            hdrs[p.po_number] = {
                sp_id: p.sp_id,
                sp_name: p.sp_name,
                sp_confidence: p.sp_confidence,
                po_number: p.po_number || null,
                brand: p.brand,
                detected_language: result?.header?.detected_language ?? 'en',
            };
        }
        setGroupHeaders(hdrs);

        // 활성 PO — 이전 선택 유지하되, 없으면 첫 그룹
        setActivePo((cur) => (cur && hdrs[cur] ? cur : posList[0]?.po_number ?? null));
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

    // 그룹별 라인 묶음 추출 헬퍼
    function linesOfGroup(po_number: string): ParseLineState[] {
        return lines.filter((l) => (l.po_number ?? null) === po_number);
    }

    function buildPayloadForGroup(po_number: string): { hdr: ParseHeader; payload: ConfirmLine[] } {
        const hdr = groupHeaders[po_number];
        if (!hdr || (!hdr.sp_id && !hdr.sp_name?.trim()) || !hdr.po_number || !hdr.brand) {
            throw new Error(t('missing_header_for_po', 'PO {po}: SP / PO# / brand missing', { po: po_number }));
        }
        const valid = linesOfGroup(po_number).filter((l) => {
            const effectiveBase = l.base_override != null ? l.base_override : l.master_price;
            return (
                l.matched_item_id &&
                l.matched_color_id &&
                (l.raw_qty ?? 0) > 0 &&
                effectiveBase != null // 마스터 매칭 또는 override 둘 중 하나는 필수
            );
        });
        if (valid.length === 0) {
            throw new Error(
                t('no_valid_lines_for_po', 'PO {po}: no valid lines (item / color / qty / base price all required)', { po: po_number }),
            );
        }
        const payload: ConfirmLine[] = valid.map((l) => {
            const effectiveBase = (l.base_override != null ? l.base_override : l.master_price)!;
            const isOverride = l.base_override != null && l.master_price != null && l.base_override !== l.master_price;
            return {
                line_number: l.line_number,
                item_id: l.matched_item_id!,
                color_id: l.matched_color_id,
                qty: l.raw_qty!,
                price_list_item_id: l.selected_price_list_item_id,
                base_price: effectiveBase,
                base_price_override: isOverride,
                surcharge: l.surcharge ?? 0,
                surcharge_note: l.surcharge_note ?? null,
                raw_unit_price: l.raw_unit_price ?? null,
                raw_currency: l.raw_currency ?? null,
                division: l.extracted_division ?? null,
                register_alias: l.register_alias,
                raw_description: l.raw_description,
            };
        });
        return { hdr, payload };
    }

    // 단일 그룹 확정 (현재 활성 PO)
    const confirmMutation = useMutation({
        mutationFn: async () => {
            if (!activePo) throw new Error(t('no_active_po', 'No active PO selected'));
            const { hdr, payload } = buildPayloadForGroup(activePo);
            const r = await confirmPoToWeekly({
                po_file_id: poFileId,
                sp_id: hdr.sp_id,
                sp_name: hdr.sp_name,
                brand: hdr.brand!,
                po_number: hdr.po_number!,
                lines: payload,
                surcharge_remark: surchargeRemark.trim() || undefined,
            });
            if (!r.success) throw new Error(r.error.message);
            return { po_number: activePo, data: r.data };
        },
        onSuccess: ({ po_number, data }) => {
            setConfirmedGroups((s) => new Set([...s, po_number]));
            toast.success(t('confirmed_one', 'PO {po}: {n} orders → Weekly', { po: po_number, n: data.created_orders.length }));
            // 멀티 PO 면 머무르고 다음 그룹으로 이동, 단일이면 /weekly 로
            if (pos.length <= 1) router.push('/weekly');
            else {
                const next = pos.find((p) => !confirmedGroups.has(p.po_number) && p.po_number !== po_number);
                if (next) setActivePo(next.po_number);
            }
        },
        onError: (e: Error) => toast.error(e.message),
    });

    // 멀티 PO — 모든 그룹 일괄 확정
    const confirmAllMutation = useMutation({
        mutationFn: async () => {
            const results: { po_number: string; created: number }[] = []
            const errors: { po_number: string; message: string }[] = []
            for (const p of pos) {
                if (confirmedGroups.has(p.po_number)) continue
                try {
                    const { hdr, payload } = buildPayloadForGroup(p.po_number);
                    const r = await confirmPoToWeekly({
                        po_file_id: poFileId,
                        sp_id: hdr.sp_id,
                        sp_name: hdr.sp_name,
                        brand: hdr.brand!,
                        po_number: hdr.po_number!,
                        lines: payload,
                        surcharge_remark: surchargeRemark.trim() || undefined,
                    });
                    if (!r.success) throw new Error(r.error.message);
                    results.push({ po_number: p.po_number, created: r.data.created_orders.length });
                    setConfirmedGroups((s) => new Set([...s, p.po_number]));
                } catch (e) {
                    errors.push({ po_number: p.po_number, message: e instanceof Error ? e.message : String(e) });
                }
            }
            return { results, errors };
        },
        onSuccess: ({ results, errors }) => {
            const total = results.reduce((s, r) => s + r.created, 0);
            if (results.length > 0) toast.success(t('confirmed_many', '{posCount} POs, {n} orders → Weekly', { posCount: results.length, n: total }));
            if (errors.length > 0) toast.error(t('partial_fail', '{n} POs failed', { n: errors.length }));
            if (errors.length === 0 && results.length > 0) router.push('/weekly');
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
        <div className="grid h-[calc(100dvh-3rem)] max-h-[calc(100dvh-3rem)] min-h-0 grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden">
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
                    {pos.length > 1 && (
                        <Button
                            variant="secondary"
                            onClick={() => confirmAllMutation.mutate()}
                            disabled={confirmAllMutation.isPending || isParsing || isConfirmed || pos.every((p) => confirmedGroups.has(p.po_number))}
                            title={t('confirm_all_tooltip', 'Confirm every PO group in this file')}
                        >
                            {confirmAllMutation.isPending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                            {t('confirm_all', 'Confirm All ({n})', { n: pos.filter((p) => !confirmedGroups.has(p.po_number)).length })}
                        </Button>
                    )}
                    <Button
                        onClick={() => confirmMutation.mutate()}
                        disabled={
                            confirmMutation.isPending ||
                            isParsing ||
                            isConfirmed ||
                            !activePo ||
                            confirmedGroups.has(activePo) ||
                            filteredLines.length === 0
                        }
                    >
                        {confirmMutation.isPending ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                        {pos.length > 1
                            ? t('confirm_this_po', 'Confirm this PO')
                            : t('confirm_to_weekly', 'Confirm → Weekly')}
                    </Button>
                </div>
            </div>

            {/* 멀티 PO 탭 — 한 파일에 여러 PO 가 있을 때만 표시 */}
            {pos.length > 1 && (
                <div className="z-10 flex items-center gap-1 border-b bg-muted/30 px-3 py-2 overflow-x-auto">
                    <span className="text-xs text-muted-foreground mr-2 whitespace-nowrap">
                        {t('multi_po_label', '{n} POs in file', { n: pos.length })}
                    </span>
                    {pos.map((p) => {
                        const isActive = activePo === p.po_number;
                        const done = confirmedGroups.has(p.po_number);
                        return (
                            <button
                                key={p.po_number}
                                type="button"
                                onClick={() => setActivePo(p.po_number)}
                                className={`text-xs px-2.5 py-1 rounded-md font-mono whitespace-nowrap inline-flex items-center gap-1 ${
                                    isActive
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-background hover:bg-muted text-foreground'
                                } ${done ? 'opacity-60' : ''}`}
                                title={`${p.po_number} — ${p.line_count} lines${done ? ' (confirmed)' : ''}`}
                            >
                                {done && <CheckCircle2 className="h-3 w-3" />}
                                <span>{p.po_number}</span>
                                <span className={isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}>({p.line_count})</span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* 본문 — 좌(미리보기/이메일) + 우(파싱 결과) */}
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
                        {/* INT-011 §4.9 — Surcharge 사유 통합 메모 (PO 레벨) */}
                        <div className="mt-2">
                            <label className="text-xs text-muted-foreground">
                                {t('surcharge_remark', 'Surcharge 사유 (PO 전체)')}
                            </label>
                            <input
                                type="text"
                                value={surchargeRemark}
                                onChange={(e) => setSurchargeRemark(e.target.value)}
                                placeholder={t('surcharge_remark_placeholder', 'ML +$0.50, CIF China +$0.30 등')}
                                className="erp-select w-full text-xs mt-1"
                            />
                        </div>
                    </div>

                    {/* 라인 — 멀티 PO 면 활성 그룹의 라인만 */}
                    <div>
                        <h3 className="text-sm font-semibold mb-2">
                            {t('lines', 'Line items')} ({filteredLines.length}
                            {pos.length > 1 ? ` / ${lines.length}` : ''})
                        </h3>
                        <div className="space-y-2">
                            {filteredLines.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-8 text-center">
                                    {isParsing
                                        ? t(
                                              'parsing_lines',
                                              'Lines will appear after analysis completes.',
                                          )
                                        : t('no_lines', 'No lines analyzed.')}
                                </p>
                            ) : (
                                filteredLines.map((line) => (
                                    <LineCard
                                        key={`${line.po_number ?? ''}-${line.line_number}`}
                                        line={line}
                                        spId={header?.sp_id ?? null}
                                        onChange={(next) =>
                                            setLines((prev) =>
                                                prev.map((l) => (l === line ? next : l)),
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
