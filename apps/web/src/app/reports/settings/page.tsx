'use client';

import { useState, useEffect, useCallback } from 'react';
import { getReportSettings, updateReportSettings } from '@/actions/reports';

interface ReportSettings {
    auto_generate: boolean;
    generate_time: string;
    recipients: string[];
    include_sections: string[];
    format: string;
}

const SECTIONS = [
    { key: 'order_summary', label: '수주 현황' },
    { key: 'shipment_summary', label: '출고 현황' },
    { key: 'production_status', label: '공정 현황' },
    { key: 'overdue_alerts', label: '연체 알림' },
    { key: 'anomaly_alerts', label: '이상 데이터' },
    { key: 'pending_approvals', label: '결재 대기' },
    { key: 'inventory_alerts', label: '재고 부족' },
];

export default function ReportSettingsPage() {
    const [settings, setSettings] = useState<ReportSettings>({
        auto_generate: false,
        generate_time: '08:00',
        recipients: [],
        include_sections: SECTIONS.map((s) => s.key),
        format: 'HTML',
    });
    const [newRecipient, setNewRecipient] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const load = useCallback(async () => {
        const data = await getReportSettings();
        if (data && data.length > 0) {
            const first = data[0];
            setSettings({
                auto_generate: ((first as Record<string, unknown>).is_active as boolean) ?? false,
                generate_time:
                    ((first as Record<string, unknown>).schedule_time as string) ?? '08:00',
                recipients: ((first as Record<string, unknown>).recipients_to as string[]) ?? [],
                include_sections:
                    ((first as Record<string, unknown>).included_sections as string[]) ??
                    SECTIONS.map((s) => s.key),
                format: ((first as Record<string, unknown>).format as string) ?? 'HTML',
            });
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    async function handleSave() {
        setSaving(true);
        const result = await updateReportSettings('default', {
            schedule_time: settings.generate_time,
            is_active: settings.auto_generate,
            recipients_to: settings.recipients,
            included_sections: settings.include_sections,
        });
        setSaving(false);
        setMessage(result.success ? '저장 완료' : `오류: ${result.error}`);
        setTimeout(() => setMessage(''), 3000);
    }

    function addRecipient() {
        if (newRecipient && !settings.recipients.includes(newRecipient)) {
            setSettings((prev) => ({ ...prev, recipients: [...prev.recipients, newRecipient] }));
            setNewRecipient('');
        }
    }

    function removeRecipient(email: string) {
        setSettings((prev) => ({
            ...prev,
            recipients: prev.recipients.filter((r) => r !== email),
        }));
    }

    function toggleSection(key: string) {
        setSettings((prev) => ({
            ...prev,
            include_sections: prev.include_sections.includes(key)
                ? prev.include_sections.filter((s) => s !== key)
                : [...prev.include_sections, key],
        }));
    }

    return (
        <div className="p-6 max-w-2xl space-y-6">
            <h1 className="text-lg font-bold">리포트 설정</h1>

            <div className="space-y-4 border rounded p-4">
                <div className="flex items-center gap-3">
                    <label className="text-sm font-medium w-32">자동 생성</label>
                    <button
                        onClick={() =>
                            setSettings((prev) => ({ ...prev, auto_generate: !prev.auto_generate }))
                        }
                        className={`w-10 h-5 rounded-full relative transition ${settings.auto_generate ? 'bg-blue-600' : 'bg-gray-300'}`}
                    >
                        <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition ${settings.auto_generate ? 'left-5' : 'left-0.5'}`}
                        />
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <label className="text-sm font-medium w-32">생성 시간</label>
                    <input
                        type="time"
                        value={settings.generate_time}
                        onChange={(e) =>
                            setSettings((prev) => ({ ...prev, generate_time: e.target.value }))
                        }
                        className="border rounded px-2 py-1 text-sm"
                    />
                </div>

                <div className="flex items-center gap-3">
                    <label className="text-sm font-medium w-32">형식</label>
                    <select
                        value={settings.format}
                        onChange={(e) =>
                            setSettings((prev) => ({ ...prev, format: e.target.value }))
                        }
                        className="border rounded px-2 py-1 text-sm"
                    >
                        <option value="HTML">HTML</option>
                        <option value="PDF">PDF</option>
                        <option value="EXCEL">Excel</option>
                    </select>
                </div>

                <div>
                    <label className="text-sm font-medium block mb-2">수신자</label>
                    <div className="flex gap-2 mb-2">
                        <input
                            type="email"
                            value={newRecipient}
                            onChange={(e) => setNewRecipient(e.target.value)}
                            placeholder="이메일 주소"
                            className="flex-1 border rounded px-2 py-1 text-sm"
                            onKeyDown={(e) => e.key === 'Enter' && addRecipient()}
                        />
                        <button
                            onClick={addRecipient}
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded"
                        >
                            추가
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {settings?.recipients?.map((r) => (
                            <span
                                key={r}
                                className="inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-xs"
                            >
                                {r}
                                <button
                                    onClick={() => removeRecipient(r)}
                                    className="text-red-500 hover:text-red-700"
                                >
                                    &times;
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="text-sm font-medium block mb-2">포함 섹션</label>
                    <div className="grid grid-cols-2 gap-2">
                        {SECTIONS.map((s) => (
                            <label key={s.key} className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={settings?.include_sections?.includes(s.key)}
                                    onChange={() => toggleSection(s.key)}
                                    className="rounded"
                                />
                                {s.label}
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded disabled:opacity-50"
                >
                    {saving ? '저장 중...' : '설정 저장'}
                </button>
                {message && <span className="text-sm text-green-600">{message}</span>}
            </div>
        </div>
    );
}
