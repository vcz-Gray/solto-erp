'use client';

import { useState, useEffect } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Button,
    Input,
    Switch,
    Badge,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@solto/ui';
import { toast } from 'sonner';
import { createClient } from '@solto/supabase/client';
import type { Json } from '@solto/supabase';
import { LoadingButton } from '@/components/loading-button';
import { Settings, Save, Plus, Trash2 } from 'lucide-react';

interface ReportSetting {
    id: string;
    report_type: string;
    recipients: string[];
    send_time: string;
    enabled: boolean;
    include_sections: string[];
    role_template: string;
}

/** SPEC-08 Task 6.1-6.2: 리포트 설정 UI + 역할별 템플릿 */
export default function ReportCustomizePage() {
    const [settings, setSettings] = useState<ReportSetting[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    async function loadSettings() {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase.from('report_settings').select('*').order('report_type');
        setSettings(
            (data || []).map((row) => ({
                id: row.id,
                report_type: row.report_type,
                recipients: (row.recipients_to ?? []) as string[],
                send_time: row.schedule_time,
                enabled: row.is_active ?? true,
                include_sections: (row.included_sections ?? []) as string[],
                role_template: 'default',
            })),
        );
        setLoading(false);
    }

    function updateSetting(id: string, field: string, value: unknown) {
        setSettings(settings.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
    }

    async function handleSave() {
        setSaving(true);
        const supabase = createClient();
        for (const s of settings) {
            await supabase
                .from('report_settings')
                .update({
                    recipients_to: s.recipients as Json,
                    schedule_time: s.send_time,
                    is_active: s.enabled,
                    included_sections: s.include_sections as Json,
                })
                .eq('id', s.id);
        }
        toast.success('리포트 설정 저장 완료');
        setSaving(false);
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold flex items-center gap-2">
                    <Settings className="h-6 w-6" />
                    리포트 커스터마이징
                </h1>
                <LoadingButton onClick={handleSave} loading={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    저장
                </LoadingButton>
            </div>

            {loading ? (
                <div className="text-center py-12 text-muted-foreground">로딩 중...</div>
            ) : (
                <div className="space-y-4">
                    {settings.map((s) => (
                        <Card key={s.id}>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="flex items-center gap-2">
                                        {s.report_type}
                                        <Badge variant={s.enabled ? 'secondary' : 'outline'}>
                                            {s.enabled ? '활성' : '비활성'}
                                        </Badge>
                                    </CardTitle>
                                    <Switch
                                        checked={s.enabled}
                                        onCheckedChange={(v) => updateSetting(s.id, 'enabled', v)}
                                    />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="text-sm font-medium">발송 시간</label>
                                        <Input
                                            type="time"
                                            value={s.send_time || '09:00'}
                                            onChange={(e) =>
                                                updateSetting(s.id, 'send_time', e.target.value)
                                            }
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium">역할 템플릿</label>
                                        <Select
                                            value={s.role_template || 'default'}
                                            onValueChange={(v) =>
                                                updateSetting(s.id, 'role_template', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="default">기본</SelectItem>
                                                <SelectItem value="ceo">CEO용</SelectItem>
                                                <SelectItem value="team_lead">팀장용</SelectItem>
                                                <SelectItem value="staff">담당자용</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium">
                                            수신자 (쉼표 구분)
                                        </label>
                                        <Input
                                            value={(s.recipients || []).join(', ')}
                                            onChange={(e) =>
                                                updateSetting(
                                                    s.id,
                                                    'recipients',
                                                    e.target.value
                                                        .split(',')
                                                        .map((r) => r.trim())
                                                        .filter(Boolean),
                                                )
                                            }
                                            placeholder="email1@example.com, email2@example.com"
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
