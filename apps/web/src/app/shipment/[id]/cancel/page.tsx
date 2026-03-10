'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, Button, Textarea, Badge } from '@solto/ui';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { cancelShipment } from '@/actions/shipment';

export default function ShipmentCancelPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [reason, setReason] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleCancel = async () => {
        if (!id || !reason.trim()) {
            toast.error('취소 사유를 입력하세요');
            return;
        }
        setLoading(true);
        try {
            const result = await cancelShipment(id, reason);
            if (result.success) {
                toast.success('출고가 취소되었습니다. B&S 및 물품대 레코드도 함께 취소됩니다.');
                router.push('/shipment/history');
            } else {
                toast.error(result.message || '출고 취소에 실패했습니다');
            }
        } catch {
            toast.error('출고 취소 중 오류가 발생했습니다');
        } finally {
            setLoading(false);
            setShowConfirm(false);
        }
    };

    return (
        <div className="p-6 max-w-lg mx-auto space-y-6">
            <h1 className="text-2xl font-semibold">출고 취소</h1>

            <Card>
                <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                        <AlertTriangle className="size-4 text-destructive" />
                        취소 사유 입력
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="p-3 bg-destructive/10 rounded-lg text-sm text-destructive">
                        출고를 취소하면 다음이 자동 처리됩니다:
                        <ul className="list-disc ml-4 mt-1 space-y-1">
                            <li>오더라인 출고수량 복원</li>
                            <li>연결된 B&S 레코드 취소</li>
                            <li>연결된 물품대 레코드 취소</li>
                            <li>취소 이력 기록</li>
                        </ul>
                    </div>
                    <Textarea
                        placeholder="취소 사유를 입력하세요..."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows={4}
                    />
                    <Button
                        variant="destructive"
                        className="w-full"
                        onClick={() => setShowConfirm(true)}
                        disabled={!reason.trim()}
                    >
                        출고 취소
                    </Button>
                </CardContent>
            </Card>

            <ConfirmDialog
                open={showConfirm}
                onOpenChange={setShowConfirm}
                title="출고 취소 확인"
                description="이 출고를 정말 취소하시겠습니까? 이 작업은 되돌릴 수 없습니다."
                variant="destructive"
                confirmText="취소 확정"
                loading={loading}
                onConfirm={handleCancel}
            />
        </div>
    );
}
