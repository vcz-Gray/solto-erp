'use client';

import { useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Upload, FileSpreadsheet, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingButton } from '@/components/loading-button';

interface ImportResult {
    total: number;
    success: number;
    failed: number;
    errors: string[];
}

const TABLES = [
    { value: 'products', label: '제품 (Products)' },
    { value: 'colors', label: '칼라 (Colors)' },
    { value: 'suppliers', label: '업체 (Suppliers)' },
    { value: 'factories', label: '공장 (Factories)' },
    { value: 'seasons', label: '시즌 (Seasons)' },
    { value: 'order_lines', label: '오더 라인 (Order Lines)' },
    { value: 'token_dictionary', label: '토큰 사전 (Token Dictionary)' },
];

export default function MigrationPage() {
    const [table, setTable] = useState('products');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ImportResult | null>(null);

    async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        setResult(null);

        try {
            const text = await file.text();
            const lines = text.split('\n').filter(Boolean);
            if (lines.length < 2) {
                toast.error('데이터가 없습니다');
                setLoading(false);
                return;
            }

            const headers = lines[0]!.split(',').map((h) => h.trim().replace(/"/g, ''));
            const rows = lines.slice(1).map((line) => {
                const vals = line.split(',').map((v) => v.trim().replace(/"/g, ''));
                const obj: Record<string, unknown> = {};
                headers.forEach((h, i) => {
                    const val = vals[i] ?? '';
                    obj[h] = val === '' ? null : val;
                });
                return obj;
            });

            const supabase = createClient();
            const importResult: ImportResult = {
                total: rows.length,
                success: 0,
                failed: 0,
                errors: [],
            };

            // Batch insert in chunks of 100
            for (let i = 0; i < rows.length; i += 100) {
                const chunk = rows.slice(i, i + 100);
                const { error } = await supabase.from(table as 'products').insert(chunk as never[]);
                if (error) {
                    importResult.failed += chunk.length;
                    importResult.errors.push(`행 ${i + 1}~${i + chunk.length}: ${error.message}`);
                } else {
                    importResult.success += chunk.length;
                }
            }

            setResult(importResult);
            if (importResult.failed === 0) {
                toast.success(`${importResult.success}건 가져오기 완료`);
            } else {
                toast.warning(`${importResult.success}건 성공, ${importResult.failed}건 실패`);
            }
        } catch (err) {
            toast.error('파일 처리 중 오류가 발생했습니다');
        }

        setLoading(false);
        e.target.value = '';
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">초기 데이터 마이그레이션</h1>
                <Badge variant="destructive">관리자 전용</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
                기존 엑셀 데이터를 CSV로 변환하여 DB에 일괄 이관합니다.
            </p>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm">CSV 가져오기</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                        <Select value={table} onValueChange={setTable}>
                            <SelectTrigger className="w-[250px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {TABLES.map((t) => (
                                    <SelectItem key={t.value} value={t.value}>
                                        {t.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <LoadingButton loading={loading} asChild>
                            <label className="cursor-pointer">
                                <Upload className="mr-1 size-4" />
                                CSV 파일 선택
                                <input
                                    type="file"
                                    accept=".csv"
                                    className="hidden"
                                    onChange={handleImport}
                                />
                            </label>
                        </LoadingButton>
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1">
                        <p>• CSV 파일의 첫 행은 컬럼명이어야 합니다</p>
                        <p>• 컬럼명은 DB 테이블의 컬럼명과 일치해야 합니다</p>
                        <p>• 빈 값은 NULL로 처리됩니다</p>
                        <p>• 100건 단위로 일괄 삽입됩니다</p>
                    </div>

                    {result && (
                        <Card>
                            <CardContent className="pt-4">
                                <div className="flex items-center gap-4 text-sm">
                                    <span>전체: {result.total}건</span>
                                    <span className="flex items-center gap-1 text-green-600">
                                        <CheckCircle2 className="size-4" /> 성공: {result.success}건
                                    </span>
                                    {result.failed > 0 && (
                                        <span className="flex items-center gap-1 text-destructive">
                                            <XCircle className="size-4" /> 실패: {result.failed}건
                                        </span>
                                    )}
                                </div>
                                {result.errors.length > 0 && (
                                    <div className="mt-2 max-h-40 overflow-auto rounded border p-2 text-xs text-destructive">
                                        {result.errors.map((err, i) => (
                                            <div key={i}>{err}</div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
