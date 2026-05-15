'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    CalendarRange,
    Mail,
    FileText,
    BookOpen,
    Factory,
    Package,
    Film,
    Printer,
    Ship,
    Receipt,
    DollarSign,
    BarChart3,
    CreditCard,
    Palette,
    FlaskConical,
    AlertTriangle,
    Tag,
    Layers,
    Database,
    Users,
    UserCog,
    Settings,
    Languages,
    Bot,
    BookText,
    ListChecks,
    GitBranch,
    Activity,
    FileSignature,
    ChevronDown,
    PanelLeftClose,
    PanelLeftOpen,
    type LucideIcon,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@solto/ui';
import { useEffect, useState } from 'react';
import { useT } from '@/i18n/use-t';

interface SidebarProps {
    userRole: string;
    userName: string;
}

interface MenuItem {
    /** i18n 키 (예: 'menu.dashboard') */
    labelKey: string;
    /** 영문 fallback (DB 미적용/장애 시) */
    enLabel: string;
    href: string;
    icon: LucideIcon;
    roles?: string[];
    /** 활성 상태 판별용 prefix (기본: href). 하위 페이지가 있는 메뉴에서 사용. */
    matchPrefix?: string;
}

interface MenuGroup {
    /** i18n 키 (예: 'menu.group_orders') */
    labelKey: string;
    enLabel: string;
    items: MenuItem[];
    defaultOpen?: boolean;
}

/**
 * 메뉴 구조 — 매뉴얼 8단계 업무 플로우 기반 (12그룹 → 8그룹)
 *
 * ① PO 수신 → ② 위클리 → ③ PI → ④ STPO → ⑤ 생산·검사 → ⑥ 출하 → ⑦ 인보이스 → ⑧ B&S
 *
 * 변경 사유:
 * - "정규화"는 PO 파싱의 일부 → 오더 관리에 흡수
 * - "라벨"은 개발팀 업무 → 개발/품질에 흡수
 * - "ML"은 생산 발주 시 ML 차감 로직 → 생산 관리에 이동
 * - "조직도"는 단일 메뉴 → 시스템 관리에 흡수
 * - "마스터 데이터"는 관리자 기능 → 시스템 관리에 흡수
 * - CEO 원칙 "옵션 최소화" 준수
 */
