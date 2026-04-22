'use client';

/**
 * 아이템 마스터 — D09 Screen M1.4
 * 참조: D04 §1 items/item_aliases/color_variants
 *       S01 전체, VNP-014(1,013행 스펙), INT-005
 *
 * ★ 레퍼런스 구현: Server Action + useAction 훅 + 로딩/에러/빈 상태
 *   다른 페이지를 DB 연결할 때 이 파일을 패턴으로 참조
 */

import { useState, useEffect } from 'react';
import { getItems, getItemDetail } from '@/actions/master-data';
import { useAction } from '@/lib/use-action';
import type { Tables } from '@solto/supabase';
import { Loader2, PackageSearch } from 'lucide-react';

// DB 타입 alias
type Item = Tables<'items'>;
type ItemAlias = Tables<'item_aliases'>;
type ColorVariant = Tables<'color_variants'>;

interface ItemDetail {
    item: Item;
    aliases: ItemAlias[];
    colors: ColorVariant[];
}

const MATERIAL_OPTIONS = ['전체', 'PVC', 'PU', 'GP4'] as const;
const STATUS_OPTIONS = ['전체', 'ACTIVE', 'INACTIVE', 'DISCONTINUED'] as const;
const STATUS_BADGE: Record<string, string> = {
    ACTIVE: 'badge-green',
    INACTIVE: 'badge-gray',
    DISCONTINUED: 'badge-red',
};

