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
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { FileUpload } from '@/components/file-upload';
import { LoadingButton } from '@/components/loading-button';
import { Upload, Image, Sparkles } from 'lucide-react';

/** SPEC-14 Task 3.1, 3.3: 도안 이미지 업로드 + 일괄 임베딩 */
export default function DesignUploadPage() {
    const [uploading, setUploading] = useState(false);
    const [embedding, setEmbedding] = useState(false);
    const [uploadedFiles, setUploadedFiles] = useState<
        Array<{ name: string; path: string; id: string }>
    >([]);
    const [season, setSeason] = useState('');
    const [brand, setBrand] = useState('MK');

    async function handleUpload(files: File[]) {
        setUploading(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        const uploaded: typeof uploadedFiles = [];

        for (const file of files) {
            const path = `designs/${Date.now()}_${file.name}`;
            const { error } = await supabase.storage.from('solto-files').upload(path, file);
            if (error) {
                toast.error(`${file.name} 업로드 실패`);
                continue;
            }

            const { data: record } = await supabase
                .from('design_images')
                .insert({
                    file_name: file.name,
                    storage_path: path,
                    file_size: file.size,
                    mime_type: file.type,
                    brand,
                    season_code: season || null,
                    status: 'UPLOADED',
                    created_by: user?.id,
                })
                .select('id')
                .single();

            if (record) {
                uploaded.push({ name: file.name, path, id: record.id });
            }
        }

        setUploadedFiles([...uploadedFiles, ...uploaded]);
        toast.success(`${uploaded.length}개 파일 업로드 완료`);
        setUploading(false);
    }

    async function handleBatchEmbedding() {
        if (uploadedFiles.length === 0) return;
        setEmbedding(true);
        const supabase = createClient();

        let success = 0;
        for (const file of uploadedFiles) {
            try {
                const { error } = await supabase.functions.invoke('design-embedding', {
                    body: { design_id: file.id, storage_path: file.path },
                });
                if (!error) {
                    await supabase
                        .from('design_images')
                        .update({ status: 'EMBEDDED' })
                        .eq('id', file.id);
                    success++;
                }
            } catch {
                // continue
            }
        }

        toast.success(`${success}/${uploadedFiles.length}개 임베딩 완료`);
        setUploadedFiles([]);
        setEmbedding(false);
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <Upload className="h-6 w-6" />
                도안 이미지 업로드
            </h1>

            <div className="grid grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>업로드 설정</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <label className="text-sm font-medium">브랜드</label>
                            <Select value={brand} onValueChange={setBrand}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="MK">MK</SelectItem>
                                    <SelectItem value="COACH">COACH</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">시즌 코드</label>
                            <Input
                                placeholder="예: 25SS"
                                value={season}
                                onChange={(e) => setSeason(e.target.value)}
                            />
                        </div>
                        <FileUpload
                            accept={{ 'image/*': ['.jpg', '.jpeg', '.png', '.tiff', '.psd'] }}
                            maxFiles={20}
                            maxSize={100 * 1024 * 1024}
                            onUpload={handleUpload}
                            uploading={uploading}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>업로드된 파일 ({uploadedFiles.length})</CardTitle>
                            <LoadingButton
                                onClick={handleBatchEmbedding}
                                loading={embedding}
                                disabled={uploadedFiles.length === 0}
                                size="sm"
                            >
                                <Sparkles className="mr-2 h-4 w-4" />
                                일괄 임베딩
                            </LoadingButton>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {uploadedFiles.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Image className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                업로드된 파일이 없습니다
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-80 overflow-auto">
                                {uploadedFiles.map((f) => (
                                    <div
                                        key={f.id}
                                        className="flex items-center justify-between p-2 border rounded"
                                    >
                                        <span className="text-sm truncate flex-1">{f.name}</span>
                                        <Badge variant="outline">대기</Badge>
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
