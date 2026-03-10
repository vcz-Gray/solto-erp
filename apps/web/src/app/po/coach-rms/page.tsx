'use client';

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Label,
    Badge,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Upload, FileSpreadsheet, CheckCircle, AlertTriangle } from 'lucide-react';
import { importFromCoachRMS } from '@/actions/po';
import { LoadingButton } from '@/components/loading-button';

interface RMSRow {
    rms_po_number: string;
    style_number: string;
    color_code: string;
    color_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    delivery_date: string;
    factory_name?: string;
}

export default function CoachRMSPage() {
    const [file, setFile] = useState<File | null>(null);
    const [parsedRows, setParsedRows] = useState<RMSRow[]>([]);
    const [seasonId, setSeasonId] = useState('');
    const [importing, setImporting] = useState(false);
    const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setFile(f);
        setResult(null);

        try {
            const { read, utils } = await import('xlsx');
            const buf = await f.arrayBuffer();
            const wb = read(buf, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]!];
            if (!sheet) {
                toast.error('시트를 읽을 수 없습니다');
                return;
            }

            const raw = utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
            // Coach RMS 53열 매핑
            const rows: RMSRow[] = raw
                .map((r) => ({
                    rms_po_number: String(r['PO Number'] || r['PO#'] || r['RMPO'] || ''),
                    style_number: String(r['Style Number'] || r['Style#'] || r['Style'] || ''),
                    color_code: String(r['Color Code'] || r['Color#'] || ''),
                    color_name: String(r['Color Name'] || r['Color'] || ''),
                    quantity: Number(r['Quantity'] || r['Qty'] || r['Order Qty'] || 0),
                    unit: String(r['UOM'] || r['Unit'] || 'YD'),
                    unit_price: Number(r['Unit Price'] || r['Price'] || 0),
                    delivery_date: String(r['Delivery Date'] || r['ETD'] || r['Ship Date'] || ''),
                    factory_name: String(r['Factory'] || r['Vendor'] || ''),
                }))
                .filter((r) => r.rms_po_number && r.quantity > 0);

            setParsedRows(rows);
            if (rows.length > 0) setPreviewOpen(true);
            toast.success(`${rows.length}건 파싱 완료`);
        } catch {
            toast.error('파일 파싱에 실패했습니다');
        }
    }, []);

    const handleImport = async () => {
        if (!seasonId) {
            toast.error('시즌을 선택하세요');
            return;
        }
        if (parsedRows.length === 0) {
            toast.error('가져올 데이터가 없습니다');
            return;
        }

        setImporting(true);
        try {
            const res = await importFromCoachRMS({ rms_data: parsedRows, season_id: seasonId });
            if (res.success) {
                setResult(res.data);
                toast.success(`${res.data.imported}건 가져오기 완료`);
                setPreviewOpen(false);
            } else {
                toast.error(res.message || '가져오기 실패');
            }
        } catch {
            toast.error('가져오기 중 오류 발생');
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Coach RMS 연동</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="size-5" />
                        Coach RMS RMPO-Confirm 파일 업로드
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        Coach RMS에서 다운로드한 53열 Excel 파일을 업로드하면 자동으로 파싱하여 PO를
                        생성합니다. T코드/P코드/SAP Vendor# 기반으로 자동 매칭됩니다.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>시즌 선택</Label>
                            <Select value={seasonId} onValueChange={setSeasonId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="시즌 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="current">현재 시즌</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>RMS Excel 파일</Label>
                            <Input
                                type="file"
                                accept=".xlsx,.xls,.xlsm"
                                onChange={handleFileChange}
                            />
                        </div>
                    </div>
                    {file && (
                        <div className="flex items-center gap-2 text-sm">
                            <Upload className="size-4" />
                            <span>{file.name}</span>
                            <Badge variant="secondary">{parsedRows.length}건</Badge>
                        </div>
                    )}
                </CardContent>
            </Card>

            {result && (
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <CheckCircle className="size-5 text-green-500" />
                            <span className="font-medium">{result.imported}건 가져오기 완료</span>
                            {result.errors.length > 0 && (
                                <Badge variant="destructive">{result.errors.length}건 오류</Badge>
                            )}
                        </div>
                        {result.errors.length > 0 && (
                            <ul className="mt-2 text-sm text-destructive space-y-1">
                                {result.errors.map((e, i) => (
                                    <li key={i} className="flex items-center gap-1">
                                        <AlertTriangle className="size-3" />
                                        {e}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            )}

            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
                    <DialogHeader>
                        <DialogTitle>파싱 결과 미리보기 ({parsedRows.length}건)</DialogTitle>
                    </DialogHeader>
                    <div className="overflow-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>PO#</TableHead>
                                    <TableHead>Style</TableHead>
                                    <TableHead>Color</TableHead>
                                    <TableHead className="text-right">수량</TableHead>
                                    <TableHead className="text-right">단가</TableHead>
                                    <TableHead>납기</TableHead>
                                    <TableHead>공장</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {parsedRows.slice(0, 50).map((row, i) => (
                                    <TableRow key={i}>
                                        <TableCell className="font-mono text-xs">
                                            {row.rms_po_number}
                                        </TableCell>
                                        <TableCell>{row.style_number}</TableCell>
                                        <TableCell>{row.color_name}</TableCell>
                                        <TableCell className="text-right">
                                            {row.quantity.toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            ${row.unit_price.toFixed(2)}
                                        </TableCell>
                                        <TableCell>{row.delivery_date}</TableCell>
                                        <TableCell>{row.factory_name || '-'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {parsedRows.length > 50 && (
                            <p className="text-sm text-muted-foreground mt-2">
                                외 {parsedRows.length - 50}건...
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPreviewOpen(false)}>
                            취소
                        </Button>
                        <LoadingButton loading={importing} onClick={handleImport}>
                            {parsedRows.length}건 가져오기
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
