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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { Search, Upload, Image as ImageIcon, ArrowRight } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

interface SearchResult {
    id: string;
    design_code: string;
    image_url: string;
    product_name: string | null;
    season_code: string | null;
    brand: string | null;
    similarity: number;
    repeat_file_exists: boolean;
}

export default function DesignSearchPage() {
    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [results, setResults] = useState<SearchResult[]>([]);
    const [searching, setSearching] = useState(false);
    const [threshold, setThreshold] = useState('0.5');

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        setFile(f);
        setPreviewUrl(URL.createObjectURL(f));
        setResults([]);
    };

    const handleSearch = async () => {
        if (!file) {
            toast.error('도안 이미지를 선택하세요');
            return;
        }
        setSearching(true);

        try {
            const supabase = createClient();

            // 1. 임시 업로드
            const path = `temp/search_${Date.now()}_${file.name}`;
            const { error: upErr } = await supabase.storage.from('solto-files').upload(path, file);
            if (upErr) throw upErr;

            const { data: urlData } = supabase.storage.from('solto-files').getPublicUrl(path);

            // 2. Edge Function으로 임베딩 생성 + 검색
            const { data, error } = await supabase.functions.invoke('design-embedding', {
                body: {
                    image_url: urlData.publicUrl,
                    search_mode: true,
                    threshold: Number(threshold),
                    limit: 20,
                },
            });

            if (error) throw error;
            setResults(data?.results || []);

            if ((data?.results || []).length === 0) {
                toast.info('유사한 도안을 찾지 못했습니다');
            } else {
                toast.success(`${data.results.length}건의 유사 도안 발견`);
            }

            // 임시 파일 삭제
            await supabase.storage.from('solto-files').remove([path]);
        } catch (err) {
            toast.error('검색 중 오류가 발생했습니다');
        } finally {
            setSearching(false);
        }
    };

    const getSimilarityColor = (score: number) => {
        if (score >= 0.85) return 'text-green-600 bg-green-50';
        if (score >= 0.7) return 'text-yellow-600 bg-yellow-50';
        return 'text-gray-600 bg-gray-50';
    };

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">도안 유사도 검색</h1>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* 검색 입력 */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">도안 이미지 업로드</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input type="file" accept="image/*" onChange={handleFileChange} />
                        {previewUrl && (
                            <div className="relative aspect-square rounded-lg overflow-hidden border">
                                <img
                                    src={previewUrl}
                                    alt="검색 도안"
                                    className="object-contain w-full h-full"
                                />
                            </div>
                        )}
                        <div className="space-y-2">
                            <label className="text-xs text-muted-foreground">유사도 임계값</label>
                            <Select value={threshold} onValueChange={setThreshold}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="0.3">30% 이상</SelectItem>
                                    <SelectItem value="0.5">50% 이상</SelectItem>
                                    <SelectItem value="0.7">70% 이상</SelectItem>
                                    <SelectItem value="0.85">85% 이상</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button
                            className="w-full"
                            onClick={handleSearch}
                            disabled={!file || searching}
                        >
                            <Search className="size-4 mr-2" />
                            {searching ? '검색 중...' : '유사 도안 검색'}
                        </Button>
                    </CardContent>
                </Card>

                {/* 검색 결과 */}
                <div className="lg:col-span-2">
                    {results.length === 0 ? (
                        <EmptyState
                            icon={ImageIcon}
                            title="검색 결과"
                            description="도안 이미지를 업로드하고 검색 버튼을 클릭하세요"
                        />
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {results.map((r) => (
                                <Card key={r.id} className="overflow-hidden">
                                    <div className="aspect-square bg-muted flex items-center justify-center">
                                        {r.image_url ? (
                                            <img
                                                src={r.image_url}
                                                alt={r.design_code}
                                                className="object-contain w-full h-full"
                                            />
                                        ) : (
                                            <ImageIcon className="size-12 text-muted-foreground" />
                                        )}
                                    </div>
                                    <CardContent className="p-3 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">
                                                {r.design_code}
                                            </span>
                                            <span
                                                className={`text-xs font-mono px-2 py-0.5 rounded ${getSimilarityColor(r.similarity)}`}
                                            >
                                                {(r.similarity * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1 flex-wrap">
                                            {r.product_name && (
                                                <Badge variant="outline" className="text-[10px]">
                                                    {r.product_name}
                                                </Badge>
                                            )}
                                            {r.season_code && (
                                                <Badge variant="secondary" className="text-[10px]">
                                                    {r.season_code}
                                                </Badge>
                                            )}
                                            {r.brand && (
                                                <Badge variant="secondary" className="text-[10px]">
                                                    {r.brand}
                                                </Badge>
                                            )}
                                        </div>
                                        {r.repeat_file_exists && (
                                            <div className="flex items-center gap-1 text-xs text-green-600">
                                                <ArrowRight className="size-3" />
                                                리핏 파일 있음
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
