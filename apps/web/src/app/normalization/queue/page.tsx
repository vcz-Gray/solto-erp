'use client';

import { useEffect, useState, useCallback } from 'react';
import {
    getConfirmationQueue,
    approveMatch,
    rejectMatch,
    batchApproveMatches,
    type ConfirmationQueueItem,
} from '@/actions/normalization';

export default function QueuePage() {
    const [items, setItems] = useState<ConfirmationQueueItem[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const pageSize = 50;

    const fetchQueue = useCallback(async () => {
        setLoading(true);
        const result = await getConfirmationQueue(page, pageSize);
        if (result.success) {
            setItems(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [page]);

    useEffect(() => {
        fetchQueue();
    }, [fetchQueue]);

    async function handleApprove(aliasId: string) {
        await approveMatch(aliasId);
        fetchQueue();
    }

    async function handleReject(aliasId: string) {
        if (!window.confirm('이 매칭을 거부하시겠습니까?')) return;
        await rejectMatch(aliasId);
        fetchQueue();
    }

    async function handleBatchApprove() {
        if (selected.size === 0) return;
        await batchApproveMatches(Array.from(selected));
        setSelected(new Set());
        fetchQueue();
    }

    function toggleSelect(id: string) {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function toggleAll() {
        if (selected.size === items.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(items.map((i) => i.alias_id)));
        }
    }

    const totalPages = Math.ceil(total / pageSize);

    function confidenceColor(c: number) {
        if (c >= 0.85) return 'bg-green-100 text-green-700';
        if (c >= 0.7) return 'bg-yellow-100 text-yellow-700';
        return 'bg-red-100 text-red-700';
    }

    return (
        <div className="p-4">
            <div className="mb-3 flex items-center justify-between">
                <h1 className="text-lg font-semibold text-gray-900">매칭 확인 큐</h1>
                <div className="flex gap-2">
                    {selected.size > 0 && (
                        <button
                            onClick={handleBatchApprove}
                            className="rounded bg-green-600 px-3 py-1 text-xs text-white hover:bg-green-700"
                        >
                            선택 일괄 승인 ({selected.size})
                        </button>
                    )}
                    <span className="text-xs text-gray-500">미확인 {total}건</span>
                </div>
            </div>
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : items.length === 0 ? (
                <p className="text-xs text-gray-500">확인 대기 중인 매칭이 없습니다.</p>
            ) : (
                <>
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="border-b text-gray-600">
                                <th className="pb-2 text-left">
                                    <input
                                        type="checkbox"
                                        checked={selected.size === items.length}
                                        onChange={toggleAll}
                                    />
                                </th>
                                <th className="pb-2 text-left">원본 Description</th>
                                <th className="pb-2 text-left">매칭 제품</th>
                                <th className="pb-2 text-left">내부코드</th>
                                <th className="pb-2 text-left">Confidence</th>
                                <th className="pb-2 text-left">등록일</th>
                                <th className="pb-2 text-left">액션</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item) => (
                                <tr key={item.alias_id} className="border-b hover:bg-gray-50">
                                    <td className="py-1.5">
                                        <input
                                            type="checkbox"
                                            checked={selected.has(item.alias_id)}
                                            onChange={() => toggleSelect(item.alias_id)}
                                        />
                                    </td>
                                    <td
                                        className="py-1.5 max-w-[200px] truncate"
                                        title={item.alias_name}
                                    >
                                        {item.alias_name}
                                    </td>
                                    <td className="py-1.5">{item.product_name}</td>
                                    <td className="py-1.5 font-mono">{item.internal_code}</td>
                                    <td className="py-1.5">
                                        <span
                                            className={`rounded px-1.5 py-0.5 ${confidenceColor(item.confidence)}`}
                                        >
                                            {(item.confidence * 100).toFixed(0)}%
                                        </span>
                                    </td>
                                    <td className="py-1.5">
                                        {new Date(item.created_at).toLocaleDateString('ko-KR')}
                                    </td>
                                    <td className="space-x-1 py-1.5">
                                        <button
                                            onClick={() => handleApprove(item.alias_id)}
                                            className="rounded border px-2 py-0.5 text-green-600 hover:bg-green-50"
                                        >
                                            승인
                                        </button>
                                        <button
                                            onClick={() => handleReject(item.alias_id)}
                                            className="rounded border px-2 py-0.5 text-red-600 hover:bg-red-50"
                                        >
                                            거부
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {totalPages > 1 && (
                        <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                            <span>총 {total}건</span>
                            <div className="flex gap-1">
                                <button
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => p - 1)}
                                    className="rounded border px-2 py-1 disabled:opacity-40"
                                >
                                    이전
                                </button>
                                <span className="px-2 py-1">
                                    {page} / {totalPages}
                                </span>
                                <button
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((p) => p + 1)}
                                    className="rounded border px-2 py-1 disabled:opacity-40"
                                >
                                    다음
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
