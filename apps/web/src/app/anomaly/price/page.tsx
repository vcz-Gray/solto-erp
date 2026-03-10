'use client';

import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import { Card, CardContent, CardHeader, CardTitle, Badge, Input } from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { LoadingButton } from '@/components/loading-button';
import { DollarSign, AlertTriangle, Sparkles } from 'lucide-react';

interface PriceRecommendation {
    product_name: string;
    recommended_buying: number;
    recommended_selling: number;
    confidence: number;
    data_count: number;
    reasoning: string;
    margin_warning: boolean;
}

const columns: ColumnDef<PriceRecommendation>[] = [
    {
        accessorKey: 'product_name',
        header: '제품',
        cell: ({ row }) => <span className="font-medium">{row.original.product_name}</span>,
    },
    {
        accessorKey: 'recommended_buying',
        header: '추천 Buying',
        cell: ({ row }) => (
            <span className="text-right font-mono block">
                ${row.original.recommended_buying.toFixed(2)}
            </span>
        ),
    },
    {
        accessorKey: 'recommended_selling',
        header: '추천 Selling',
        cell: ({ row }) => (
            <span className="text-right font-mono block">
                ${row.original.recommended_selling.toFixed(2)}
            </span>
        ),
    },
    {
        id: 'margin',
        header: '마진',
        cell: ({ row }) => {
            const r = row.original;
            const margin = r.recommended_selling - r.recommended_buying;
            const marginRate =
                r.recommended_selling > 0 ? (margin / r.recommended_selling) * 100 : 0;
            return (
                <span className="text-right block">
                    <span className={margin >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {marginRate.toFixed(1)}%
                    </span>
                    {r.margin_warning && (
                        <AlertTriangle className="inline ml-1 h-4 w-4 text-orange-500" />
                    )}
                </span>
            );
        },
    },
    {
        accessorKey: 'confidence',
        header: '신뢰도',
        cell: ({ row }) => (
            <Badge
                variant={
                    row.original.confidence >= 0.8
                        ? 'secondary'
                        : row.original.confidence >= 0.5
                          ? 'outline'
                          : 'destructive'
                }
            >
                {Math.round(row.original.confidence * 100)}%
            </Badge>
        ),
    },
    {
        accessorKey: 'data_count',
        header: '데이터 건수',
        cell: ({ row }) => `${row.original.data_count}건`,
    },
    {
        accessorKey: 'reasoning',
        header: '근거',
        cell: ({ row }) => (
            <span className="max-w-xs truncate text-sm text-muted-foreground block">
                {row.original.reasoning}
            </span>
        ),
    },
];

/** SPEC-10 Task 8.2: AI 단가 추천 UI */
export default function PriceRecommendationPage() {
    const [productSearch, setProductSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [recommendations, setRecommendations] = useState<PriceRecommendation[]>([]);

    async function handleSearch() {
        if (!productSearch.trim()) return;
        setLoading(true);
        const supabase = createClient();

        try {
            const { data, error } = await supabase.functions.invoke('price-recommendation', {
                body: { product_name: productSearch },
            });

            if (error) throw error;
            const result = data as { recommendations: PriceRecommendation[] };
            setRecommendations(result.recommendations || []);
            if (result.recommendations?.length === 0) {
                toast.info('추천 데이터가 없습니다');
            }
        } catch {
            toast.error('단가 추천 조회 실패');
        }
        setLoading(false);
    }

    return (
        <div className="space-y-6 p-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <Sparkles className="h-6 w-6" />
                AI 단가 추천
            </h1>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <Input
                            placeholder="제품명 검색..."
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            className="flex-1"
                        />
                        <LoadingButton onClick={handleSearch} loading={loading}>
                            <DollarSign className="mr-2 h-4 w-4" />
                            추천 조회
                        </LoadingButton>
                    </div>
                </CardContent>
            </Card>

            {recommendations.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>추천 결과</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <DataTable columns={columns} data={recommendations} />
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
