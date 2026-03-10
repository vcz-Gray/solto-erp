'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import {
    Badge,
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Input,
    Label,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from '@solto/ui';
import { Settings, Globe, Save } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table';
import { LoadingButton } from '@/components/loading-button';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SystemSetting {
    key: string;
    value: string;
    description: string | null;
}

interface I18nTerm {
    id: string;
    term_key: string;
    ko: string | null;
    en: string | null;
    vi: string | null;
    context: string | null;
}

// ─── System Settings Tab ─────────────────────────────────────────────────────

function SystemSettingsTab() {
    const [settings, setSettings] = useState<SystemSetting[]>([]);
    const [loading, setLoading] = useState(true);
    const [editSetting, setEditSetting] = useState<SystemSetting | null>(null);
    const [editValue, setEditValue] = useState('');
    const [saving, setSaving] = useState(false);

    const fetchSettings = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('system_settings')
            .select('key, value, description')
            .order('key');
        setSettings((data ?? []) as unknown as SystemSetting[]);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    async function handleSave() {
        if (!editSetting) return;
        setSaving(true);
        const supabase = createClient();
        const { error } = await supabase
            .from('system_settings')
            .upsert({ key: editSetting.key, value: editValue }, { onConflict: 'key' });
        setSaving(false);
        if (error) {
            toast.error(error.message);
        } else {
            toast.success('설정이 저장되었습니다');
            fetchSettings();
        }
        setEditSetting(null);
    }

    const columns: ColumnDef<SystemSetting, unknown>[] = [
        {
            accessorKey: 'key',
            header: '설정 키',
            cell: ({ row }) => <span className="font-mono text-xs">{row.original.key}</span>,
        },
        {
            accessorKey: 'value',
            header: '값',
            cell: ({ row }) => (
                <span className="max-w-[300px] truncate block text-sm">{row.original.value}</span>
            ),
        },
        {
            accessorKey: 'description',
            header: '설명',
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.description ?? '-'}
                </span>
            ),
        },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        setEditSetting(row.original);
                        setEditValue(row.original.value);
                    }}
                >
                    수정
                </Button>
            ),
        },
    ];

    return (
        <>
            <DataTable
                columns={columns}
                data={settings}
                searchKey="key"
                searchPlaceholder="설정 키 검색..."
                loading={loading}
                pageSize={20}
                emptyMessage="시스템 설정이 없습니다"
            />
            <Dialog
                open={!!editSetting}
                onOpenChange={(v) => {
                    if (!v) setEditSetting(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>설정 수정 — {editSetting?.key}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <Label>값</Label>
                            <Input
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                            />
                        </div>
                        {editSetting?.description && (
                            <p className="text-xs text-muted-foreground">
                                {editSetting.description}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditSetting(null)}>
                            취소
                        </Button>
                        <LoadingButton onClick={handleSave} loading={saving}>
                            <Save className="mr-1 size-4" />
                            저장
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

// ─── I18n Terms Tab ──────────────────────────────────────────────────────────

function I18nTermsTab() {
    const [terms, setTerms] = useState<I18nTerm[]>([]);
    const [loading, setLoading] = useState(true);
    const [editTerm, setEditTerm] = useState<I18nTerm | null>(null);
    const [editValues, setEditValues] = useState({ ko: '', en: '', vi: '' });
    const [saving, setSaving] = useState(false);

    const fetchTerms = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase.from('i18n_terms').select('*').order('term_key');
        setTerms((data ?? []) as unknown as I18nTerm[]);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchTerms();
    }, [fetchTerms]);

    async function handleSave() {
        if (!editTerm) return;
        setSaving(true);
        const supabase = createClient();
        await supabase
            .from('i18n_terms')
            .update({
                ko: editValues.ko || null,
                en: editValues.en || null,
                vi: editValues.vi || null,
            })
            .eq('id', editTerm.id);
        setSaving(false);
        toast.success('용어가 수정되었습니다');
        fetchTerms();
        setEditTerm(null);
    }

    const columns: ColumnDef<I18nTerm, unknown>[] = [
        {
            accessorKey: 'term_key',
            header: '키',
            cell: ({ row }) => <span className="font-mono text-xs">{row.original.term_key}</span>,
        },
        { accessorKey: 'ko', header: '한국어', cell: ({ row }) => row.original.ko ?? '-' },
        { accessorKey: 'en', header: '영어', cell: ({ row }) => row.original.en ?? '-' },
        { accessorKey: 'vi', header: '베트남어', cell: ({ row }) => row.original.vi ?? '-' },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        setEditTerm(row.original);
                        setEditValues({
                            ko: row.original.ko ?? '',
                            en: row.original.en ?? '',
                            vi: row.original.vi ?? '',
                        });
                    }}
                >
                    수정
                </Button>
            ),
        },
    ];

    return (
        <>
            <DataTable
                columns={columns}
                data={terms}
                searchKey="term_key"
                searchPlaceholder="용어 키 검색..."
                loading={loading}
                pageSize={20}
                emptyMessage="용어가 없습니다"
            />
            <Dialog
                open={!!editTerm}
                onOpenChange={(v) => {
                    if (!v) setEditTerm(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>용어 수정 — {editTerm?.term_key}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <Label>한국어</Label>
                            <Input
                                value={editValues.ko}
                                onChange={(e) =>
                                    setEditValues((v) => ({ ...v, ko: e.target.value }))
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>영어</Label>
                            <Input
                                value={editValues.en}
                                onChange={(e) =>
                                    setEditValues((v) => ({ ...v, en: e.target.value }))
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>베트남어</Label>
                            <Input
                                value={editValues.vi}
                                onChange={(e) =>
                                    setEditValues((v) => ({ ...v, vi: e.target.value }))
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditTerm(null)}>
                            취소
                        </Button>
                        <LoadingButton onClick={handleSave} loading={saving}>
                            저장
                        </LoadingButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function SettingsPage() {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Settings className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">시스템 설정</h1>
            </div>
            <Tabs defaultValue="settings">
                <TabsList>
                    <TabsTrigger value="settings">시스템 설정</TabsTrigger>
                    <TabsTrigger value="i18n">
                        <Globe className="mr-1 size-3.5" />
                        용어 관리
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="settings" className="mt-4">
                    <SystemSettingsTab />
                </TabsContent>
                <TabsContent value="i18n" className="mt-4">
                    <I18nTermsTab />
                </TabsContent>
            </Tabs>
        </div>
    );
}
