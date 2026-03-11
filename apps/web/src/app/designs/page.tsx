'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@solto/supabase/client';
import {
    Card,
    CardContent,
    Input,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@solto/ui';
import { Search, Image as ImageIcon } from 'lucide-react';

interface DesignImage {
    id: string;
    design_code: string | null;
    file_path: string;
    thumbnail_path: string | null;
    brand: string | null;
    has_repeat_file: boolean | null;
    created_at: string | null;
    products: { canonical_name: string } | null;
    seasons: { code: string } | null;
}

/** SPEC-14 Task 5.1: 도안 관리 UI 재구축 (그리드 뷰) */
export default function DesignsPage() {
    const [designs, setDesigns] = useState<DesignImage[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [seasonFilter, setSeasonFilter] = useState('ALL');
    const [brandFilter, setBrandFilter] = useState('ALL');
    const [selectedDesign, setSelectedDesign] = useState<DesignImage | null>(null);

    useEffect(() => {
        const supabase = createClient();
        supabase
            .from('design_images')
            .select(
                'id, design_code, file_path, thumbnail_path, brand, has_repeat_file, created_at, products(canonical_name), seasons(code)',
            )
            .order('created_at', { ascending: false })
            .limit(100)
            .then(({ data }) => {
                setDesigns((data || []) as DesignImage[]);
                setLoading(false);
            });
    }, []);

    const filtered = designs.filter((d) => {
        const productName = d.products?.canonical_name;
        const seasonCode = d.seasons?.code;
        if (
            search &&
            !d.design_code?.toLowerCase().includes(search.toLowerCase()) &&
            !productName?.toLowerCase().includes(search.toLowerCase())
        )
            return false;
        if (seasonFilter !== 'ALL' && seasonCode !== seasonFilter) return false;
        if (brandFilter !== 'ALL' && d.brand !== brandFilter) return false;
        return true;
    });

    const seasons = [
        ...new Set(designs.map((d) => d.seasons?.code).filter((s): s is string => !!s)),
    ];
    const brands = [...new Set(designs.map((d) => d.brand).filter((b): b is string => !!b))];

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">도안 DB</h1>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                            placeholder="도안코드/제품명 검색..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 w-64"
                        />
                    </div>
                    <Select value={seasonFilter} onValueChange={setSeasonFilter}>
                        <SelectTrigger className="w-32">
                            <SelectValue placeholder="시즌" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">전체 시즌</SelectItem>
                            {seasons.map((s) => (
                                <SelectItem key={s} value={s}>
                                    {s}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={brandFilter} onValueChange={setBrandFilter}>
                        <SelectTrigger className="w-32">
                            <SelectValue placeholder="브랜드" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">전체</SelectItem>
                            {brands.map((b) => (
                                <SelectItem key={b} value={b}>
                                    {b}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filtered.map((d) => (
                    <Card
                        key={d.id}
                        className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => setSelectedDesign(d)}
                    >
                        <div className="aspect-square bg-muted flex items-center justify-center">
                            {d.thumbnail_path ? (
                                <img
                                    src={d.thumbnail_path}
                                    alt={d.design_code ?? ''}
                                    className="object-contain w-full h-full"
                                />
                            ) : (
                                <ImageIcon className="size-12 text-muted-foreground" />
                            )}
                        </div>
                        <CardContent className="p-3 space-y-1">
                            <p className="text-sm font-medium truncate">{d.design_code}</p>
                            <div className="flex items-center gap-1 flex-wrap">
                                {d.products?.canonical_name && (
                                    <Badge variant="outline" className="text-[10px]">
                                        {d.products.canonical_name}
                                    </Badge>
                                )}
                                {d.seasons?.code && (
                                    <Badge variant="secondary" className="text-[10px]">
                                        {d.seasons.code}
                                    </Badge>
                                )}
                                {d.has_repeat_file && <Badge className="text-[10px]">리핏</Badge>}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            {filtered.length === 0 && !loading && (
                <p className="text-center text-muted-foreground py-12">도안이 없습니다</p>
            )}

            <Dialog open={!!selectedDesign} onOpenChange={() => setSelectedDesign(null)}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{selectedDesign?.design_code}</DialogTitle>
                    </DialogHeader>
                    {selectedDesign && (
                        <div className="space-y-4">
                            <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                                {selectedDesign.thumbnail_path ? (
                                    <img
                                        src={selectedDesign.thumbnail_path}
                                        alt={selectedDesign.design_code ?? ''}
                                        className="object-contain max-h-full"
                                    />
                                ) : (
                                    <ImageIcon className="size-16 text-muted-foreground" />
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-muted-foreground">제품:</span>{' '}
                                    {selectedDesign.products?.canonical_name || '-'}
                                </div>
                                <div>
                                    <span className="text-muted-foreground">시즌:</span>{' '}
                                    {selectedDesign.seasons?.code || '-'}
                                </div>
                                <div>
                                    <span className="text-muted-foreground">브랜드:</span>{' '}
                                    {selectedDesign.brand || '-'}
                                </div>
                                <div>
                                    <span className="text-muted-foreground">리핏:</span>{' '}
                                    {selectedDesign.has_repeat_file ? '있음' : '없음'}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
