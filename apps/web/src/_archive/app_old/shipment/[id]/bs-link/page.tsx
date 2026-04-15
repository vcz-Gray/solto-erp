'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Skeleton } from '@solto/ui';
import { ArrowRight, BookOpen, DollarSign, FileText } from 'lucide-react';
import { createClient } from '@solto/supabase/client';

interface BSLink {
    id: string;
    record_type: string;
    region: string;
    buying_amount: number;
    selling_amount: number;
    currency: string;
    approval_status: string;
    created_at: string;
}

interface APLink {
    id: string;
    transaction_type: string;
    amount: number;
    currency: string;
    status: string;
    due_date: string;
}

export default function ShipmentBSLinkPage() {
    const { id } = useParams<{ id: string }>();
    const [bsRecords, setBsRecords] = useState<BSLink[]>([]);
    const [apRecords, setApRecords] = useState<APLink[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        const supabase = createClient();

        Promise.all([
            supabase
                .from('buying_selling')
                .select(
                    'id, record_type, region, buying_amount, selling_amount, currency, approval_status, created_at',
                )
                .eq('shipment_id', id),
            supabase
                .from('accounts_payable')
                .select('id, transaction_type, amount, currency, status, due_date')
                .eq('shipment_id', id),
        ]).then(([bsRes, apRes]) => {
            setBsRecords((bsRes.data || []) as BSLink[]);
            setApRecords((apRes.data || []) as APLink[]);
            setLoading(false);
        });
    }, [id]);

    if (loading) {
        return (
            <div className="p-6 space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-32 w-full" />
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-semibold">출고 연동 현황</h1>
            <p className="text-sm text-muted-foreground">
                이 출고에서 자동 생성된 B&S 및 물품대 레코드입니다.
            </p>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                        <BookOpen className="size-4" />
                        B&S 레코드
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {bsRecords.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">
                            연결된 B&S 레코드가 없습니다
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {bsRecords.map((bs) => (
                                <div
                                    key={bs.id}
                                    className="flex items-center justify-between p-3 border rounded-lg"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline">{bs.record_type}</Badge>
                                            <Badge variant="secondary">{bs.region}</Badge>
                                            <Badge
                                                variant={
                                                    bs.approval_status === 'APPROVED'
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >
                                                {bs.approval_status}
                                            </Badge>
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            Buying: {bs.currency}{' '}
                                            {bs.buying_amount.toLocaleString()} / Selling:{' '}
                                            {bs.currency} {bs.selling_amount.toLocaleString()}
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href={`/bs/${bs.id}`}>
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                        <DollarSign className="size-4" />
                        물품대 레코드
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {apRecords.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-4 text-center">
                            연결된 물품대 레코드가 없습니다
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {apRecords.map((ap) => (
                                <div
                                    key={ap.id}
                                    className="flex items-center justify-between p-3 border rounded-lg"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Badge
                                                variant={
                                                    ap.transaction_type === 'RECEIVABLE'
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >
                                                {ap.transaction_type === 'RECEIVABLE'
                                                    ? '매출(미수금)'
                                                    : '매입(미지급금)'}
                                            </Badge>
                                            <Badge
                                                variant={
                                                    ap.status === 'PAID'
                                                        ? 'default'
                                                        : ap.status === 'OVERDUE'
                                                          ? 'destructive'
                                                          : 'outline'
                                                }
                                            >
                                                {ap.status}
                                            </Badge>
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {ap.currency} {ap.amount.toLocaleString()} · 만기:{' '}
                                            {ap.due_date}
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href={`/ap`}>
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