const MENU_GROUPS: MenuGroup[] = [
    {
        labelKey: 'group_dashboard',
        enLabel: 'Dashboard',
        defaultOpen: true,
        items: [{ labelKey: 'dashboard', enLabel: 'Dashboard', href: '/', icon: LayoutDashboard }],
    },
    {
        labelKey: 'group_orders',
        enLabel: 'Orders',
        defaultOpen: true,
        items: [
            { labelKey: 'weekly', enLabel: 'Weekly Orders', href: '/weekly', icon: CalendarRange },
            {
                labelKey: 'po',
                enLabel: 'PO Management',
                href: '/po',
                icon: Mail,
                matchPrefix: '/po',
            },
            { labelKey: 'pi', enLabel: 'PI Management', href: '/pi', icon: FileText },
            {
                labelKey: 'product_codes',
                enLabel: 'Product Codes',
                href: '/product-codes',
                icon: BookOpen,
                roles: ['admin', 'mk_order', 'coach_order'],
            },
        ],
    },
    {
        labelKey: 'group_production',
        enLabel: 'Production',
        items: [
            {
                labelKey: 'factory_po',
                enLabel: 'Factory Purchase Orders',
                href: '/production/stpo',
                icon: Factory,
            },
            { labelKey: 'ml', enLabel: 'ML Inventory', href: '/inventory/ml', icon: Package },
            { labelKey: 'film', enLabel: 'Transfer Paper', href: '/production/film', icon: Film },
            {
                labelKey: 'dtp',
                enLabel: 'DTP / Ink',
                href: '/production/dtp',
                icon: Printer,
                roles: ['admin', 'vn_design'],
            },
        ],
    },
    {
        labelKey: 'group_shipping',
        enLabel: 'Shipping',
        items: [
            { labelKey: 'shipment', enLabel: 'Shipment Schedule', href: '/shipment', icon: Ship },
            { labelKey: 'invoice', enLabel: 'Invoices', href: '/shipment/invoice', icon: Receipt },
        ],
    },
    {
        labelKey: 'group_finance',
        enLabel: 'Finance',
        items: [
            {
                labelKey: 'bs',
                enLabel: 'B&S',
                href: '/finance/bs',
                icon: DollarSign,
                roles: ['admin', 'executive', 'accounting', 'shipping', 'vn_finance'],
            },
            {
                labelKey: 'receivables',
                enLabel: 'Receivables',
                href: '/finance/receivables',
                icon: BarChart3,
                roles: ['admin', 'executive', 'accounting', 'vn_finance'],
            },
            {
                labelKey: 'debit_notes',
                enLabel: 'Debit Notes',
                href: '/finance/debit-notes',
                icon: CreditCard,
                roles: ['admin', 'accounting', 'vn_finance', 'vn_design'],
            },
            {
                labelKey: 'unit_prices',
                enLabel: 'Unit Prices',
                href: '/master/prices',
                icon: DollarSign,
                roles: ['admin', 'executive', 'accounting'],
            },
        ],
    },
    {
        labelKey: 'group_quality',
        enLabel: 'Development',
        items: [
            {
                labelKey: 'fds',
                enLabel: 'FDS Master',
                href: '/development/fds',
                icon: BookText,
                roles: [
                    'admin',
                    'executive',
                    'mk_order',
                    'coach_order',
                    'development',
                    'vn_pdt_mk',
                    'vn_design',
                ],
            },
            {
                labelKey: 'std_list',
                enLabel: 'STD List',
                href: '/development/std-list',
                icon: ListChecks,
                roles: ['admin', 'executive', 'mk_order', 'development', 'vn_pdt_mk'],
            },
            {
                labelKey: 'dev_chart',
                enLabel: 'Dev Chart',
                href: '/development/dev-chart',
                icon: GitBranch,
                roles: [
                    'admin',
                    'executive',
                    'development',
                    'mk_order',
                    'coach_order',
                    'vn_pdt_mk',
                ],
            },
            {
                labelKey: 'trials',
                enLabel: 'Color Trials',
                href: '/development/trials',
                icon: Palette,
            },
            {
                labelKey: 'tests',
                enLabel: 'Test Results',
                href: '/quality/tests',
                icon: FlaskConical,
            },
            {
                labelKey: 'nc',
                enLabel: 'Non-Conformance',
                href: '/quality/nc',
                icon: AlertTriangle,
            },
            {
                labelKey: 'pdt',
                enLabel: 'PDT Following',
                href: '/quality/pdt-following',
                icon: Activity,
                roles: [
                    'admin',
                    'executive',
                    'vn_pdt_mk',
                    'vn_pdt_quality',
                    'vn_design',
                    'development',
                ],
            },
            {
                labelKey: 'labels',
                enLabel: 'Labels',
                href: '/labels',
                icon: Tag,
                roles: ['admin', 'development', 'mk_order', 'coach_order', 'vn_pdt_mk'],
            },
            {
                labelKey: 'backing',
                enLabel: 'Backing Stock',
                href: '/inventory/backing',
                icon: Layers,
                roles: ['admin', 'vn_pdt_quality', 'vn_pdt_mk'],
            },
        ],
    },
    {
        labelKey: 'group_admin',
        enLabel: 'System',
        items: [
            {
                labelKey: 'items',
                enLabel: 'Item Master',
                href: '/master/items',
                icon: Database,
                roles: ['admin', 'executive', 'mk_order', 'coach_order', 'development'],
            },
            {
                labelKey: 'suppliers',
                enLabel: 'Suppliers (SP)',
                href: '/master/suppliers',
                icon: Users,
                roles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping'],
            },
            {
                labelKey: 'colors',
                enLabel: 'Color Master',
                href: '/master/colors',
                icon: Palette,
                roles: ['admin', 'executive', 'development', 'vn_design'],
            },
            {
                labelKey: 'codes',
                enLabel: 'Code Master',
                href: '/admin/codes',
                icon: Settings,
                roles: ['admin'],
            },
            {
                labelKey: 'users',
                enLabel: 'User Management',
                href: '/admin/users',
                icon: UserCog,
                roles: ['admin'],
            },
            {
                labelKey: 'approval_lines',
                enLabel: 'Approval Lines',
                href: '/admin/approval-lines',
                icon: FileSignature,
                roles: ['admin'],
            },
            {
                labelKey: 'i18n',
                enLabel: 'Language Management',
                href: '/admin/i18n',
                icon: Languages,
                roles: ['admin'],
            },
        ],
    },
    {
        labelKey: 'group_approvals',
        enLabel: 'Approvals',
        items: [
            {
                labelKey: 'approvals',
                enLabel: 'Approvals',
                href: '/approvals',
                icon: FileSignature,
            },
        ],
    },
    {
        labelKey: 'group_ai',
        enLabel: 'AI',
        items: [{ labelKey: 'ai', enLabel: 'AI Assistant', href: '/ai', icon: Bot }],
    },
];

