'use client';

/**
 * 제품 코드 관리 — D09 Screen M2.4
 * 참조: D06 §3.2 Description 정규화 엔진
 *       D04 §8.1 token_dictionary
 *       S01 §1.2 (Description 정규화 규칙)
 *       INT-001 "업체마다 이름이 다 틀리고..."
 *       INT-006 §48 (MK 약어 조합 규칙)
 */

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
    MOCK_TOKEN_DICTIONARY,
    MOCK_UNMATCHED_QUEUE,
    TOKEN_CATEGORIES,
    type MockTokenDictItem,
} from '@/lib/mock-data';

const pendingCount = MOCK_UNMATCHED_QUEUE.filter((q) => q.status === 'PENDING').length;

const CATEGORY_COLORS: Record<string, string> = {
    BRAND_PREFIX: 'badge-purple',
    PRODUCT_TYPE: 'badge-blue',
    QUALITY: 'badge-cyan',
    THICKNESS: 'badge-green',
    WIDTH: 'badge-green',
    SIDED: 'badge-yellow',
    BACKING: 'badge-orange',
    PATTERN: 'badge-pink',
    MODIFIER: 'badge-red',
    SEPARATOR: 'badge-gray',
};

export default function NormalizationDictionaryPage() {
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('전체');
    const [editingToken, setEditingToken] = useState<MockTokenDictItem | null>(null);

    const filtered = useMemo(
        () =>
            MOCK_TOKEN_DICTIONARY.filter((t) => {
                if (categoryFilter !== '전체' && t.category !== categoryFilter) return false;
                if (search) {
                    const s = search.toLowerCase();
                    return (
                        t.token.toLowerCase().includes(s) ||
                        t.normalized_form.toLowerCase().includes(s) ||
                        t.synonyms.some((syn) => syn.toLowerCase().includes(s))
                    );
                }
                return true;
            }).sort((a, b) => b.priority - a.priority),
        [search, categoryFilter],
    );

    // 카테고리별 통계
    const categoryStats = useMemo(() => {
        const stats = new Map<string, number>();
        for (const t of MOCK_TOKEN_DICTIONARY) {
            stats.set(t.category, (stats.get(t.category) ?? 0) + 1);
        }
        return stats;
    }, []);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">제품 코드 관리</h1>
                    <p className="text-sm text-muted-foreground mt-1">SP별 원단명 매핑 사전 관리</p>
                </div>
                <div className="flex gap-2">
                    <Link
                        href="/product-codes/queue"
                        className={`erp-btn h-8 px-3.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center select-none ${
                            pendingCount > 0
                                ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm'
                                : 'border bg-card text-muted-foreground pointer-events-none opacity-50'
                        }`}
                    >
                        {pendingCount > 0 ? `매칭 필요 (${pendingCount}건)` : '미매칭 없음'}
                    </Link>
                    <button className="erp-btn-primary">+ 코드 추가</button>
                    <button className="erp-btn-secondary">Excel 내보내기</button>
                </div>
            </div>

            {/* 카테고리 요약 카드 */}
            <div className="flex gap-2 flex-wrap">
                {TOKEN_CATEGORIES.map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setCategoryFilter(categoryFilter === cat ? '전체' : cat)}
                        className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
                            categoryFilter === cat
                                ? (CATEGORY_COLORS[cat] ?? 'bg-gray-200')
                                : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                        }`}
                    >
                        {cat} ({categoryStats.get(cat) ?? 0})
                    </button>
                ))}
                {categoryFilter !== '전체' && (
                    <button
                        onClick={() => setCategoryFilter('전체')}
                        className="px-3 py-1.5 rounded-full text-xs bg-red-50 text-red-600 hover:bg-red-100"
                    >
                        필터 해제
                    </button>
                )}
            </div>

            {/* 검색 */}
            <div className="flex gap-2 items-center">
                <div className="relative flex-1 max-w-sm">
                    <input
                        type="text"
                        placeholder="토큰/정규화형태/동의어 검색..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="erp-input w-full"
                    />
                </div>
                <span className="text-xs text-muted-foreground">
                    총 {filtered.length}건 (전체 {MOCK_TOKEN_DICTIONARY.length}건)
                </span>
            </div>

            {/* 토큰 테이블 */}
            <div className="card-elevated overflow-x-auto">
                <table className="erp-table">
                    <thead>
                        <tr>
                            <th className="text-left">토큰</th>
                            <th className="text-left">카테고리</th>
                            <th className="text-left">정규화 형태</th>
                            <th className="text-left">동의어</th>
                            <th className="text-right">우선순위</th>
                            <th className="text-center">상태</th>
                            <th className="text-center">작업</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((token) => (
                            <tr key={token.id} className="">
                                <td className="p-2 font-mono font-bold">{token.token}</td>
                                <td className="">
                                    <span
                                        className={`badge-status ${CATEGORY_COLORS[token.category] ?? 'bg-gray-100'}`}
                                    >
                                        {token.category}
                                    </span>
                                </td>
                                <td className="cell-mono">{token.normalized_form}</td>
                                <td className="">
                                    <div className="flex gap-1 flex-wrap">
                                        {token.synonyms.map((syn) => (
                                            <span key={syn} className="badge-status bg-muted">
                                                {syn}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="text-right">
                                    <span
                                        className={`badge-status font-mono ${
                                            token.priority >= 10
                                                ? 'bg-red-50 text-red-600'
                                                : token.priority >= 5
                                                  ? 'bg-yellow-50 text-yellow-600'
                                                  : 'bg-gray-50 text-gray-600'
                                        }`}
                                    >
                                        {token.priority}
                                    </span>
                                </td>
                                <td className="text-center">
                                    <span
                                        className={`badge-status ${
                                            token.is_active
                                                ? 'badge-green'
                                                : 'bg-gray-100 text-gray-500'
                                        }`}
                                    >
                                        {token.is_active ? '활성' : '비활성'}
                                    </span>
                                </td>
                                <td className="text-center">
                                    <button
                                        onClick={() => setEditingToken(token)}
                                        className="text-xs text-primary hover:underline"
                                    >
                                        편집
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* 편집 패널 (간단한 모달 대용) */}
            {editingToken && (
                <div
                    className="fixed inset-0 bg-black/30 flex items-center justify-center z-50"
                    onClick={() => setEditingToken(null)}
                >
                    <div
                        className="bg-background rounded-lg border shadow-lg p-6 w-[480px] space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold">토큰 편집: {editingToken.token}</h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <label className="text-xs text-muted-foreground">토큰</label>
                                <input
                                    className="h-8 w-full rounded border px-2 text-sm"
                                    defaultValue={editingToken.token}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground">카테고리</label>
                                <select
                                    className="h-8 w-full rounded border px-2 text-sm"
                                    defaultValue={editingToken.category}
                                >
                                    {TOKEN_CATEGORIES.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground">정규화 형태</label>
                                <input
                                    className="h-8 w-full rounded border px-2 text-sm"
                                    defaultValue={editingToken.normalized_form}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground">우선순위</label>
                                <input
                                    type="number"
                                    className="h-8 w-full rounded border px-2 text-sm"
                                    defaultValue={editingToken.priority}
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="text-xs text-muted-foreground">
                                    동의어 (쉼표 구분)
                                </label>
                                <input
                                    className="h-8 w-full rounded border px-2 text-sm"
                                    defaultValue={editingToken.synonyms.join(', ')}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setEditingToken(null)}
                                className="h-8 px-4 rounded border text-sm hover:bg-muted"
                            >
                                취소
                            </button>
                            <button
                                onClick={() => {
                                    alert('저장 (목업)');
                                    setEditingToken(null);
                                }}
                                className="h-8 px-4 rounded bg-primary text-primary-foreground text-sm"
                            >
                                저장
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="text-xs text-muted-foreground">
                ※ 우선순위: 높을수록 먼저 매칭. BRAND_PREFIX(15) &gt; PRODUCT_TYPE(7~10) &gt;
                QUALITY(5) &gt; 기타(2~4)
            </div>
        </div>
    );
}
