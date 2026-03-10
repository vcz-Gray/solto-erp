'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getPITargets, createPI } from '@/actions/pi';
import { getActiveSeasons } from '@/actions/master-data';
import type { PITargetGroup, Brand, Season } from '@solto/shared';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Badge,
} from '@solto/ui';
import { toast } from 'sonner';

export default function PITargetsPage() {
    const router = useRouter();
    const [groups, setGroups] = useState<PITargetGroup[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState<string | null>(null);
    const [brandFilter, setBrandFilter] = useState<string>('ALL');
    const [seasonFilter, setSeasonFilter] = useState<string>('ALL');
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [selected, setSelected] = useState<Map<string, Set<string>>>(new Map());

    useEffect(() => {
        loadData();
    }, [brandFilter, seasonFilter, search]);

    async function loadData() {
        setLoading(true);
        try {
            const [groupData, seasonData] = await Promise.all([
                getPITargets({
                    brand: brandFilter !== 'ALL' ? (brandFilter as Brand) : undefined,
                    season_id: seasonFilter !== 'ALL' ? seasonFilter : undefined,
                    search: search || undefined,
                }),
                getActiveSeasons(),
            ]);
            setGroups(groupData);
            setSeasons(seasonData);
        } catch {
            /* ignore */
        }
        setLoading(false);
    }

    function toggleExpand(key: string) {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    }

    function toggleSelectAll(key: string, group: PITargetGroup) {
        setSelected((prev) => {
            const next = new Map(prev);
            const current = next.get(key) || new Set<string>();
            if (current.size === group.order_lines.length) {
                next.delete(key);
            } else {
                next.set(key, new Set(group.order_lines.map((l) => l.id)));
            }
            return next;
        });
    }

    function toggleSelectLine(key: string, lineId: string) {
        setSelected((prev) => {
            const next = new Map(prev);
            const current = new Set(next.get(key) || []);
            if (current.has(lineId)) current.delete(lineId);
            else current.add(lineId);
            if (current.size === 0) next.delete(key);
            else next.set(key, current);
            return next;
        });
    }

    async function handleCreatePI(group: PITargetGroup) {
        const key = `${group.supplier_name}__${group.brand}`;
        const selectedIds = selected.get(key);
        const ids =
            selectedIds && selectedIds.size > 0
                ? [...selectedIds]
                : group.order_lines.map((l) => l.id);

        if (!group.supplier_id) {
            toast.error('업체 정보가 없습니다');
            return;
        }

        const seasonId = group.order_lines[0]?.season_id;
        if (!seasonId) {
            toast.error('시즌 정보가 없습니다');
            return;
        }

        setCreating(key);
        const result = await createPI({
            supplier_id: group.supplier_id,
            season_id: seasonId,
            brand: group.brand,
            order_line_ids: ids,
            payment_terms: group.payment_terms,
        });
        setCreating(null);

        if (result.success) {
            toast.success(`PI ${(result.data as { pi_number: string }).pi_number} 생성 완료`);
            router.push(`/pi/${(result.data as { id: string }).id}`);
        } else {
            toast.error(result.message);
        }
    }

    const fmt = (n: number) =>
        n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">PI 대상 목록</h1>
                <Button variant="outline" size="sm" onClick={() => router.push('/pi/history')}>
                    PI 이력 보기
                </Button>
            </div>

            {/* 필터 */}
            <div className="flex gap-2">
                <Input
                    placeholder="업체명 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-48"
                />
                <Select value={brandFilter} onValueChange={setBrandFilter}>
                    <SelectTrigger className="w-28">
                        <SelectValue placeholder="브랜드" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        <SelectItem value="MK">MK</SelectItem>
                        <SelectItem value="COACH">Coach</SelectItem>
                        <SelectItem value="KS">KS</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={seasonFilter} onValueChange={setSeasonFilter}>
                    <SelectTrigger className="w-36">
                        <SelectValue placeholder="시즌" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">전체</SelectItem>
                        {seasons.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                                {s.code}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {loading ? (
                <div className="py-8 text-center text-sm text-gray-500">로딩 중...</div>
            ) : groups.length === 0 ? (
                <Card>
                    <CardContent className="py-8 text-center text-sm text-gray-500">
                        PI 발송 대상이 없습니다
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {groups.map((group) => {
                        const key = `${group.supplier_name}__${group.brand}`;
                        const isExpanded = expanded.has(key);
                        const selectedLines = selected.get(key) || new Set<string>();
                        const allSelected = selectedLines.size === group.order_lines.length;

                        return (
                            <Card key={key}>
                                <CardHeader
                                    className="cursor-pointer pb-2"
                                    onClick={() => toggleExpand(key)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs">
                                                {isExpanded ? '▼' : '▶'}
                                            </span>
                                            <CardTitle className="text-sm">
                                                {group.supplier_name}
                                            </CardTitle>
                                            <Badge variant="outline" className="text-xs">
                                                {group.brand}
                                            </Badge>
                                            {!group.contact_email && (
                                                <Badge variant="destructive" className="text-xs">
                                                    이메일 미등록
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-xs text-gray-500">
                                            <span>{group.line_count}건</span>
                                            <span>수량 {fmt(group.total_quantity)}</span>
                                            <span>금액 ${fmt(group.total_amount)}</span>
                                            <Button
                                                size="sm"
                                                disabled={creating === key}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleCreatePI(group);
                                                }}
                                            >
                                                {creating === key ? '생성 중...' : 'PI 생성'}
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                {isExpanded && (
                                    <CardContent className="pt-0">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-8">
                                                        <input
                                                            type="checkbox"
                                                            checked={allSelected}
                                                            onChange={() =>
                                                                toggleSelectAll(key, group)
                                                            }
                                                        />
                                                    </TableHead>
                                                    <TableHead>PO번호</TableHead>
                                                    <TableHead>제품명</TableHead>
                                                    <TableHead>칼라</TableHead>
                                                    <TableHead className="text-right">
                                                        수량
                                                    </TableHead>
                                                    <TableHead>단위</TableHead>
                                                    <TableHead className="text-right">
                                                        단가
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        합계
                                                    </TableHead>
                                                    <TableHead>납기일</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {group.order_lines.map((line) => (
                                                    <TableRow key={line.id}>
                                                        <TableCell>
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedLines.has(line.id)}
                                                                onChange={() =>
                                                                    toggleSelectLine(key, line.id)
                                                                }
                                                            />
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {line.po_number || '-'}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {line.product_name || '-'}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {line.color_name || '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right text-xs">
                                                            {fmt(line.quantity)}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {line.unit}
                                                        </TableCell>
                                                        <TableCell className="text-right text-xs">
                                                            ${line.selling_price?.toFixed(4) || '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right text-xs">
                                                            ${fmt(line.line_total)}
                                                        </TableCell>
                                                        <TableCell className="text-xs">
                                                            {line.supplier_requested_etd || '-'}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                )}
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
