'use client';

import { useEffect, useState, useCallback } from 'react';
import {
    searchTokens,
    createToken,
    updateToken,
    deactivateToken,
    type TokenRow,
} from '@/actions/normalization';

const CATEGORIES = [
    'brand_prefix',
    'product_type',
    'quality',
    'thickness',
    'width',
    'sided',
    'backing',
    'pattern',
    'modifier',
    'separator',
] as const;

function TokenFormDialog({
    open,
    token,
    onClose,
    onSaved,
}: {
    open: boolean;
    token: TokenRow | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSaving(true);
        setError('');

        const fd = new FormData(e.currentTarget);
        const synonymsRaw = (fd.get('synonyms') as string) || '';
        const payload: Record<string, unknown> = {
            token: fd.get('token') as string,
            category: fd.get('category') as string,
            canonical_form: (fd.get('canonical_form') as string) || null,
            synonyms: synonymsRaw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            priority: Number(fd.get('priority') || 0),
        };

        const result = token ? await updateToken(token.id, payload) : await createToken(payload);

        setSaving(false);
        if (!result.success) {
            setError(result.message);
            return;
        }
        onSaved();
        onClose();
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="w-full max-w-md rounded bg-white p-5 shadow-lg">
                <h3 className="mb-3 text-sm font-semibold text-gray-900">
                    {token ? '토큰 수정' : '토큰 등록'}
                </h3>
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">토큰 *</span>
                        <input
                            name="token"
                            defaultValue={token?.token ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">카테고리 *</span>
                        <select
                            name="category"
                            defaultValue={token?.category ?? ''}
                            required
                            className="rounded border px-2 py-1"
                        >
                            <option value="">선택</option>
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">정규형</span>
                        <input
                            name="canonical_form"
                            defaultValue={token?.canonical_form ?? ''}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-gray-600">우선순위</span>
                        <input
                            name="priority"
                            type="number"
                            defaultValue={token?.priority ?? 0}
                            className="rounded border px-2 py-1"
                        />
                    </label>
                    <label className="col-span-2 flex flex-col gap-1">
                        <span className="text-gray-600">동의어 (쉼표 구분)</span>
                        <input
                            name="synonyms"
                            defaultValue={token?.synonyms?.join(', ') ?? ''}
                            className="rounded border px-2 py-1"
                            placeholder="SIG, SIGNA"
                        />
                    </label>
                    <div className="col-span-2 flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded border px-3 py-1 text-gray-600 hover:bg-gray-50"
                        >
                            취소
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {saving ? '저장 중...' : '저장'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function DictionaryPage() {
    const [tokens, setTokens] = useState<TokenRow[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editToken, setEditToken] = useState<TokenRow | null>(null);
    const pageSize = 50;

    const fetchTokens = useCallback(async () => {
        setLoading(true);
        const result = await searchTokens(query, page, pageSize);
        if (result.success) {
            setTokens(result.data.data);
            setTotal(result.data.total);
        }
        setLoading(false);
    }, [query, page]);

    useEffect(() => {
        fetchTokens();
    }, [fetchTokens]);

    async function handleDeactivate(id: string) {
        if (!window.confirm('이 토큰을 비활성화하시겠습니까?')) return;
        await deactivateToken(id);
        fetchTokens();
    }

    const totalPages = Math.ceil(total / pageSize);

    return (
        <div className="p-4">
            <div className="mb-3 flex items-center justify-between">
                <h1 className="text-lg font-semibold text-gray-900">토큰 사전 관리</h1>
                <button
                    onClick={() => {
                        setEditToken(null);
                        setFormOpen(true);
                    }}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                >
                    + 토큰 등록
                </button>
            </div>
            <div className="mb-3">
                <input
                    placeholder="검색 (토큰, 정규형, 카테고리)"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                    }}
                    className="w-64 rounded border px-2 py-1 text-xs"
                />
            </div>
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : tokens.length === 0 ? (
                <p className="text-xs text-gray-500">토큰이 없습니다.</p>
            ) : (
                <>
                    <table className="w-full text-xs">
                        <thead>
                            <tr className="border-b text-gray-600">
                                <th className="pb-2 text-left">토큰</th>
                                <th className="pb-2 text-left">카테고리</th>
                                <th className="pb-2 text-left">정규형</th>
                                <th className="pb-2 text-left">동의어</th>
                                <th className="pb-2 text-left">우선순위</th>
                                <th className="pb-2 text-left">상태</th>
                                <th className="pb-2 text-left">액션</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tokens.map((t) => (
                                <tr key={t.id} className="border-b hover:bg-gray-50">
                                    <td className="py-1.5 font-mono">{t.token}</td>
                                    <td className="py-1.5">{t.category}</td>
                                    <td className="py-1.5">{t.canonical_form ?? '-'}</td>
                                    <td className="py-1.5">
                                        {t.synonyms.length > 0 ? t.synonyms.join(', ') : '-'}
                                    </td>
                                    <td className="py-1.5">{t.priority}</td>
                                    <td className="py-1.5">
                                        <span
                                            className={`rounded px-1.5 py-0.5 ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
                                        >
                                            {t.is_active ? 'ACTIVE' : 'INACTIVE'}
                                        </span>
                                    </td>
                                    <td className="space-x-1 py-1.5">
                                        <button
                                            onClick={() => {
                                                setEditToken(t);
                                                setFormOpen(true);
                                            }}
                                            className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                        >
                                            수정
                                        </button>
                                        {t.is_active && (
                                            <button
                                                onClick={() => handleDeactivate(t.id)}
                                                className="rounded border px-2 py-0.5 text-red-600 hover:bg-red-50"
                                            >
                                                비활성화
                                            </button>
                                        )}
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
            <TokenFormDialog
                open={formOpen}
                token={editToken}
                onClose={() => setFormOpen(false)}
                onSaved={fetchTokens}
            />
        </div>
    );
}
