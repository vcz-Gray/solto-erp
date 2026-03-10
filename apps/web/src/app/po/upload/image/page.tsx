'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Badge,
    Progress,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Upload, Image as ImageIcon, FileText, Loader2 } from 'lucide-react';

type OCRStatus = 'idle' | 'uploading' | 'processing' | 'done' | 'error';

interface ParsedLine {
    line_number: number;
    product_name: string;
    color_name: string;
    quantity: number;
    unit_price: number;
    confidence: number;
}

export default function ImagePOUploadPage() {
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [status, setStatus] = useState<OCRStatus>('idle');
    const [progress, setProgress] = useState(0);
    const [parsedLines, setParsedLines] = useState<ParsedLine[]>([]);
    const [poNumber, setPoNumber] = useState('');
    const [supplier, setSupplier] = useState('');

    const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(e.target.files || []);
        const imageFiles = selected.filter((f) => f.type.startsWith('image/'));
        if (imageFiles.length === 0) {
            toast.error('JPG/PNG 이미지 파일만 지원합니다');
            return;
        }
        setFiles(imageFiles);
        setPreviews(imageFiles.map((f) => URL.createObjectURL(f)));
        setParsedLines([]);
        setStatus('idle');
    };

    const handleOCR = async () => {
        if (files.length === 0) return;
        setStatus('uploading');
        setProgress(20);

        try {
            const supabase = createClient();
            const uploadedUrls: string[] = [];

            for (const file of files) {
                const path = `po-images/${Date.now()}_${file.name}`;
                const { error } = await supabase.storage.from('solto-files').upload(path, file);
                if (error) throw error;
                const { data: urlData } = supabase.storage.from('solto-files').getPublicUrl(path);
                uploadedUrls.push(urlData.publicUrl);
            }

            setProgress(50);
            setStatus('processing');

            const { data, error } = await supabase.functions.invoke('po-ocr-parser', {
                body: { image_urls: uploadedUrls, po_number: poNumber || undefined },
            });

            if (error) throw error;
            setProgress(100);
            setStatus('done');
            setParsedLines(data?.lines || []);
            toast.success(`OCR 완료: ${data?.lines?.length || 0}개 라인 추출`);
        } catch {
            setStatus('error');
            toast.error('OCR 처리 중 오류가 발생했습니다');
        }
    };

    const handleConfirm = async () => {
        if (parsedLines.length === 0) return;
        try {
            const supabase = createClient();
            const { error } = await supabase.from('purchase_orders').insert({
                po_number: poNumber || `IMG-${Date.now()}`,
                supplier_name: supplier || null,
                source: 'IMAGE_OCR',
                status: 'PARSED',
                parse_method: 'OCR',
                total_lines: parsedLines.length,
            });
            if (error) throw error;
            toast.success('이미지 PO가 등록되었습니다');
            setFiles([]);
            setPreviews([]);
            setParsedLines([]);
            setStatus('idle');
        } catch {
            toast.error('PO 등록에 실패했습니다');
        }
    };

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">이미지 PO 업로드 (OCR)</h1>
            <p className="text-sm text-muted-foreground">
                JPG/PNG 이미지 PO를 업로드하면 OCR로 자동 파싱합니다.
            </p>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">이미지 업로드</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Input
                                placeholder="PO 번호 (선택)"
                                value={poNumber}
                                onChange={(e) => setPoNumber(e.target.value)}
                            />
                            <Input
                                placeholder="업체명 (선택)"
                                value={supplier}
                                onChange={(e) => setSupplier(e.target.value)}
                            />
                        </div>
                        <Input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleFiles}
                        />
                        {previews.length > 0 && (
                            <div className="grid grid-cols-2 gap-2">
                                {previews.map((url, i) => (
                                    <div
                                        key={i}
                                        className="aspect-[3/4] rounded-lg overflow-hidden border bg-muted"
                                    >
                                        <img
                                            src={url}
                                            alt={`PO 이미지 ${i + 1}`}
                                            className="object-contain w-full h-full"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                        {status !== 'idle' && <Progress value={progress} className="h-2" />}
                        <Button
                            className="w-full"
                            onClick={handleOCR}
                            disabled={files.length === 0 || status === 'processing'}
                        >
                            {status === 'processing' ? (
                                <>
                                    <Loader2 className="size-4 mr-2 animate-spin" />
                                    OCR 처리 중...
                                </>
                            ) : (
                                <>
                                    <ImageIcon className="size-4 mr-2" />
                                    OCR 파싱 시작
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">
                            파싱 결과{' '}
                            {parsedLines.length > 0 && (
                                <Badge className="ml-2">{parsedLines.length}건</Badge>
                            )}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {parsedLines.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                                <FileText className="size-12 mb-2" />
                                <p className="text-sm">이미지를 업로드하고 OCR을 실행하세요</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="border rounded-lg overflow-auto max-h-[400px]">
                                    <table className="w-full text-sm">
                                        <thead className="bg-muted/50 sticky top-0">
                                            <tr>
                                                <th className="p-2 text-left">#</th>
                                                <th className="p-2 text-left">제품명</th>
                                                <th className="p-2 text-left">칼라</th>
                                                <th className="p-2 text-right">수량</th>
                                                <th className="p-2 text-right">단가</th>
                                                <th className="p-2 text-center">신뢰도</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {parsedLines.map((line) => (
                                                <tr key={line.line_number} className="border-t">
                                                    <td className="p-2">{line.line_number}</td>
                                                    <td className="p-2">{line.product_name}</td>
                                                    <td className="p-2">{line.color_name}</td>
                                                    <td className="p-2 text-right">
                                                        {line.quantity.toLocaleString()}
                                                    </td>
                                                    <td className="p-2 text-right">
                                                        ${line.unit_price.toFixed(2)}
                                                    </td>
                                                    <td className="p-2 text-center">
                                                        <Badge
                                                            variant={
                                                                line.confidence >= 0.8
                                                                    ? 'default'
                                                                    : line.confidence >= 0.5
                                                                      ? 'secondary'
                                                                      : 'destructive'
                                                            }
                                                        >
                                                            {(line.confidence * 100).toFixed(0)}%
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <Button className="w-full" onClick={handleConfirm}>
                                    파싱 결과 확정 및 PO 등록
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
