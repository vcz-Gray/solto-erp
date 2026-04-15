'use client';

import { useState, useEffect, useCallback } from 'react';
import { getGmailLabelRules, createGmailLabelRule, deleteGmailLabelRule } from '@/actions/email';
import type { GmailLabelRule } from '@solto/shared';
import { Badge, Button, Input, VirtualDataTable } from '@solto/ui';
import type { ColumnDef } from '@tanstack/react-table';

export default function GmailRulesPage() {
    const [rules, setRules] = useState<GmailLabelRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        rule_name: '',
        sender_filter: '',
        domain_filter: '',
        keyword_filter: '',
        gmail_label: '',
    });

    const loadData = useCallback(async () => {
        setLoading(true);
        const result = await getGmailLabelRules();
        if (result.success && result.data) setRules(result.data);
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleCreate = async () => {
        if (!form.rule_name || !form.gmail_label) return;
        await createGmailLabelRule({
            rule_name: form.rule_name,
            sender_filter: form.sender_filter || undefined,
            domain_filter: form.domain_filter || undefined,
            keyword_filter: form.keyword_filter || undefined,
            gmail_label_id: form.gmail_label,
            gmail_label_name: form.gmail_label,
            is_active: true,
        });
        setForm({
            rule_name: '',
            sender_filter: '',
            domain_filter: '',
            keyword_filter: '',
            gmail_label: '',
        });
        setShowForm(false);
        loadData();
    };

    const handleDelete = async (id: string) => {
        await deleteGmailLabelRule(id);
        loadData();
    };

    const columns: ColumnDef<GmailLabelRule, unknown>[] = [
        { accessorKey: 'rule_name', header: '규칙명' },
        {
            accessorKey: 'sender_filter',
            header: '발신자',
            cell: ({ row }) => row.original.sender_filter || '-',
        },
        {
            accessorKey: 'domain_filter',
            header: '도메인',
            cell: ({ row }) => row.original.domain_filter || '-',
        },
        {
            accessorKey: 'keyword_filter',
            header: '키워드',
            cell: ({ row }) => row.original.keyword_filter || '-',
        },
        { accessorKey: 'gmail_label_name', header: 'Gmail 라벨' },
        {
            accessorKey: 'is_active',
            header: '상태',
            cell: ({ row }) =>
                row.original.is_active ? (
                    <Badge>활성</Badge>
                ) : (
                    <Badge variant="outline">비활성</Badge>
                ),
        },
        {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
                <Button size="sm" variant="ghost" onClick={() => handleDelete(row.original.id)}>
                    삭제
                </Button>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold">Gmail 라벨 규칙</h1>
                <Button onClick={() => setShowForm(!showForm)}>
                    {showForm ? '취소' : '규칙 추가'}
                </Button>
            </div>
            {showForm && (
                <div className="flex gap-2 flex-wrap p-3 border rounded-md bg-gray-50">
                    <Input
                        placeholder="규칙명"
                        value={form.rule_name}
                        onChange={(e) => setForm({ ...form, rule_name: e.target.value })}
                        className="w-40"
                    />
                    <Input
                        placeholder="발신자"
                        value={form.sender_filter}
                        onChange={(e) => setForm({ ...form, sender_filter: e.target.value })}
                        className="w-40"
                    />
                    <Input
                        placeholder="도메인"
                        value={form.domain_filter}
                        onChange={(e) => setForm({ ...form, domain_filter: e.target.value })}
                        className="w-40"
                    />
                    <Input
                        placeholder="키워드"
                        value={form.keyword_filter}
                        onChange={(e) => setForm({ ...form, keyword_filter: e.target.value })}
                        className="w-40"
                    />
                    <Input
                        placeholder="Gmail 라벨"
                        value={form.gmail_label}
                        onChange={(e) => setForm({ ...form, gmail_label: e.target.value })}
                        className="w-40"
                    />
                    <Button onClick={handleCreate}>저장</Button>
                </div>
            )}
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={rules}
                    loading={loading}
                    emptyMessage="등록된 규칙이 없습니다"
                />
            </div>
        </div>
    );
}