export default function MasterItemsPage() {
    const [search, setSearch] = useState('');
    const [materialFilter, setMaterialFilter] = useState('전체');
    const [statusFilter, setStatusFilter] = useState('전체');
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

    // ① 목록 조회 — Server Action 호출
    const {
        data: listData,
        loading: listLoading,
        error: listError,
        execute: fetchList,
    } = useAction(getItems, {
        initialInput: {},
        autoFetch: true,
    });

    // ② 필터 변경 시 재조회
    useEffect(() => {
        fetchList({
            search: search || undefined,
            material_type: materialFilter !== '전체' ? materialFilter : undefined,
            status: statusFilter !== '전체' ? statusFilter : undefined,
        });
    }, [search, materialFilter, statusFilter]);

    // ③ 상세 조회 — 아이템 클릭 시
    const { data: detail, loading: detailLoading, execute: fetchDetail } = useAction(getItemDetail);

    const handleSelectItem = (itemId: string) => {
        setSelectedItemId(itemId);
        fetchDetail({ item_id: itemId });
    };

    const items = listData?.items ?? [];
    const total = listData?.total ?? 0;

    return (
        <div className="p-6 space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight">아이템 마스터</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        원단 아이템, Alias, 컬러 정보를 통합 관리합니다
                    </p>
                </div>
                <div className="flex gap-2">
                    <button className="erp-btn-primary">+ 아이템 추가</button>
                    <button className="erp-btn-secondary">Excel 가져오기</button>
                    <button className="erp-btn-secondary">Excel 내보내기</button>
                </div>
            </div>

            {/* 필터 */}
            <div className="flex gap-2 items-center">
                <input
                    type="text"
                    placeholder="아이템명/코드 검색..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="erp-input flex-1 max-w-sm"
                />
                <select
                    value={materialFilter}
                    onChange={(e) => setMaterialFilter(e.target.value)}
                    className="erp-select"
                >
                    {MATERIAL_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                            {m === '전체' ? '소재' : m}
                        </option>
                    ))}
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="erp-select"
                >
                    {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                            {s === '전체' ? '상태' : s}
                        </option>
                    ))}
                </select>
                <span className="text-xs text-muted-foreground ml-auto">
                    {listLoading ? '조회 중...' : `${total}건`}
                </span>
            </div>

            {/* 에러 상태 */}
            {listError && (
                <div className="card-elevated p-4 border-red-200 bg-red-50 text-red-700 text-sm">
                    데이터 조회 실패: {listError}
                    <button onClick={() => fetchList({})} className="ml-2 underline">
                        재시도
                    </button>
                </div>
            )}

            <div className="flex gap-5">
                {/* 테이블 */}
                <div className="flex-1 card-elevated overflow-hidden">
                    {listLoading ? (
                        // 로딩 상태
                        <div className="flex items-center justify-center py-20 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin mr-2" />
                            <span className="text-sm">아이템 목록을 불러오는 중...</span>
                        </div>
                    ) : items.length === 0 ? (
                        // 빈 상태
                        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                            <PackageSearch className="h-10 w-10 mb-3 opacity-40" />
                            <p className="text-sm font-medium">아이템이 없습니다</p>
                            <p className="text-xs mt-1">
                                검색 조건을 변경하거나 새 아이템을 추가하세요
                            </p>
                        </div>
                    ) : (
                        // 데이터 테이블
                        <div className="overflow-x-auto">
                            <table className="erp-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>통칭</th>
                                        <th className="text-center">소재</th>
                                        <th className="text-right">두께(MM)</th>
                                        <th className="text-right">폭(CM)</th>
                                        <th>HS코드</th>
                                        <th className="text-center">원산지</th>
                                        <th className="text-center">상태</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item) => (
                                        <tr
                                            key={item.item_id}
                                            className={`cursor-pointer ${selectedItemId === item.item_id ? 'row-selected' : ''}`}
                                            onClick={() => handleSelectItem(item.item_id)}
                                        >
                                            <td className="cell-mono">{item.item_id}</td>
                                            <td className="font-medium">{item.common_name}</td>
                                            <td className="text-center">
                                                <span className="badge-status badge-blue">
                                                    {item.material_type}
                                                </span>
                                            </td>
                                            <td className="text-right cell-mono">
                                                {item.thickness_mm?.toFixed(2) ?? '-'}
                                            </td>
                                            <td className="text-right cell-mono">
                                                {item.full_width_cm ?? '-'}
                                            </td>
                                            <td className="cell-mono">{item.hs_code}</td>
                                            <td className="text-center">
                                                {item.country_of_origin}
                                            </td>
                                            <td className="text-center">
                                                <span
                                                    className={`badge-status ${STATUS_BADGE[item.status ?? ''] ?? 'badge-gray'}`}
                                                >
                                                    {item.status ?? '-'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* 상세 패널 — 아이템 클릭 시 */}
                {selectedItemId && (
                    <div className="w-96 space-y-4 shrink-0">
                        {detailLoading ? (
                            <div className="card-elevated p-8 flex items-center justify-center text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                <span className="text-sm">상세 정보 로딩...</span>
                            </div>
                        ) : detail ? (
                            <>
                                {/* 기본 정보 */}
                                <div className="card-elevated p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold">기본 정보</h3>
                                        <button
                                            onClick={() => setSelectedItemId(null)}
                                            className="erp-btn-secondary h-6 px-2 text-[11px]"
                                        >
                                            닫기
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                                        <div>
                                            <span className="text-muted-foreground">ID:</span>{' '}
                                            <span className="cell-mono">{detail.item.item_id}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">소재:</span>{' '}
                                            <span className="badge-status badge-blue">
                                                {detail.item.material_type}
                                            </span>
                                        </div>
                                        <div className="col-span-2">
                                            <span className="text-muted-foreground">통칭:</span>{' '}
                                            <span className="font-medium">
                                                {detail.item.common_name}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">두께:</span>{' '}
                                            {detail.item.thickness_mm ?? '-'}mm
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">폭:</span>{' '}
                                            {detail.item.full_width_cm ?? '-'}cm
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">배킹:</span>{' '}
                                            {detail.item.backing_type ?? '-'}
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">원산지:</span>{' '}
                                            {detail.item.country_of_origin}
                                        </div>
                                        <div className="col-span-2">
                                            <span className="text-muted-foreground">조성:</span>{' '}
                                            {detail.item.composition ?? '-'}
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">HS코드:</span>{' '}
                                            <span className="cell-mono">{detail.item.hs_code}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">상태:</span>{' '}
                                            <span
                                                className={`badge-status ${STATUS_BADGE[detail.item.status ?? ''] ?? 'badge-gray'}`}
                                            >
                                                {detail.item.status ?? '-'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">M/롤:</span>{' '}
                                            {detail.item.m_per_roll ?? '-'}M
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">KG/롤:</span>{' '}
                                            {detail.item.kg_per_roll ?? '-'}kg
                                        </div>
                                    </div>
                                </div>

                                {/* Alias 목록 */}
                                <div className="card-elevated p-4 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold">
                                            Alias ({detail.aliases.length})
                                        </h3>
                                        <button className="text-xs text-primary hover:underline">
                                            + 추가
                                        </button>
                                    </div>
                                    {detail.aliases.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">
                                            등록된 Alias가 없습니다
                                        </p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {detail.aliases.map((alias) => (
                                                <div
                                                    key={alias.alias_id}
                                                    className="flex items-center justify-between text-xs px-2.5 py-2 rounded-lg bg-muted/40"
                                                >
                                                    <span className="cell-mono font-medium">
                                                        {alias.alias_name ??
                                                            alias.alias_code ??
                                                            '-'}
                                                    </span>
                                                    <div className="flex gap-1.5">
                                                        <span className="badge-status badge-blue">
                                                            {alias.context_type}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            {alias.context_id}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* 연결된 컬러 */}
                                <div className="card-elevated p-4 space-y-2">
                                    <h3 className="text-sm font-semibold">
                                        컬러 ({detail.colors.length})
                                    </h3>
                                    {detail.colors.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">
                                            등록된 컬러가 없습니다
                                        </p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {detail.colors.map((color) => (
                                                <div
                                                    key={color.color_id}
                                                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-card text-xs hover:shadow-sm transition-shadow"
                                                >
                                                    <span className="font-medium">
                                                        {color.color_name_en}
                                                    </span>
                                                    {color.coach_p_code && (
                                                        <span className="text-muted-foreground cell-mono">
                                                            {color.coach_p_code}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : null}
                    </div>
                )}
            </div>
        </div>
    );
}
