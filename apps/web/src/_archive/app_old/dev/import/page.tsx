'use client';

import { useState, useRef } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    VirtualDataTable,
} from '@solto/ui';
import { toast } from 'sonner';
import { bulkImportDevelopmentRecords, getDevelopmentExportData } from '@/actions/development';
import { LoadingButton } from '@/components/loading-button';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface PreviewRow {
    product_name: string;
    color_name: string;
    season_code: string;
    brand: string;
    dev_status: string;
    physical_test: string;
    chemical_test: string;
}

/** SPEC-06 Task 5.1-5.2: 개발차트 Excel 일괄 업로드/내보내기 */
export default function DevImportPage() {
    const [preview, setPreview] = useState<PreviewRow[]>([]);
    const [importing, setImporting] = useState(false);
    const [exporting, setExporting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const { read, utils } = await import('xlsx');
            const buffer = await file.arrayBuffer();
            const wb = read(buffer, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0] || ''];
            if (!sheet) return;

            const rows = utils.sheet_to_json<Record<string, string>>(sheet);
            const mapped: PreviewRow[] = rows.map((r) => ({
                product_name: r['제품명'] || r['product_name'] || '',
                color_name: r['칼라'] || r['color_name'] || '',
                season_code: r['시즌'] || r['season_code'] || '',
                brand: r['브랜드'] || r['brand'] || 'MK',
                dev_status: r['개발상태'] || r['dev_status'] || 'NEW',
                physical_test: r['Physical Test'] || r['physical_test'] || '',
                chemical_test: r['Chemical Test'] || r['chemical_test'] || '',
            }));
            setPreview(mapped);
            toast.success(`${mapped.length}건 미리보기 로드 완료`);
        } catch {
            toast.error('Excel 파일 파싱 실패');
        }
    }

    async function handleImport() {
        if (preview.length === 0) return;
        setImporting(true);
        const res = await bulkImportDevelopmentRecords({ records: preview });
        if (res.success && res.data) {
            toast.success(`생성: ${res.data.created}건, 업데이트: ${res.data.updated}건`);
            if (res.data.errors.length > 0) {
                toast.warning(`오류: ${res.data.errors.length}건`);
            }
            setPreview([]);
        } else {
            toast.error('message' in res ? res.message : '가져오기 실패');
        }
        setImporting(false);
    }

    async function handleExport() {
        setExporting(true);
        try {
            const data = await getDevelopmentExportData();
            const { utils, writeFile } = await import('xlsx');
            const exportRows = data.map((r) => {
                const row = r as Record<string, unknown>;
                return {
                    제품명:
                        (row.products as { canonical_name: string } | null)?.canonical_name || '',
                    칼라: (row.colors as { canonical_name: string } | null)?.canonical_name || '',
                    시즌: (row.seasons as { code: string } | null)?.code || '',
                    브랜드: r.brand || '',
                    개발상태: r.dev_status || '',
                    'Physical Test': r.test_physical || '',
                    'Chemical Test': r.test_chemical || '',
                    'FDS 상태': (r.fds_data as Record<string, string> | null)?.status || '',
                };
            });
            const ws = utils.json_to_sheet(exportRows);
            const wb = utils.book_new();
            utils.book_append_sheet(wb, ws, '개발차트');
            writeFile(wb, `개발차트_${new Date().toISOString().split('T')[0]}.xlsx`);
            toast.success('Excel 내보내기 완료');
        } catch {
            toast.error('내보내기 실패');
        }
        setExporting(false);
    }

    const previewColumns: ColumnDef<PreviewRow>[] = [
        { accessorKey: 'product_name', header: '제품명' },
        { accessorKey: 'color_name', header: '칼라' },
        { accessorKey: 'season_code', header: '시즌' },
        {
            accessorKey: 'brand',
            header: '브랜드',
            cell: ({ row }) => <Badge variant="outline">{row.original.brand}</Badge>,
        },
        { accessorKey: 'dev_status', header: '개발상태' },
        {
            accessorKey: 'physical_test',
            header: 'Physical',
            cell: ({ row }) => row.original.physical_test || '-',
        },
        {
            accessorKey: 'chemical_test',
            header: 'Chemical',
            cell: ({ row }) => row.original.chemical_test || '-',
        },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">개발차트 일괄 관리</h1>
                <div className="flex gap-2">
                    <LoadingButton variant="outline" onClick={handleExport} loading={exporting}>
                        <Download className="mr-2 h-4 w-4" />
                        Excel 내보내기
                    </LoadingButton>
                    <Button onClick={() => fileRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Excel 업로드
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".xlsx,.xls"
                        className="hidden"
                        onChange={handleFileChange}
                    />
                </div>
            </div>

            {preview.length > 0 && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <FileSpreadsheet className="h-5 w-5" />
                                미리보기 ({preview.length}건)
                            </CardTitle>
                            <LoadingButton onClick={handleImport} loading={importing}>
                                가져오기 실행
                            </LoadingButton>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <VirtualDataTable data={preview.slice(0, 50)} columns={previewColumns} />
                        {preview.length > 50 && (
                            <p className="text-center text-sm text-muted-foreground mt-2">
                                ... 외 {preview.length - 50}건
                            </p>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
