'use client';

import { useState, useRef } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@solto/ui';
import { toast } from 'sonner';
import { bulkImportDevelopmentRecords, getDevelopmentExportData } from '@/actions/development';
import { LoadingButton } from '@/components/loading-button';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';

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
            toast.error(res.message || '가져오기 실패');
        }
        setImporting(false);
    }

    async function handleExport() {
        setExporting(true);
        try {
            const data = await getDevelopmentExportData();
            const { utils, writeFile } = await import('xlsx');
            const exportRows = data.map((r) => ({
                제품명: (r.products as { canonical_name: string } | null)?.canonical_name || '',
                칼라: (r.colors as { canonical_name: string } | null)?.canonical_name || '',
                시즌: (r.seasons as { code: string } | null)?.code || '',
                브랜드: r.brand || '',
                개발상태: r.dev_status || '',
                'Physical Test': r.physical_test || '',
                'Chemical Test': r.chemical_test || '',
                'FDS 상태': r.fds_status || '',
            }));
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

    return (
        <div className="space-y-6 p-6">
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
                        <div className="max-h-96 overflow-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>제품명</TableHead>
                                        <TableHead>칼라</TableHead>
                                        <TableHead>시즌</TableHead>
                                        <TableHead>브랜드</TableHead>
                                        <TableHead>개발상태</TableHead>
                                        <TableHead>Physical</TableHead>
                                        <TableHead>Chemical</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {preview.slice(0, 50).map((row, i) => (
                                        <TableRow key={i}>
                                            <TableCell>{row.product_name}</TableCell>
                                            <TableCell>{row.color_name}</TableCell>
                                            <TableCell>{row.season_code}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{row.brand}</Badge>
                                            </TableCell>
                                            <TableCell>{row.dev_status}</TableCell>
                                            <TableCell>{row.physical_test || '-'}</TableCell>
                                            <TableCell>{row.chemical_test || '-'}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            {preview.length > 50 && (
                                <p className="text-center text-sm text-muted-foreground mt-2">
                                    ... 외 {preview.length - 50}건
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
