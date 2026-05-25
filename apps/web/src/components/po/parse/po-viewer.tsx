'use client';

/**
 * PO 원본 뷰어 — 좌측 패널 (PDF / Excel / 이미지)
 *
 * Excel: SheetJS `sheet_to_html`로 셀 스타일/병합 보존 + 다중 시트 탭.
 * PDF: <iframe>
 * Image: <img>
 * 공통: 새 탭 열기 + 다운로드 버튼.
 */

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPoFileSignedUrl } from '@/actions/po';
import { useT } from '@/i18n/use-t';
import { Download, ExternalLink, Loader2 } from 'lucide-react';

interface SheetHtml {
    name: string;
    html: string;
}

export function PoViewer({
    storagePath,
    format,
    filename,
}: {
    storagePath: string;
    format: string;
    filename: string;
}) {
    const t = useT('po_parse');
    const [sheets, setSheets] = useState<SheetHtml[]>([]);
    const [activeSheet, setActiveSheet] = useState<number>(0);
    const [sheetLoading, setSheetLoading] = useState(false);
    const [sheetError, setSheetError] = useState<string | null>(null);
    const [textPreview, setTextPreview] = useState<string>('');
    const [textLoading, setTextLoading] = useState(false);
    const [textError, setTextError] = useState<string | null>(null);
    const isSheet = ['XLS', 'XLSX', 'CSV'].includes(format);
    const isText = format === 'EMAIL';

    const { data: url } = useQuery({
        queryKey: ['po-file-url', storagePath],
        queryFn: async () => {
            const r = await getPoFileSignedUrl({ storage_path: storagePath, expires_in: 3600 });
            if (!r.success) throw new Error(r.error.message);
            return r.data.url;
        },
        staleTime: 50 * 60_000,
    });

    useEffect(() => {
        if (!url || !isSheet) return;
        let cancelled = false;
        setSheetLoading(true);
        setSheetError(null);
        (async () => {
            try {
                const XLSX = await import('xlsx');
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const buffer = await res.arrayBuffer();
                const wb = XLSX.read(buffer, { type: 'array', cellDates: true, cellStyles: true });
                const out: SheetHtml[] = wb.SheetNames.map((name) => {
                    const sheet = wb.Sheets[name];
                    const html = sheet
                        ? XLSX.utils.sheet_to_html(sheet, { editable: false, header: '', footer: '' })
                        : '';
                    return { name, html };
                });
                if (!cancelled) {
                    setSheets(out);
                    setActiveSheet(0);
                }
            } catch (e) {
                if (!cancelled) {
                    setSheets([]);
                    setSheetError(e instanceof Error ? e.message : String(e));
                }
            } finally {
                if (!cancelled) setSheetLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [url, isSheet]);

    useEffect(() => {
        if (!url || !isText) return;
        let cancelled = false;
        setTextLoading(true);
        setTextError(null);
        setTextPreview('');
        (async () => {
            try {
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const text = await res.text();
                if (!cancelled) {
                    setTextPreview(text);
                }
            } catch (e) {
                if (!cancelled) {
                    setTextError(e instanceof Error ? e.message : String(e));
                }
            } finally {
                if (!cancelled) setTextLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [url, isText]);

    const activeHtml = useMemo(() => sheets[activeSheet]?.html ?? '', [sheets, activeSheet]);

    if (!url) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t('loading_file', 'Loading file...')}
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            <style>{`
                .sheetjs-html table { border-collapse: collapse; font-size: 12px; }
                .sheetjs-html td { border: 1px solid #d4d4d8; padding: 2px 6px; vertical-align: middle; white-space: nowrap; max-width: 320px; overflow: hidden; text-overflow: ellipsis; }
                .sheetjs-html tr:first-child td { background: #fafafa; font-weight: 600; }
            `}</style>
            <div className="flex items-center justify-between gap-2 p-2 border-b bg-muted/30 text-xs">
                <span className="font-mono truncate" title={filename}>{filename}</span>
                <div className="flex items-center gap-3 shrink-0">
                    <a
                        href={url}
                        download={filename}
                        className="text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                        <Download className="h-3 w-3" /> {t('download', 'Download')}
                    </a>
                    <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                        <ExternalLink className="h-3 w-3" /> {t('open_new_tab', 'Open')}
                    </a>
                </div>
            </div>

            <div className="flex-1 overflow-hidden bg-zinc-100">
                {format === 'PDF' ? (
                    <iframe src={url} className="w-full h-full" title={filename} />
                ) : format === 'IMG' ? (
                    <div className="w-full h-full overflow-auto flex items-start justify-center p-4">
                        <img src={url} alt={filename} className="max-w-full" />
                    </div>
                ) : isSheet ? (
                    <div className="flex h-full flex-col">
                        {sheets.length > 1 && (
                            <div className="flex items-end gap-0.5 border-b bg-muted/40 px-2 pt-1 text-xs overflow-x-auto">
                                {sheets.map((s, i) => (
                                    <button
                                        key={s.name + i}
                                        type="button"
                                        onClick={() => setActiveSheet(i)}
                                        className={
                                            'whitespace-nowrap rounded-t border border-b-0 px-3 py-1.5 transition ' +
                                            (i === activeSheet
                                                ? 'bg-background font-medium text-foreground'
                                                : 'bg-muted text-muted-foreground hover:bg-muted/80')
                                        }
                                    >
                                        {s.name || `Sheet${i + 1}`}
                                    </button>
                                ))}
                            </div>
                        )}
                        <div className="flex-1 overflow-auto bg-background">
                            {sheetLoading ? (
                                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t('loading_sheet', 'Loading sheet...')}
                                </div>
                            ) : sheetError ? (
                                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm">
                                    <p className="text-muted-foreground">
                                        {t('viewer_failed', 'Preview failed. Download the file instead.')}
                                    </p>
                                    <p className="max-w-md truncate font-mono text-xs text-danger">
                                        {sheetError}
                                    </p>
                                </div>
                            ) : (
                                <div
                                    className="sheetjs-html p-2"
                                    dangerouslySetInnerHTML={{ __html: activeHtml }}
                                />
                            )}
                        </div>
                    </div>
                ) : isText ? (
                    <div className="h-full overflow-auto bg-background p-4">
                        {textLoading ? (
                            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {t('loading_file', 'Loading file...')}
                            </div>
                        ) : textError ? (
                            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm">
                                <p className="text-muted-foreground">
                                    {t('viewer_failed', 'Preview failed. Download the file instead.')}
                                </p>
                                <p className="max-w-md truncate font-mono text-xs text-danger">
                                    {textError}
                                </p>
                            </div>
                        ) : (
                            <pre className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground font-mono">
                                {textPreview}
                            </pre>
                        )}
                    </div>
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-sm">
                        <p className="text-muted-foreground">
                            {t('viewer_not_available', `Inline preview not available for ${format}.`)}
                        </p>
                        <a href={url} download={filename}>
                            <button className="erp-btn-primary">
                                {t('download', 'Download')} {format}
                            </button>
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}