const COLLAPSED_KEY = 'solto.sidebar.collapsed';

export function Sidebar({ userRole }: SidebarProps) {
    const pathname = usePathname();
    const tMenu = useT('menu');

    const filteredGroups = MENU_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.roles || item.roles.includes(userRole)),
    })).filter((group) => group.items.length > 0);

    // Pick the menu item whose href/matchPrefix is the longest match for the current path.
    // Prevents `/shipment/invoice` from also activating `/shipment`.
    const activeHref = (() => {
        let best: { href: string; len: number } | null = null;
        for (const g of filteredGroups) {
            for (const item of g.items) {
                const prefix = item.matchPrefix ?? item.href;
                if (prefix === '/') {
                    if (pathname === '/' && (best?.len ?? -1) < 1)
                        best = { href: item.href, len: 1 };
                    continue;
                }
                if (
                    pathname === item.href ||
                    pathname.startsWith(prefix + '/') ||
                    pathname === prefix
                ) {
                    if (!best || prefix.length > best.len)
                        best = { href: item.href, len: prefix.length };
                }
            }
        }
        return best?.href ?? null;
    })();

    // 사이드바 축소 상태 (localStorage 영속화)
    const [collapsed, setCollapsed] = useState(false);
    useEffect(() => {
        const saved = localStorage.getItem(COLLAPSED_KEY);
        if (saved === '1') setCollapsed(true);
    }, []);
    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev;
            localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0');
            return next;
        });
    };

    // hydration mismatch 회피 — 서버/클라이언트 Date.now() 가 다르므로 mount 이후에만 표시
    const [currentTime, setCurrentTime] = useState<Date | null>(null);

    // 시간 업데이트 (1초마다) — mount 직후 초기값 세팅 후 interval 갱신
    useEffect(() => {
        setCurrentTime(new Date());
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const formatDateTime = (timeZone: string) => {
        if (!currentTime) return { date: '', time: '' };
        const d = new Intl.DateTimeFormat('en-GB', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        }).formatToParts(currentTime);

        const parts: Record<string, string> = {};
        d.forEach(({ type, value }) => {
            parts[type] = value;
        });

        return {
            date: `${parts.year}/${parts.month}/${parts.day}`,
            time: `${parts.hour}:${parts.minute}:${parts.second}`,
        };
    };

    const locations = [
        { label: 'Seoul', zone: 'Asia/Seoul', lat: 37.5665, lon: 126.978 },
        { label: 'Dongguan', zone: 'Asia/Shanghai', lat: 23.0207, lon: 113.7518 }, // 동관(중국 표준시)
        { label: 'Ho Chi Minh', zone: 'Asia/Ho_Chi_Minh', lat: 10.8231, lon: 106.6297 },
        { label: 'New York', zone: 'America/New_York', lat: 40.7128, lon: -74.006 },
    ];

    // Open-Meteo 일괄 조회 (무료, 키 불필요) — 15분 캐시
    const weatherQ = useQuery({
        queryKey: ['sidebar-weather', locations.map((l) => `${l.lat},${l.lon}`).join('|')],
        queryFn: async () => {
            const lats = locations.map((l) => l.lat).join(',');
            const lons = locations.map((l) => l.lon).join(',');
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,is_day&timezone=auto`;
            const r = await fetch(url, { cache: 'no-store' });
            if (!r.ok) throw new Error('weather fetch failed');
            const data = (await r.json()) as
                | Array<{
                      current: { temperature_2m: number; weather_code: number; is_day: number };
                  }>
                | { current: { temperature_2m: number; weather_code: number; is_day: number } };
            return Array.isArray(data) ? data : [data];
        },
        refetchInterval: 15 * 60 * 1000,
        staleTime: 10 * 60 * 1000,
        retry: 1,
    });
    const weather = weatherQ.data;

    return (
        <aside
            className={`flex h-full flex-col bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] select-none transition-[width] duration-200 ${
                collapsed ? 'w-[80px]' : 'w-[240px]'
            }`}
        >
            {/* Logo + 토글 버튼 (최상단) */}
            <div
                className={`flex items-center border-b border-white/[0.06] ${
                    collapsed
                        ? 'justify-center px-2 flex-col h-16 p-2 space-y-1'
                        : 'h-14 justify-between px-4'
                }`}
            >
                <img src="/images/logo.png" alt="Solto ERP Logo" className="h-9 w-auto" />
                <button
                    onClick={toggleCollapsed}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-white/50 hover:text-white hover:bg-white/[0.06] transition-colors"
                    title={collapsed ? tMenu('expand', 'Expand') : tMenu('collapse', 'Collapse')}
                >
                    {collapsed ? (
                        <PanelLeftOpen className="h-[18px] w-[18px]" />
                    ) : (
                        <PanelLeftClose className="h-[18px] w-[18px]" />
                    )}
                </button>
            </div>

            {/* Menu */}
            <TooltipProvider delayDuration={200}>
                <nav
                    className={`flex-1 overflow-y-auto overflow-x-hidden py-3 ${collapsed ? 'px-0' : 'px-3'}`}
                >
                    {filteredGroups.map((group) => (
                        <SidebarGroup
                            key={group.labelKey}
                            group={group}
                            activeHref={activeHref}
                            collapsed={collapsed}
                        />
                    ))}
                </nav>
            </TooltipProvider>

            {/* Time — collapsed 상태에서는 숨김 */}
            {!collapsed && (
                <div className="flex flex-col justify-center border-t border-gray-900">
                    <div className="grid grid-cols-2 w-full gap-px bg-gray-900">
                        {locations.map((loc, idx) => {
                            const { date, time } = formatDateTime(loc.zone);
                            const w = weather?.[idx]?.current;
                            return (
                                <div
                                    key={loc.label}
                                    className="flex flex-col gap-0.5 p-2 bg-[hsl(var(--sidebar-background))]"
                                >
                                    <span className="font-bold flex justify-center text-[11px] truncate text-white/80">
                                        {loc.label}
                                    </span>
                                    <span className="flex justify-center text-[10px] font-mono font-semibold text-white">
                                        {date}
                                    </span>
                                    <span className="flex justify-center text-[12px] font-mono font-bold text-white">
                                        {time}
                                    </span>
                                    {w && (
                                        <span className="flex items-center justify-center gap-1 text-[11px] text-white/85">
                                            <WeatherIcon
                                                code={w.weather_code}
                                                isDay={w.is_day === 1}
                                            />
                                            <span className="font-mono">
                                                {Math.round(w.temperature_2m)}°
                                            </span>
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </aside>
    );
}

// ─────────────────────────────────────────────────────────────
// 날씨 아이콘 — Meteocons (jsDelivr CDN) 애니메이션 SVG
// https://github.com/basmilius/weather-icons (MIT)
// WMO weather_code → Meteocons 파일명 매핑
// ─────────────────────────────────────────────────────────────
// jsDelivr 의 npm 미러 — @bybas/weather-icons 2.0.0 (Bas Milius, MIT)
// 1년 immutable 캐시, 빠르고 안정적. (GitHub repo 직접 서빙은 jsDelivr 50MB 한도로 거부됨)
const METEOCONS_BASE =
    'https://cdn.jsdelivr.net/npm/@bybas/weather-icons@2.0.0/production/fill/all';

function meteoconName(code: number, isDay: boolean): string {
    if (code === 0) return isDay ? 'clear-day' : 'clear-night';
    if (code === 1 || code === 2) return isDay ? 'partly-cloudy-day' : 'partly-cloudy-night';
    if (code === 3) return 'overcast';
    if (code === 45 || code === 48) return isDay ? 'fog-day' : 'fog-night';
    if (code >= 51 && code <= 57) return 'drizzle';
    if (code >= 61 && code <= 67) return 'rain';
    if (code >= 80 && code <= 82)
        return isDay ? 'partly-cloudy-day-rain' : 'partly-cloudy-night-rain';
    if (code >= 71 && code <= 77) return 'snow';
    if (code === 85 || code === 86)
        return isDay ? 'partly-cloudy-day-snow' : 'partly-cloudy-night-snow';
    if (code === 95) return 'thunderstorms';
    if (code === 96 || code === 99) return 'thunderstorms-rain';
    return 'cloudy';
}

function WeatherIcon({ code, isDay }: { code: number; isDay: boolean }) {
    const name = meteoconName(code, isDay);
    return (
        <img
            src={`${METEOCONS_BASE}/${name}.svg`}
            alt=""
            className="size-5"
            loading="lazy"
            decoding="async"
        />
    );
}

function SidebarGroup({
    group,
    activeHref,
    collapsed,
}: {
    group: MenuGroup & { items: MenuItem[] };
    activeHref: string | null;
    collapsed: boolean;
}) {
    const tMenu = useT('menu');
    const hasActiveChild = group.items.some((item) => item.href === activeHref);
    const [isOpen, setIsOpen] = useState(group.defaultOpen ?? hasActiveChild);
    const menuLabel = (key: string, fallback: string) => {
        const value = tMenu(key, fallback);
        return value.startsWith('menu.') ? fallback : value;
    };
    const groupLabel = menuLabel(group.labelKey, group.enLabel);

    return (
        <div className={collapsed ? 'mb-0.5' : 'mb-2'}>
            {/* 그룹 라벨 — 펼침: 클릭 가능 토글 / 접힘: 작은 정적 라벨 */}
            {collapsed ? (
                <div
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex hover:bg-gray-800 items-center py-1 bg-gray-900 justify-start px-2 py-1 text-center text-[10px] font-bold cursor-pointer hover:text-white tracking-tight whitespace-nowrap text-white/60"
                >
                    <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
                    />
                    {groupLabel}
                </div>
            ) : (
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white/80 hover:text-white hover:font-bold transition-colors"
                >
                    <span>{groupLabel}</span>
                    <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
                    />
                </button>
            )}

            {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                        const isActive = item.href === activeHref;
                        const Icon = item.icon;

                        const linkContent = (
                            <Link
                                href={item.href}
                                className={`flex items-center rounded-lg text-[13px] transition-all duration-150 ${
                                    collapsed
                                        ? 'justify-center h-9 w-9 mx-auto'
                                        : 'gap-2.5 px-2.5 py-[7px]'
                                } ${
                                    isActive
                                        ? 'bg-[hsl(var(--sidebar-primary))] text-white font-bold shadow-sm shadow-blue-500/20'
                                        : 'text-white/80 hover:text-white hover:bg-white/10 hover:font-bold'
                                }`}
                            >
                                <Icon
                                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-white/40'}`}
                                    strokeWidth={isActive ? 2 : 1.5}
                                />
                                {!collapsed && (
                                    <span>{menuLabel(item.labelKey, item.enLabel)}</span>
                                )}
                            </Link>
                        );

                        // collapsed 상태에서만 Tooltip 활성
                        return collapsed ? (
                            <Tooltip key={item.href}>
                                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                                <TooltipContent side="right" sideOffset={8}>
                                    {menuLabel(item.labelKey, item.enLabel)}
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            <div key={item.href}>{linkContent}</div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
