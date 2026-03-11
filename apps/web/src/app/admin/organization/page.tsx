'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@solto/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, Badge, Input, Skeleton } from '@solto/ui';
import { Search, Users, Building2, Mail, Phone } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserProfile {
    id: string;
    full_name: string;
    email: string;
    role: string;
    department: string | null;
    phone: string | null;
    profile_image_url: string | null;
    is_active: boolean;
}

interface ExternalContact {
    supplier_id: string;
    supplier_name: string;
    contacts: Array<{
        name: string;
        email?: string;
        phone?: string;
        role?: string;
    }>;
}

const DEPARTMENTS = [
    { key: 'mk_order', label: 'MK 오더팀' },
    { key: 'coach_order', label: 'Coach 오더팀' },
    { key: 'mk_dev', label: 'MK 개발팀' },
    { key: 'coach_dev', label: 'Coach 개발팀' },
    { key: 'shipping', label: '출고팀' },
    { key: 'accounting', label: '경리팀' },
    { key: 'vietnam', label: '베트남' },
    { key: 'admin', label: '관리' },
];

// ─── User Card ───────────────────────────────────────────────────────────────

function UserCard({ user }: { user: UserProfile }) {
    return (
        <Card className="hover:shadow-md transition-shadow">
            <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                        {user.full_name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{user.full_name}</span>
                            <Badge
                                variant={user.is_active ? 'default' : 'secondary'}
                                className="text-[10px]"
                            >
                                {user.role}
                            </Badge>
                        </div>
                        <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1">
                                <Mail className="size-3" />
                                <span className="truncate">{user.email}</span>
                            </div>
                            {user.phone && (
                                <div className="flex items-center gap-1">
                                    <Phone className="size-3" />
                                    <span>{user.phone}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function OrganizationPage() {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [externalContacts, setExternalContacts] = useState<ExternalContact[]>([]);
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');
    const [tab, setTab] = useState<'internal' | 'external'>('internal');

    const fetchData = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();

        const [usersRes, suppliersRes] = await Promise.all([
            supabase.from('user_profiles').select('*').eq('is_active', true).order('full_name'),
            supabase.from('suppliers').select('*').is('deleted_at', null).order('name'),
        ]);

        setUsers(
            (usersRes.data ?? []).map((u) => {
                const row = u as Record<string, unknown>;
                return {
                    id: u.id,
                    full_name: u.full_name ?? '',
                    email: u.email ?? '',
                    role: u.role ?? '',
                    department: (row.department as string | null) ?? null,
                    phone: u.phone ?? null,
                    profile_image_url: (row.profile_image_url as string | null) ?? null,
                    is_active: u.is_active ?? true,
                };
            }),
        );
        setExternalContacts(
            (suppliersRes.data ?? [])
                .map((s) => {
                    const row = s as Record<string, unknown>;
                    return {
                        supplier_id: s.id,
                        supplier_name: s.name ?? '',
                        contacts: (row.contacts as ExternalContact['contacts']) ?? [],
                    };
                })
                .filter((s) => s.contacts.length > 0),
        );
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter
    const filteredUsers = query
        ? users.filter(
              (u) =>
                  u.full_name.toLowerCase().includes(query.toLowerCase()) ||
                  u.email.toLowerCase().includes(query.toLowerCase()) ||
                  (u.department ?? '').toLowerCase().includes(query.toLowerCase()),
          )
        : users;

    const filteredExternal = query
        ? externalContacts.filter(
              (s) =>
                  s.supplier_name.toLowerCase().includes(query.toLowerCase()) ||
                  s.contacts.some((c) => c.name.toLowerCase().includes(query.toLowerCase())),
          )
        : externalContacts;

    // Group by department
    const grouped = new Map<string, UserProfile[]>();
    for (const u of filteredUsers) {
        const dept = u.department ?? u.role ?? 'other';
        const arr = grouped.get(dept) ?? [];
        arr.push(u);
        grouped.set(dept, arr);
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Users className="size-5 text-muted-foreground" />
                    <h1 className="text-lg font-semibold">조직도 / 주소록</h1>
                </div>
                <div className="flex gap-1">
                    <button
                        onClick={() => setTab('internal')}
                        className={`px-3 py-1 text-sm rounded ${tab === 'internal' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                    >
                        내부 직원
                    </button>
                    <button
                        onClick={() => setTab('external')}
                        className={`px-3 py-1 text-sm rounded ${tab === 'external' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                    >
                        외부 거래처
                    </button>
                </div>
            </div>

            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="이름, 이메일, 부서 검색..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                />
            </div>

            {loading ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 rounded-lg" />
                    ))}
                </div>
            ) : tab === 'internal' ? (
                grouped.size === 0 ? (
                    <EmptyState title="직원이 없습니다" />
                ) : (
                    <div className="space-y-6">
                        {DEPARTMENTS.map((dept) => {
                            const members = grouped.get(dept.key);
                            if (!members || members.length === 0) return null;
                            return (
                                <div key={dept.key}>
                                    <h2 className="mb-2 text-sm font-medium text-muted-foreground flex items-center gap-1">
                                        <Building2 className="size-4" />
                                        {dept.label}
                                        <Badge variant="secondary" className="ml-1">
                                            {members.length}
                                        </Badge>
                                    </h2>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {members.map((u) => (
                                            <UserCard key={u.id} user={u} />
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                        {/* Ungrouped */}
                        {Array.from(grouped.entries())
                            .filter(([key]) => !DEPARTMENTS.some((d) => d.key === key))
                            .map(([key, members]) => (
                                <div key={key}>
                                    <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                                        {key}
                                    </h2>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {members.map((u) => (
                                            <UserCard key={u.id} user={u} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                    </div>
                )
            ) : filteredExternal.length === 0 ? (
                <EmptyState title="외부 연락처가 없습니다" />
            ) : (
                <div className="space-y-4">
                    {filteredExternal.map((s) => (
                        <Card key={s.supplier_id}>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm flex items-center gap-2">
                                    <Building2 className="size-4" />
                                    {s.supplier_name}
                                    <Badge variant="outline">{s.contacts.length}명</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {s.contacts.map((c, i) => (
                                        <div key={i} className="rounded border p-2 text-sm">
                                            <div className="font-medium">{c.name}</div>
                                            {c.role && (
                                                <div className="text-xs text-muted-foreground">
                                                    {c.role}
                                                </div>
                                            )}
                                            {c.email && (
                                                <div className="text-xs flex items-center gap-1">
                                                    <Mail className="size-3" />
                                                    {c.email}
                                                </div>
                                            )}
                                            {c.phone && (
                                                <div className="text-xs flex items-center gap-1">
                                                    <Phone className="size-3" />
                                                    {c.phone}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
