'use client';

import { useEffect, useState, useCallback } from 'react';
import { Button } from '@solto/ui/components/ui/button';
import { Input } from '@solto/ui/components/ui/input';
import { Label } from '@solto/ui/components/ui/label';

function Switch({
    checked,
    onCheckedChange,
}: {
    checked: boolean;
    onCheckedChange: (v: boolean) => void;
}) {
    return (
        <button
            role="switch"
            aria-checked={checked}
            onClick={() => onCheckedChange(!checked)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${checked ? 'bg-primary' : 'bg-muted'}`}
        >
            <span
                className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`}
            />
        </button>
    );
}
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@solto/ui/components/ui/dialog';
import { VirtualDataTable } from '@solto/ui';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { createClient } from '@solto/supabase/client';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Filter } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';

interface EmailRule {
    id: string;
    rule_name: string;
    sender_pattern: string | null;
    subject_pattern: string | null;
    category: string;
    auto_action: string | null;
    priority: number;
    enabled: boolean;
}

const CATEGORIES = ['PO', 'COLOR_COMMENT', 'DELIVERY_REQUEST', 'CALLOUT', 'GENERAL'];
const ACTIONS = [
    { value: 'NONE', label: '없음' },
    { value: 'AUTO_PARSE', label: '자동 파싱' },
    { value: 'NOTIFY', label: '알림 발송' },
    { value: 'AUTO_CLASSIFY', label: '자동 분류' },
];

export default function EmailRulesPage() {
    const [rules, setRules] = useState<EmailRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editRule, setEditRule] = useState<EmailRule | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [form, setForm] = useState({
        rule_name: '',
        sender_pattern: '',
        subject_pattern: '',
        category: 'GENERAL',
        auto_action: 'NONE',
        priority: '10',
    });
    const supabase = createClient();

    const load = useCallback(async () => {
        setLoading(true);
        const { data } = await supabase.from('email_rules').select('*').order('priority');
        setRules(
            (data || []).map((row) => ({
                id: row.id,
                rule_name: row.rule_name,
                sender_pattern: row.sender_pattern ?? null,
                subject_pattern: row.subject_keywords?.[0] ?? null,
                category: row.category,
                auto_action: null,
                priority: row.priority ?? 10,
                enabled: row.is_active ?? true,
            })),
        );
        setLoading(false);
    }, [supabase]);

    useEffect(() => {
        load();
    }, [load]);

    const openEdit = (rule: EmailRule) => {
        setEditRule(rule);
        setForm({
            rule_name: rule.rule_name,
            sender_pattern: rule.sender_pattern || '',
            subject_pattern: rule.subject_pattern || '',
            category: rule.category,
            auto_action: rule.auto_action || 'NONE',
            priority: String(rule.priority),
        });
        setShowForm(true);
    };

    const handleSave = async () => {
        const data = {
            rule_name: form.rule_name,
            sender_pattern: form.sender_pattern || null,
            subject_keywords: form.subject_pattern ? [form.subject_pattern] : null,
            category: form.category,
            priority: Number(form.priority) || 10,
        };
        if (editRule) {
            await supabase.from('email_rules').update(data).eq('id', editRule.id);
        } else {
            await supabase.from('email_rules').insert({ ...data, is_active: true });
        }
        toast(editRule ? '규칙 수정 완료' : '규칙 생성 완료');
        setShowForm(false);
        setEditRule(null);
        setForm({
            rule_name: '',
            sender_pattern: '',
            subject_pattern: '',
            category: 'GENERAL',
            auto_action: 'NONE',
            priority: '10',
        });
        load();
    };

    const handleDelete = async () => {
        if (!deleteId) return;
        await supabase.from('email_rules').delete().eq('id', deleteId);
        setDeleteId(null);
        toast('규칙 삭제 완료');
        load();
    };

    const toggleEnabled = async (id: string, enabled: boolean) => {
        await supabase.from('email_rules').update({ is_active: !enabled }).eq('id', id);
        load();
    };

    const columns: ColumnDef<EmailRule>[] = [
        {
            accessorKey: 'priority',
            header: '우선순위',
            cell: ({ row }) => <span className="text-xs">{row.original.priority}</span>,
        },
        { accessorKey: 'rule_name', header: '규칙명' },
        {
            accessorKey: 'sender_pattern',
            header: '발신자 패턴',
            cell: ({ row }) => (
                <code className="text-xs">{row.original.sender_pattern || '-'}</code>
            ),
        },
        {
            accessorKey: 'subject_pattern',
            header: '제목 패턴',
            cell: ({ row }) => (
                <code className="text-xs">{row.original.subject_pattern || '-'}</code>
            ),
        },
        { accessorKey: 'category', header: '분류' },
        {
            accessorKey: 'auto_action',
            header: '자동 액션',
            cell: ({ row }) => row.original.auto_action || '-',
        },
        {
            accessorKey: 'enabled',
            header: '활성',
            cell: ({ row }) => (
                <Switch
                    checked={row.original.enabled}
                    onCheckedChange={() => toggleEnabled(row.original.id, row.original.enabled)}
                />
            ),
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEdit(row.original)}
                    >
                        <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-500"
                        onClick={() => setDeleteId(row.original.id)}
                    >
                        <Trash2 className="h-3 w-3" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    이메일 분류 규칙
                </h1>
                <Button
                    size="sm"
                    onClick={() => {
                        setEditRule(null);
                        setForm({
                            rule_name: '',
                            sender_pattern: '',
                            subject_pattern: '',
                            category: 'GENERAL',
                            auto_action: 'NONE',
                            priority: '10',
                        });
                        setShowForm(true);
                    }}
                >
                    <Plus className="h-4 w-4 mr-1" />
                    규칙 추가
                </Button>
            </div>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={rules}
                    emptyMessage={loading ? '로딩 중...' : '규칙이 없습니다'}
                />
            </div>
            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editRule ? '규칙 수정' : '규칙 추가'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label>규칙명</Label>
                            <Input
                                value={form.rule_name}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, rule_name: e.target.value }))
                                }
                            />
                        </div>
                        <div>
                            <Label>발신자 패턴 (정규식)</Label>
                            <Input
                                value={form.sender_pattern}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, sender_pattern: e.target.value }))
                                }
                                placeholder="@tapestry\.com$"
                            />
                        </div>
                        <div>
                            <Label>제목 패턴 (정규식)</Label>
                            <Input
                                value={form.subject_pattern}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, subject_pattern: e.target.value }))
                                }
                                placeholder="purchase.*order"
                            />
                        </div>
                        <div>
                            <Label>분류</Label>
                            <Select
                                value={form.category}
                                onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CATEGORIES.map((c) => (
                                        <SelectItem key={c} value={c}>
                                            {c}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>자동 액션</Label>
                            <Select
                                value={form.auto_action}
                                onValueChange={(v) => setForm((f) => ({ ...f, auto_action: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {ACTIONS.map((a) => (
                                        <SelectItem key={a.value} value={a.value}>
                                            {a.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>우선순위</Label>
                            <Input
                                type="number"
                                value={form.priority}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, priority: e.target.value }))
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleSave}>저장</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={!!deleteId}
                onOpenChange={() => setDeleteId(null)}
                title="규칙 삭제"
                description="이 규칙을 삭제하시겠습니까?"
                confirmText="삭제"
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    );
}
