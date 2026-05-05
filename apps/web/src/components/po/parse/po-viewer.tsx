'use client';

/**
 * PO 원본 뷰어 — 좌측 패널 (PDF / Excel / 이미지)
 * Storage signed URL을 받아 iframe/img로 표시.
 */

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPoFileSignedUrl } from '@/actions/po';
import { useT } from '@/i18n/use-t';
import { ExternalLink } from 'lucide-react';

const MAX_PREVIEW_ROWS = 120;
const MAX_PREVIEW_COLS = 24;

function cleanCellValue(value: unknown): string {
    if (value == null) return '';
    return String(value)
        .replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/gi, '')
        .replace(/<phoneticPr\b[^>]*\/?>/gi, '')
        .replace(/<[^>]+>/g, '')
        .split('')
        .filter((char) => {
            const code = char.charCodeAt(0);
            return code === 9 || code === 10 || code === 13 || code >= 32;
        })
        .join('')
        .trim();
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
    const [sheetRows, setSheetRows] = useState<string[][]>([]);
    const [sheetLoading, setSheetLoading] = useState(false);
    const [sheetError, setSheetError] = useState<string | null>(null);
    const isSheet = ['XLS', 'XLSX', 'CSV'].includes(format);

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

        const loadSheet = async () => {
            try {
                const XLSX = await import('xlsx');
                const res = await fetch(url);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const buffer = await res.arrayBuffer();
                const workbook = XLSX.read(buffer, {
                    type: 'array',
                    cellDates: true,
                    cellText: false,
                });
                const sheetName = workbook.SheetNames[0];
                const sheet = sheetName ? workbook.Sheets[sheetName] : null;
                const rawRows = sheet
                    ? (XLSX.utils.sheet_to_json(sheet, {
                          header: 1,
                          raw: false,
                          defval: '',
                      }) as unknown[][])
                    : [];

                const normalized = rawRows
                    .map((row) =>
                        row
                            .slice(0, MAX_PREVIEW_COLS)
                            .map((cell) => cleanCellValue(cell)),
                    )
                    .filter((row) => row.some((cell) => cell.length > 0))
                    .slice(0, MAX_PREVIEW_ROWS);

                if (!cancelled) setSheetRows(normalized);
            } catch (error) {
                if (!cancelled) {
                    setSheetRows([]);
                    setSheetError(error instanceof Error ? error.message : String(error));
                }
            } finally {
                if (!cancelled) setSheetLoading(false);
            }
        };

        void loadSheet();

        return () => {
            cancelled = true;
        };
    }, [url, isSheet]);

    if (!url) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                {t('loading_file', 'Loading file...')}
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            <div className="flex items-center justify-between p-2 border-b bg-muted/30 text-xs">
                <span className="font-mono truncate">{filename}</span>
                <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                    <ExternalLink className="h-3 w-3" /> {t('open_new_tab', 'Open')}
                </a>
            </div>
            <div className="flex-1 overflow-hidden bg-zinc-100">
                {format === 'PDF' ? (
                    <iframe src={url} className="w-full h-full" title={filename} />
                ) : format === 'IMG' ? (
                    <div className="w-full h-full overflow-auto flex items-start justify-center p-4">
                        <img src={url} alt={filename} className="max-w-full" />
                    </div>
                ) : isSheet ? (
                    <div className="h-full overflow-auto bg-background">
                        {sheetLoading ? (
                            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                                {t('loading_sheet', 'Loading sheet...')}
                            </div>
                        ) : sheetError ? (
                            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm">
                                <p className="text-muted-foreground">
                                    {t('viewer_failed', 'Preview failed. Open the file directly.')}
                                </p>
                                <p className="max-w-md truncate font-mono text-xs text-danger">
                                    {sheetError}
                                </p>
                            </div>
                        ) : sheetRows.length === 0 ? (
                            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                                {t('empty_sheet', 'No visible sheet data.')}
                            </div>
                        ) : (
                            <table className="min-w-full border-collapse text-xs">
                                <tbody>
                                    {sheetRows.map((row, rowIndex) => (
                                        <tr key={rowIndex} className="border-b">
                                            <th className="sticky left-0 z-10 w-10 border-r bg-muted px-2 py-1 text-right font-mono text-[11px] font-normal text-muted-foreground">
                                                {rowIndex + 1}
                                            </th>
                                            {row.map((cell, colIndex) => (
                                                <td
                                                    key={colIndex}
                                                    className="min-w-24 max-w-64 border-r px-2 py-1 align-top text-foreground"
                                                    title={cell}
                                                >
                                                    <span className="block max-h-16 overflow-hidden whitespace-pre-wrap break-words">
                                                        {cell}
                                                    </span>
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-sm">
                        <p className="text-muted-foreground">
                            {t(
                                'viewer_not_available',
                                `Inline preview not available for ${format}.`,
                            )}
                        </p>
                        <a href={url} target="_blank" rel="noopener noreferrer">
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
