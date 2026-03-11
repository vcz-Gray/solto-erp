'use client';

import { useState } from 'react';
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
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { FileUpload } from '@/components/file-upload';
import { LoadingButton } from '@/components/loading-button';
import { Repeat, Upload, Download, Eye, Sparkles } from 'lucide-react';

interface RepeatResult {
    id: string;
    design_name: string;
    status: string;
    feasibility: number;
    preview_url: string | null;
    created_at: string;
}

/** SPEC-14 Task 7.1-7.2, 7.4-7.6: 리핏 패턴 업로드/분석/미리보기/다운로드/이력 */
export default function RepeatManagePage() {
    const [uploading, setUploading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [results, setResults] = useState<RepeatResult[]>([]);
    const [selectedFile, setSelectedFile] = useState<{ name: string; path: string } | null>(null);

    async function handleUpload(files: File[]) {
        if (files.length === 0) return;
        setUploading(true);
        const file = files[0]!;
        const supabase = createClient();
        const path = `repeats/${Date.now()}_${file.name}`;
        const { error } = await supabase.storage.from('solto-files').upload(path, file);
        if (error) {
            toast.error('업로드 실패');
            setUploading(false);
            return;
        }
        setSelectedFile({ name: file.name, path });
        toast.success('파일 업로드 완료');
        setUploading(false);
    }

    async function handleAnalyze() {
        if (!selectedFile) return;
        setAnalyzing(true);
        const supabase = createClient();

        try {
            const { data, error } = await supabase.functions.invoke('repeat-pattern-generator', {
                body: { storage_path: selectedFile.path, action: 'analyze' },
            });

            if (error) throw error;

            const result = data as { feasibility: number; message: string };
            toast.success(`리핏 가능성: ${Math.round(result.feasibility * 100)}%`);

            if (result.feasibility >= 0.5) {
                // 자동 생성 시도
                const { data: genData } = await supabase.functions.invoke(
                    'repeat-pattern-generator',
                    {
                        body: { storage_path: selectedFile.path, action: 'generate' },
                    },
                );

                if (genData) {
                    const {
                        data: { user },
                    } = await supabase.auth.getUser();
                    const { data: record } = await supabase
                        .from('repeat_patterns')
                        .insert({
                            design_image_id: selectedFile.path,
                            original_file_path: selectedFile.path,
                            repeat_file_path:
                                ((genData as Record<string, unknown>).result_path as string) ||
                                null,
                            status: 'PREVIEW',
                            generation_type: 'AUTO',
                            created_by: user?.id,
                        })
                        .select('id, created_at')
                        .single();

                    if (record) {
                        setResults([
                            {
                                id: record.id,
                                design_name: selectedFile.name,
                                status: 'GENERATED',
                                feasibility: result.feasibility,
                                preview_url:
                                    ((genData as Record<string, unknown>).preview_url as string) ||
                                    null,
                                created_at: record.created_at ?? '',
                            },
                            ...results,
                        ]);
                    }
                }
            } else {
                toast.warning('리핏 불가 — 경계 패턴 연속성 부족');
            }
        } catch {
            toast.error('분석 실패');
        }
        setAnalyzing(false);
    }

    async function handleDownload(result: RepeatResult) {
        if (!result.preview_url) {
            toast.error('다운로드 파일 없음');
            return;
        }
        const supabase = createClient();
        const { data } = await supabase.storage.from('solto-files').download(result.preview_url);
        if (data) {
            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = `repeat_${result.design_name}`;
            a.click();
            URL.revokeObjectURL(url);
        }
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <Repeat className="h-6 w-6" />
                리핏 패턴 관리
            </h1>

            <div className="grid grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>도안 업로드 + 분석</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <FileUpload
                            accept="image/*,.psd,.ai,.pdf"
                            maxFiles={1}
                            maxSize={100 * 1024 * 1024}
                            onUpload={handleUpload}
                            uploading={uploading}
                        />
                        {selectedFile && (
                            <div className="flex items-center justify-between p-3 border rounded">
                                <span className="text-sm">{selectedFile.name}</span>
                                <LoadingButton
                                    onClick={handleAnalyze}
                                    loading={analyzing}
                                    size="sm"
                                >
                                    <Sparkles className="mr-2 h-4 w-4" />
                                    리핏 분석
                                </LoadingButton>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>생성 결과</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {results.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                생성된 리핏 패턴이 없습니다
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {results.map((r) => (
                                    <div
                                        key={r.id}
                                        className="flex items-center justify-between p-3 border rounded"
                                    >
                                        <div>
                                            <p className="text-sm font-medium">{r.design_name}</p>
                                            <div className="flex gap-2 mt-1">
                                                <Badge
                                                    variant={
                                                        r.status === 'GENERATED'
                                                            ? 'secondary'
                                                            : 'outline'
                                                    }
                                                >
                                                    {r.status}
                                                </Badge>
                                                <Badge variant="outline">
                                                    가능성: {Math.round(r.feasibility * 100)}%
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            {r.preview_url && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDownload(r)}
                                                >
                                                    <Download className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
