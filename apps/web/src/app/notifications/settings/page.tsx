'use client';

import { useState, useEffect } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/data-table';
import { Card, CardContent, CardHeader, CardTitle, Switch, Badge } from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import { LoadingButton } from '@/components/loading-button';
import { Bell, Mail, Save } from 'lucide-react';

interface NotificationSetting {
    event_type: string;
    label: string;
    inApp: boolean;
    email: boolean;
}

const DEFAULT_SETTINGS: NotificationSetting[] = [
    { event_type: 'PO_RECEIVED', label: 'PO 접수', inApp: true, email: false },
    { event_type: 'SHIPMENT_CONFIRMED', label: '출고 완료', inApp: true, email: true },
    { event_type: 'APPROVAL_REQUEST', label: '결재 요청', inApp: true, email: true },
    { event_type: 'DEADLINE_ALERT', label: '납기 임박', inApp: true, email: true },
    { event_type: 'ANOMALY_DETECTED', label: '이상 데이터 감지', inApp: true, email: false },
    { event_type: 'OVERDUE_ALERT', label: '연체 알림', inApp: true, email: true },
    { event_type: 'COMMENT_MENTION', label: '@멘션 알림', inApp: true, email: false },
    { event_type: 'HANDOFF_ALERT', label: '업무 핸드오프', inApp: true, email: false },
    { event_type: 'STOCK_LOW', label: '재고 부족', inApp: true, email: false },
    { event_type: 'REPORT_READY', label: '리포트 생성', inApp: false, email: true },
];

/** SPEC-11 Task 4.4: 사용자별 알림 설정 UI */
export default function NotificationSettingsPage() {
    const [settings, setSettings] = useState<NotificationSetting[]>(DEFAULT_SETTINGS);
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadSettings();
    }, []);

    async function loadSettings() {
        setLoading(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            setLoading(false);
            return;
        }

        const { data } = await supabase
            .from('notification_settings')
            .select('event_type, channels, enabled')
            .eq('user_id', user.id);

        if (data && data.length > 0) {
            const dbMap = new Map(
                (data as Array<Record<string, unknown>>).map((r) => [
                    r.event_type as string,
                    r.channels as { inApp?: boolean; email?: boolean },
                ]),
            );
            setSettings(
                DEFAULT_SETTINGS.map((s) => {
                    const db = dbMap.get(s.event_type);
                    if (db) return { ...s, inApp: db.inApp ?? s.inApp, email: db.email ?? s.email };
                    return s;
                }),
            );
        }
        setLoading(false);
    }

    function toggleChannel(eventType: string, channel: 'inApp' | 'email') {
        setSettings(
            settings.map((s) =>
                s.event_type === eventType ? { ...s, [channel]: !s[channel] } : s,
            ),
        );
    }

    async function handleSave() {
        setSaving(true);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
            setSaving(false);
            return;
        }

        for (const s of settings) {
            await supabase.from('notification_settings').upsert(
                {
                    user_id: user.id,
                    event_type: s.event_type,
                    channels: { inApp: s.inApp, email: s.email },
                    enabled: s.inApp || s.email,
                },
                { onConflict: 'user_id,event_type' },
            );
        }

        toast.success('알림 설정 저장 완료');
        setSaving(false);
    }

    const columns: ColumnDef<NotificationSetting>[] = [
        {
            accessorKey: 'label',
            header: '이벤트',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    {row.original.label}
                    <Badge variant="outline" className="text-xs">
                        {row.original.event_type}
                    </Badge>
                </div>
            ),
        },
        {
            id: 'inApp',
            header: () => (
                <div className="flex items-center justify-center gap-1">
                    <Bell className="h-4 w-4" />
                    인앱
                </div>
            ),
            cell: ({ row }) => (
                <div className="text-center">
                    <Switch
                        checked={row.original.inApp}
                        onCheckedChange={() => toggleChannel(row.original.event_type, 'inApp')}
                    />
                </div>
            ),
        },
        {
            id: 'email',
            header: () => (
                <div className="flex items-center justify-center gap-1">
                    <Mail className="h-4 w-4" />
                    이메일
                </div>
            ),
            cell: ({ row }) => (
                <div className="text-center">
                    <Switch
                        checked={row.original.email}
                        onCheckedChange={() => toggleChannel(row.original.event_type, 'email')}
                    />
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Bell className="h-6 w-6" />
                    알림 설정
                </h1>
                <LoadingButton onClick={handleSave} loading={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    저장
                </LoadingButton>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>이벤트별 알림 채널 설정</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable columns={columns} data={settings} loading={loading} />
                </CardContent>
            </Card>
        </div>
    );
}
