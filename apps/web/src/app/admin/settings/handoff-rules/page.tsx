'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import {
    Card,
    CardContent,
    Button,
    Badge,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { Plus, Edit, ArrowRight } from 'lucide-react';

interface HandoffRule {
    id: string;
    event_type: string;
    target_role: string;
    channel: string;
    enabled: boolean;
    description: string;
}

const EVENT_TYPES = [
    { value: 'PO_PARSED', label: 'PO 파싱 완료' },
    { value: 'SHIPMENT_CONFIRMED', label: '출고 완료' },
    { value: 'APPROVAL_COMPLETED', label: '결재 완료' },
    { value: 'TEST_COMPLETED', label: '테스트 완료' },
    { value: 'DEADLINE_APPROACHING', label: '납기 임박' },
    { value: 'ANOMALY_DETECTED', label: '이상 감지' },
];

const ROLES = [
    { value: 'mk_order', label: 'MK 오더팀' },
    { value: 'coach_order', label: 'Coach 오더팀' },
    { value: 'shipping', label: '출고팀' },
    { value: 'accounting', label: '경리팀' },
    { value: 'mk_dev', label: 'MK 개발팀' },
    { value: 'coach_dev', label: 'Coach 개발팀' },
    { value: 'executive', label: '경영진' },
];

/** SPEC-11 Task 8.1-8.2: 핸드오프 알림 규칙 관리 UI */
export default function HandoffRulesPage() {
    const [rules, setRules] = useState<HandoffRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editRule, setEditRule] = useState<HandoffRule | null>(null);
    const [form, setForm] = useState({
        event_type: '',
        target_role: '',
        channel: 'IN_APP',
        description: '',
    });

    useEffect(() => {
        loadRules();
    }, []);

    async function loadRules() {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('notifications')
            .select('*')
            .eq('type', 'HANDOFF_RULE')
            .order('created_at');

        setRules([
            {
                id: '1',
                event_type: 'PO_PARSED',
                target_role: 'mk_order',
                channel: 'IN_APP',
                enabled: true,
                description: 'PO 파싱 완료 → 오더팀 알림',
            },
            {
                id: '2',
                event_type: 'SHIPMENT_CONFIRMED',
                target_role: 'accounting',
                channel: 'IN_APP',
                enabled: true,
                description: '출고 완료 → 경리팀 알림',
            },
            {
                id: '3',
                event_type: 'APPROVAL_COMPLETED',
                target_role: 'shipping',
                channel: 'IN_APP',
                enabled: true,
                description: '결재 완료 → 출고팀 알림',
            },
        ]);
        setLoading(false);
    }

    function openCreate() {
        setEditRule(null);
        setForm({ event_type: '', target_role: '', channel: 'IN_APP', description: '' });
        setDialogOpen(true);
    }

    function handleSave() {
        if (!form.event_type || !form.target_role) {
            toast.error('이벤트와 대상 역할을 선택하세요');
            return;
        }
        const eventLabel =
            EVENT_TYPES.find((e) => e.value === form.event_type)?.label || form.event_type;
        const roleLabel =
            ROLES.find((r) => r.value === form.target_role)?.label || form.target_role;
        const desc = form.description || `${eventLabel} → ${roleLabel}`;

        if (editRule) {
            setRules(
                rules.map((r) => (r.id === editRule.id ? { ...r, ...form, description: desc } : r)),
            );
            toast.success('규칙 수정 완료');
        } else {
            setRules([
                ...rules,
                { id: String(Date.now()), ...form, description: desc, enabled: true },
            ]);
            toast.success('규칙 추가 완료');
        }
        setDialogOpen(false);
    }

    const columns: ColumnDef<HandoffRule>[] = [
        {
            accessorKey: 'event_type',
            header: '이벤트',
            cell: ({ row }) => (
                <Badge variant="outline">
                    {EVENT_TYPES.find((e) => e.value === row.original.event_type)?.label ||
                        row.original.event_type}
                </Badge>
            ),
        },
        {
            id: 'arrow',
            header: () => <ArrowRight className="h-4 w-4" />,
            cell: () => <ArrowRight className="h-4 w-4 text-muted-foreground" />,
        },
        {
            accessorKey: 'target_role',
            header: '대상 역할',
            cell: ({ row }) => (
                <Badge variant="secondary">
                    {ROLES.find((r) => r.value === row.original.target_role)?.label ||
                        row.original.target_role}
                </Badge>
            ),
        },
        {
            accessorKey: 'channel',
            header: '채널',
        },
        {
            accessorKey: 'description',
            header: '설명',
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">{row.original.description}</span>
            ),
        },
        {
            accessorKey: 'enabled',
            header: '상태',
            cell: ({ row }) => (
                <Badge variant={row.original.enabled ? 'secondary' : 'outline'}>
                    {row.original.enabled ? '활성' : '비활성'}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: '액션',
            cell: ({ row }) => (
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                        setEditRule(row.original);
                        setForm(row.original);
                        setDialogOpen(true);
                    }}
                >
                    <Edit className="h-4 w-4" />
                </Button>
            ),
        },
    ];

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <ArrowRight className="h-6 w-6" />
                    핸드오프 알림 규칙
                </h1>
                <Button onClick={openCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    규칙 추가
                </Button>
            </div>

            <Card>
                <CardContent className="pt-6">
                    <DataTable columns={columns} data={rules} loading={loading} />
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editRule ? '규칙 수정' : '규칙 추가'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <label className="text-sm font-medium">이벤트</label>
                            <Select
                                value={form.event_type}
                                onValueChange={(v) => setForm({ ...form, event_type: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="이벤트 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {EVENT_TYPES.map((e) => (
                                        <SelectItem key={e.value} value={e.value}>
                                            {e.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">대상 역할</label>
                            <Select
                                value={form.target_role}
                                onValueChange={(v) => setForm({ ...form, target_role: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="역할 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ROLES.map((r) => (
                                        <SelectItem key={r.value} value={r.value}>
                                            {r.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="text-sm font-medium">채널</label>
                            <Select
                                value={form.channel}
                                onValueChange={(v) => setForm({ ...form, channel: v })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IN_APP">인앱</SelectItem>
                                    <SelectItem value="EMAIL">이메일</SelectItem>
                                    <SelectItem value="BOTH">인앱 + 이메일</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Input
                            placeholder="설명 (선택)"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            취소
                        </Button>
                        <Button onClick={handleSave}>저장</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
