'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@solto/supabase/client';

interface I18nTerm {
    id: string;
    term_key: string;
    ko: string | null;
    en: string | null;
    vi: string | null;
    context: string | null;
}

export default function SettingsPage() {
    const [terms, setTerms] = useState<I18nTerm[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValues, setEditValues] = useState<{ ko: string; en: string; vi: string }>({
        ko: '',
        en: '',
        vi: '',
    });

    const fetchTerms = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('i18n_terms')
            .select('*')
            .order('term_key', { ascending: true });
        setTerms((data ?? []) as unknown as I18nTerm[]);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchTerms();
    }, [fetchTerms]);

    function startEdit(term: I18nTerm) {
        setEditingId(term.id);
        setEditValues({ ko: term.ko ?? '', en: term.en ?? '', vi: term.vi ?? '' });
    }

    async function saveEdit() {
        if (!editingId) return;
        const supabase = createClient();
        await supabase
            .from('i18n_terms')
            .update({
                ko: editValues.ko || null,
                en: editValues.en || null,
                vi: editValues.vi || null,
            })
            .eq('id', editingId);
        setEditingId(null);
        fetchTerms();
    }

    return (
        <div className="p-4">
            <h1 className="mb-4 text-lg font-semibold text-gray-900">용어 관리 (i18n)</h1>
            <p className="mb-3 text-xs text-gray-500">
                시스템 용어를 한국어/영어/베트남어로 관리합니다.
            </p>
            {loading ? (
                <p className="text-xs text-gray-500">로딩 중...</p>
            ) : (
                <table className="w-full text-xs">
                    <thead>
                        <tr className="border-b text-gray-600">
                            <th className="pb-2 text-left">키</th>
                            <th className="pb-2 text-left">한국어</th>
                            <th className="pb-2 text-left">영어</th>
                            <th className="pb-2 text-left">베트남어</th>
                            <th className="pb-2 text-left">액션</th>
                        </tr>
                    </thead>
                    <tbody>
                        {terms.map((term) => (
                            <tr key={term.id} className="border-b hover:bg-gray-50">
                                <td className="py-1.5 font-mono">{term.term_key}</td>
                                {editingId === term.id ? (
                                    <>
                                        <td className="py-1.5">
                                            <input
                                                value={editValues.ko}
                                                onChange={(e) =>
                                                    setEditValues((v) => ({
                                                        ...v,
                                                        ko: e.target.value,
                                                    }))
                                                }
                                                className="w-full rounded border px-1 py-0.5"
                                            />
                                        </td>
                                        <td className="py-1.5">
                                            <input
                                                value={editValues.en}
                                                onChange={(e) =>
                                                    setEditValues((v) => ({
                                                        ...v,
                                                        en: e.target.value,
                                                    }))
                                                }
                                                className="w-full rounded border px-1 py-0.5"
                                            />
                                        </td>
                                        <td className="py-1.5">
                                            <input
                                                value={editValues.vi}
                                                onChange={(e) =>
                                                    setEditValues((v) => ({
                                                        ...v,
                                                        vi: e.target.value,
                                                    }))
                                                }
                                                className="w-full rounded border px-1 py-0.5"
                                            />
                                        </td>
                                        <td className="space-x-1 py-1.5">
                                            <button
                                                onClick={saveEdit}
                                                className="rounded border px-2 py-0.5 text-green-600 hover:bg-green-50"
                                            >
                                                저장
                                            </button>
                                            <button
                                                onClick={() => setEditingId(null)}
                                                className="rounded border px-2 py-0.5 text-gray-600 hover:bg-gray-50"
                                            >
                                                취소
                                            </button>
                                        </td>
                                    </>
                                ) : (
                                    <>
                                        <td className="py-1.5">{term.ko ?? '-'}</td>
                                        <td className="py-1.5">{term.en ?? '-'}</td>
                                        <td className="py-1.5">{term.vi ?? '-'}</td>
                                        <td className="py-1.5">
                                            <button
                                                onClick={() => startEdit(term)}
                                                className="rounded border px-2 py-0.5 text-blue-600 hover:bg-blue-50"
                                            >
                                                수정
                                            </button>
                                        </td>
                                    </>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
