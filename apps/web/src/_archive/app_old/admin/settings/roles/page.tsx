'use client';

import { useEffect, useState, useCallback } from 'react';
import { type ColumnDef } from '@tanstack/react-table';
import { createClient } from '@solto/supabase/client';
import {
    Badge,
    Button,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Input,
    Label,
    VirtualDataTable,
} from '@solto/ui';
import { Shield, Save } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingButton } from '@/components/loading-button';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RoleConfig {
    role: string;
    label: string;
    routes: string[];
    brand_access: string[];
}

const DEFAULT_ROLES: RoleConfig[] = [
    { role: 'admin', label: '관리자', routes: ['*'], brand_access: ['MK', 'COACH', 'KS'] },
    {
        role: 'mk_order',
        label: 'MK 오더',
        routes: ['/po', '/weekly', '/pi', '/shipment', '/bs', '/master'],
        brand_access: ['MK'],
    },
    {
        role: 'coach_order',
        label: 'Coach 오더',
        routes: ['/po', '/weekly', '/pi', '/shipment', '/bs', '/master'],
        brand_access: ['COACH'],
    },
    {
        role: 'mk_dev',
        label: 'MK 개발',
        routes: ['/dev', '/designs', '/labels', '/master'],
        brand_access: ['MK'],
    },
    {
        role: 'coach_dev',
        label: 'Coach 개발',
        routes: ['/dev', '/designs', '/labels', '/master'],
        brand_access: ['COACH'],
    },
    {
        role: 'shipping',
        label: '출고',
        routes: ['/shipment', '/po', '/weekly'],
        brand_access: ['MK', 'COACH'],
    },
    {
        role: 'accounting',
        label: '경리',
        routes: ['/bs', '/ap', '/reports'],
        brand_access: ['MK', 'COACH', 'KS'],
    },
    {
        role: 'vietnam',
        label: '베트남',
        routes: ['/production', '/shipment'],
        brand_access: ['MK', 'COACH'],
    },
    { role: 'user', label: '사용자', routes: ['/'], brand_access: [] },
    { role: 'viewer', label: '뷰어', routes: ['/'], brand_access: [] },
];

// ─── Edit Dialog ─────────────────────────────────────────────────────────────

function RoleEditDialog({
    open,
    role,
    onClose,
    onSaved,
}: {
    open: boolean;
    role: RoleConfig | null;
    onClose: () => void;
    onSaved: (updated: RoleConfig) => void;
}) {
    const [routes, setRoutes] = useState('');
    const [brands, setBrands] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (role) {
            setRoutes(role.routes.join(', '));
            setBrands(role.brand_access.join(', '));
        }
    }, [role]);

    async function handleSave() {
        if (!role) return;
        setSaving(true);
        const updated: RoleConfig = {
            ...role,
            routes: routes
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            brand_access: brands
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        };
        // Save to system_settings or local config
        const supabase = createClient();
        await supabase.from('system_settings').upsert(
            {
                key: `role_config_${role.role}`,
                value: JSON.stringify(updated),
            },
            { onConflict: 'key' },
        );
        setSaving(false);
        toast.success(`${role.label} 역할이 업데이트되었습니다`);
        onSaved(updated);
        onClose();
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                if (!v) onClose();
            }}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>역할 설정 — {role?.label}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                    <div className="space-y-1.5">
                        <Label>접근 가능 경로 (쉼표 구분)</Label>
                        <Input
                            value={routes}
                            onChange={(e) => setRoutes(e.target.value)}
                            placeholder="/po, /weekly, /pi"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>브랜드 접근 범위 (쉼표 구분)</Label>
                        <Input
                            value={brands}
                            onChange={(e) => setBrands(e.target.value)}
                            placeholder="MK, COACH, KS"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        취소
                    </Button>
                    <LoadingButton onClick={handleSave} loading={saving}>
                        <Save className="mr-1 size-4" />
                        저장
                    </LoadingButton>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function RolesPage() {
    const [roles, setRoles] = useState<RoleConfig[]>(DEFAULT_ROLES);
    const [editRole, setEditRole] = useState<RoleConfig | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchRoles = useCallback(async () => {
        setLoading(true);
        const supabase = createClient();
        const { data } = await supabase
            .from('system_settings')
            .select('key, value')
            .like('key', 'role_config_%');

        if (data && data.length > 0) {
            const saved = new Map<string, RoleConfig>();
            for (const row of data) {
                try {
                    const config = JSON.parse(row.value as string) as RoleConfig;
                    saved.set(config.role, config);
                } catch {
                    /* ignore */
                }
            }
            setRoles(DEFAULT_ROLES.map((r) => saved.get(r.role) ?? r));
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchRoles();
    }, [fetchRoles]);

    const columns: ColumnDef<RoleConfig, unknown>[] = [
        {
            accessorKey: 'role',
            header: '역할 코드',
            cell: ({ row }) => <span className="font-mono text-xs">{row.original.role}</span>,
        },
        { accessorKey: 'label', header: '역할명' },
        {
            accessorKey: 'routes',
            header: '접근 경로',
            cell: ({ row }) => (
                <div className="flex flex-wrap gap-1">
                    {row.original.routes.map((r) => (
                        <Badge key={r} variant="outline" className="text-xs">
                            {r}
                        </Badge>
                    ))}
                </div>
            ),
        },
        {
            accessorKey: 'brand_access',
            header: '브랜드 접근',
            cell: ({ row }) => (
                <div className="flex gap-1">
                    {row.original.brand_access.map((b) => (
                        <Badge key={b} variant="secondary">
                            {b}
                        </Badge>
                    ))}
                </div>
            ),
        },
        {
            id: 'actions',
            header: '액션',
            enableSorting: false,
            cell: ({ row }) => (
                <Button variant="ghost" size="sm" onClick={() => setEditRole(row.original)}>
                    수정
                </Button>
            ),
        },
    ];

    return (
        <div className="h-full overflow-hidden flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <Shield className="size-5 text-muted-foreground" />
                <h1 className="text-lg font-semibold">권한 관리</h1>
            </div>
            <p className="text-sm text-muted-foreground">
                역할별 메뉴 접근 및 데이터 접근 범위를 관리합니다.
            </p>
            <div className="flex-1 min-h-0">
                <VirtualDataTable
                    columns={columns}
                    data={roles}
                    loading={loading}
                    emptyMessage="역할 설정이 없습니다"
                />
            </div>
            <RoleEditDialog
                open={!!editRole}
                role={editRole}
                onClose={() => setEditRole(null)}
                onSaved={(updated) => {
                    setRoles((prev) => prev.map((r) => (r.role === updated.role ? updated : r)));
                }}
            />
        </div>
    );
}
