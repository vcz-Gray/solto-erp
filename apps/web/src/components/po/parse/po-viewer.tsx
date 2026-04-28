'use client';

/**
 * PO 원본 뷰어 — 좌측 패널 (PDF / Excel / 이미지)
 * Storage signed URL을 받아 iframe/img로 표시.
 */

import { useQuery } from '@tanstack/react-query';
import { getPoFileSignedUrl } from '@/actions/po';
import { useT } from '@/i18n/use-t';
import { ExternalLink } from 'lucide-react';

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

    const { data: url } = useQuery({
        queryKey: ['po-file-url', storagePath],
        queryFn: async () => {
            const r = await getPoFileSignedUrl({ storage_path: storagePath, expires_in: 3600 });
            if (!r.success) throw new Error(r.error.message);
            return r.data.url;
        },
        staleTime: 50 * 60_000,
    });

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
