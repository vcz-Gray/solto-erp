'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { FileUpload } from '@/components/file-upload';
import { Upload, Eye, CheckCircle, XCircle } from 'lucide-react';

interface OCRItem {
    test_name: string;
    measured_value: string;
    standard_value: string;
    unit: string;
    pass_fail: 'PASS' | 'FAIL' | 'UNKNOWN';
}

interface OCRResult {
    items: OCRItem[];
    confidence: number;
}

const ocrColumns: ColumnDef<OCRItem>[] = [
    { accessorKey: 'test_name', header: '항목' },
    {
        accessorKey: 'measured_value',
        header: '측정값',
        cell: ({ row }) => <span className="font-mono">{row.original.measured_value}</span>,
    },
    {
        accessorKey: 'standard_value',
        header: '기준값',
        cell: ({ row }) => <span className="font-mono">{row.original.standard_value}</span>,
    },
    { accessorKey: 'unit', header: '단위' },
    {
        accessorKey: 'pass_fail',
        header: '결과',
        cell: ({ row }) => {
            const pf = row.original.pass_fail;
            if (pf === 'PASS')
                return (
                    <Badge variant="secondary" className="text-green-600">
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Pass
                    </Badge>
                );
            if (pf === 'FAIL')
                return (
                    <Badge variant="destructive">
                        <XCircle className="mr-1 h-3 w-3" />
                        Fail
                    </Badge>
                );
            return <Badge variant="outline">미판정</Badge>;
        },
    },
];

/** SPEC-14 Task 6.1, 6.3-6.6: 테스트 결과 PDF 업로드 + OCR 결과 미리보기 + 자동 Pass/Fail */
export default function TestUploadPage() {
    const [testType, setTestType] = useState<'physical' | 'chemical'>('physical');
    const [testSource, setTestSource] = useState<'SGS' | 'FACTORY'>('SGS');
    const [uploading, setUploading] = useState(false);
    const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
    const [productId, setProductId] = useState('');

    async function handleUpload(files: File[]) {
        if (files.length === 0) return;
        setUploading(true);

        const file = files[0]!;
        const supabase = createClient();

        const path = `tests/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage
            .from('solto-files')
            .upload(path, file);
        if (uploadError) {
            toast.error('파일 업로드 실패');
            setUploading(false);
            return;
        }

        try {
            const { data, error } = await supabase.functions.invoke('test-ocr', {
                body: { storage_path: path, test_type: testType },
            });

            if (error) throw error;

            const result = data as OCRResult;
            if (result?.items) {
                result.items = result.items.map((item) => {
                    if (item.measured_value && item.standard_value) {
                        const measured = parseFloat(item.measured_value);
                        const standard = parseFloat(item.standard_value);
                        if (!isNaN(measured) && !isNaN(standard)) {
                            item.pass_fail = measured >= standard ? 'PASS' : 'FAIL';
                        }
                    }
                    return item;
                });
            }
            setOcrResult(result);
            toast.success('OCR 분석 완료');
        } catch {
            toast.error('OCR 분석 실패');
        }
        setUploading(false);
    }

    async function handleSaveResults() {
        if (!ocrResult) return;
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        const { data: testResult, error } = await supabase
            .from('test_results')
            .insert({
                product_id: productId || null,
                test_type: testType,
                test_source: testSource,
                overall_result: ocrResult.items.every((i) => i.pass_fail === 'PASS')
                    ? 'PASS'
                    : 'FAIL',
                confidence: ocrResult.confidence,
                created_by: user?.id,
            })
            .select('id')
            .single();

        if (error || !testResult) {
            toast.error('저장 실패');
            return;
        }

        const items = ocrResult.items.map((item, idx) => ({
            test_result_id: testResult.id,
            line_number: idx + 1,
            test_name: item.test_name,
            measured_value: item.measured_value,
            standard_value: item.standard_value,
            unit: item.unit,
            pass_fail: item.pass_fail,
        }));
        await supabase.from('test_result_items').insert(items);

        toast.success('테스트 결과 저장 완료');
        setOcrResult(null);
    }

    const passCount = ocrResult?.items.filter((i) => i.pass_fail === 'PASS').length || 0;
    const failCount = ocrResult?.items.filter((i) => i.pass_fail === 'FAIL').length || 0;

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <Upload className="h-6 w-6" />
                테스트 결과 업로드
            </h1>

            <div className="grid grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>업로드 설정</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <label className="text-sm font-medium">테스트 유형</label>
                            <Select
                                value={testType}
                                onValueChange={(v) => setTestType(v as 'physical' | 'chemical')}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="physical">Physical Test</SelectItem>
                                    <SelectItem value="chemical">Chemical Test</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">테스트 기관</label>
                            <Select
                                value={testSource}
                                onValueChange={(v) => setTestSource(v as 'SGS' | 'FACTORY')}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="SGS">SGS</SelectItem>
                                    <SelectItem value="FACTORY">공장 자체</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">제품 ID (선택)</label>
                            <Input
                                placeholder="제품 ID"
                                value={productId}
                                onChange={(e) => setProductId(e.target.value)}
                            />
                        </div>
                        <FileUpload
                            accept={{ 'application/pdf': ['.pdf'] }}
                            maxFiles={1}
                            maxSize={50 * 1024 * 1024}
                            onUpload={handleUpload}
                            uploading={uploading}
                        />
                    </CardContent>
                </Card>

                {ocrResult && (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center gap-2">
                                    <Eye className="h-5 w-5" />
                                    OCR 결과
                                    <Badge variant="outline">
                                        신뢰도: {Math.round(ocrResult.confidence * 100)}%
                                    </Badge>
                                </CardTitle>
                                <div className="flex gap-2">
                                    <Badge variant="secondary">{passCount} Pass</Badge>
                                    <Badge variant="destructive">{failCount} Fail</Badge>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <DataTable columns={ocrColumns} data={ocrResult.items} />
                            <div className="mt-4 flex justify-end">
                                <Button onClick={handleSaveResults}>결과 저장</Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
