'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    CalendarRange,
    Mail,
    ScanSearch,
    FileText,
    BookOpen,
    ListChecks,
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
    Bot,
    ChevronDown,
    type LucideIcon,
    Clock,
    MapPin,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface SidebarProps {
    userRole: string;
    userName: string;
}

interface MenuItem {
    label: string;
    href: string;
    icon: LucideIcon;
    roles?: string[];
    /** 활성 상태 판별용 prefix (기본: href). 하위 페이지가 있는 메뉴에서 사용.
     *  예: PO 관리(href=/po)는 /po/parse/[id]에서도 활성 → matchPrefix='/po' */
    matchPrefix?: string;
}

interface MenuGroup {
    label: string;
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
    // ── 대시보드 ──
    {
        label: '대시보드',
        defaultOpen: true,
        items: [{ label: '대시보드', href: '/', icon: LayoutDashboard }],
    },

    // ── ①②③ 오더 관리 (핵심 플로우) ──
    // PO 파싱(/po/parse)은 PO 관리에서 행 클릭으로 진입하는 하위 화면 (D09 §1.4)
    // 미매칭 확인(/product-codes/queue)는 PO 파싱 중 미매칭 발생 시 진입
    // 제품 코드 관리(/product-codes) — 오더 관리 그룹 내
    {
        label: '오더 관리',
        defaultOpen: true,
        items: [
            { label: '통합 위클리', href: '/weekly', icon: CalendarRange },
            { label: 'PO 관리', href: '/po', icon: Mail },
            { label: 'PI 관리', href: '/pi', icon: FileText },
            { label: '제품 코드 관리', href: '/product-codes', icon: BookOpen, roles: ['admin', 'mk_order', 'coach_order'] },
        ],
    },

    // ── ④⑤ 생산 관리 ──
    {
        label: '생산 관리',
        items: [
            { label: 'STPO 발주', href: '/production/stpo', icon: Factory },
            { label: 'ML 관리', href: '/inventory/ml', icon: Package },
            { label: '전사지 관리', href: '/production/film', icon: Film },
            {
                label: 'DTP/잉크',
                href: '/production/dtp',
                icon: Printer,
                roles: ['admin', 'vn_design'],
            },
        ],
    },

    // ── ⑥⑦ 출하 관리 ──
    {
        label: '출하 관리',
        items: [
            { label: '출하 스케줄', href: '/shipment', icon: Ship },
            { label: '인보이스', href: '/shipment/invoice', icon: Receipt },
        ],
    },

    // ── ⑧ 정산 ──
    {
        label: '정산',
        items: [
            {
                label: 'B&S',
                href: '/finance/bs',
                icon: DollarSign,
                roles: ['admin', 'executive', 'accounting', 'shipping', 'vn_finance'],
            },
            {
                label: '물품대 (매출채권)',
                href: '/finance/receivables',
                icon: BarChart3,
                roles: ['admin', 'executive', 'accounting', 'vn_finance'],
            },
            {
                label: 'Debit Note',
                href: '/finance/debit-notes',
                icon: CreditCard,
                roles: ['admin', 'accounting', 'vn_finance', 'vn_design'],
            },
        ],
    },

    // ── 개발/품질 ──
    {
        label: '개발/품질',
        items: [
            { label: '컬러 트라이얼', href: '/development/trials', icon: Palette },
            { label: '테스트 결과', href: '/quality/tests', icon: FlaskConical },
            { label: 'NC 관리', href: '/quality/nc', icon: AlertTriangle },
            {
                label: '라벨 관리',
                href: '/labels',
                icon: Tag,
                roles: ['admin', 'development', 'mk_order', 'coach_order', 'vn_pdt_mk'],
            },
            {
                label: 'Backing 재고',
                href: '/inventory/backing',
                icon: Layers,
                roles: ['admin', 'vn_pdt_quality', 'vn_pdt_mk'],
            },
        ],
    },

    // ── 시스템 관리 (마스터 + 조직 + 관리자) ──
    {
        label: '시스템 관리',
        items: [
            {
                label: '아이템 마스터',
                href: '/master/items',
                icon: Database,
                roles: ['admin', 'executive', 'mk_order', 'coach_order', 'development'],
            },
            {
                label: '거래선(SP)',
                href: '/master/suppliers',
                icon: Users,
                roles: ['admin', 'executive', 'mk_order', 'coach_order', 'shipping'],
            },
            {
                label: '컬러 마스터',
                href: '/master/colors',
                icon: Palette,
                roles: ['admin', 'executive', 'development', 'vn_design'],
            },
            {
                label: '가격 관리',
                href: '/master/prices',
                icon: DollarSign,
                roles: ['admin', 'executive', 'accounting'],
            },
            { label: '코드 관리', href: '/admin/codes', icon: Settings, roles: ['admin'] },
            { label: '사용자 관리', href: '/admin/users', icon: UserCog, roles: ['admin'] },
        ],
    },

    // ── AI (Phase 4) ──
    {
        label: 'AI',
        items: [{ label: 'AI 어시스턴트', href: '/ai', icon: Bot }],
    },
];

export function Sidebar({ userRole }: SidebarProps) {
    const pathname = usePathname();

    const filteredGroups = MENU_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.roles || item.roles.includes(userRole)),
    })).filter((group) => group.items.length > 0);

    const [currentTime, setCurrentTime] = useState(new Date());

    // 시간 업데이트 (1초마다)
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const formatDateTime = (timeZone: string) => {
        const d = new Intl.DateTimeFormat('en-GB', {
            timeZone,
            year: '2-digit',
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
        { label: 'Seoul', zone: 'Asia/Seoul' },
        { label: 'Dongguan', zone: 'Asia/Shanghai' }, // 동관(중국 표준시)
        { label: 'Ho Chi Minh', zone: 'Asia/Ho_Chi_Minh' },
        { label: 'New York', zone: 'America/New_York' },
    ];

    return (
        <aside className="flex h-full w-[240px] flex-col bg-[hsl(var(--sidebar-background))] text-[hsl(var(--sidebar-foreground))] select-none">
            {/* Logo */}
            <div className="flex h-14 items-center gap-2.5 px-5 border-b border-white/[0.06]">
                <img src="/images/logo.png" alt="Solto ERP Logo" className="h-9 w-auto" />
            </div>

            {/* Menu */}
            <nav className="flex-1 overflow-y-auto py-3 px-3">
                {filteredGroups.map((group) => (
                    <SidebarGroup key={group.label} group={group} pathname={pathname} />
                ))}
            </nav>

            {/* Time */}
            <div className="flex flex-col justify-center p-3 border-t border-white/[0.06]">
                <div className="grid grid-cols-2 gap-2 mt-2 w-full">
                    {locations.map((loc) => {
                        const { date, time } = formatDateTime(loc.zone);
                        return (
                            <div key={loc.label} className="flex flex-col gap-0.5">
                                <div className="flex items-center justify-center gap-1 text-[11px]">
                                    <MapPin className="size-3 text-red-600" />
                                    <span className="font-medium truncate w-[75px] text-white/80">
                                        {loc.label}
                                    </span>
                                </div>
                                <span className="flex justify-center text-[10px] font-mono font-semibold text-white">
                                    {date}
                                </span>
                                <span className="flex justify-center text-[12px] font-mono font-bold text-white">
                                    {time}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </aside>
    );
}

function SidebarGroup({
    group,
    pathname,
}: {
    group: MenuGroup & { items: MenuItem[] };
    pathname: string;
}) {
    const hasActiveChild = group.items.some((item) => {
        const prefix = item.matchPrefix ?? item.href;
        return pathname === item.href || (prefix !== '/' && pathname.startsWith(prefix));
    });
    const [isOpen, setIsOpen] = useState(group.defaultOpen ?? hasActiveChild);

    return (
        <div className="mb-1">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white/80 hover:text-white hover:font-bold transition-colors"
            >
                <span>{group.label}</span>
                <ChevronDown
                    className={`h-3 w-3 transition-transform duration-200 ${isOpen ? '' : '-rotate-90'}`}
                />
            </button>
            {isOpen && (
                <div className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => {
                        const prefix = item.matchPrefix ?? item.href;
                        const isActive =
                            pathname === item.href ||
                            (prefix !== '/' && pathname.startsWith(prefix));
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-all duration-150 ${
                                    isActive
                                        ? 'bg-[hsl(var(--sidebar-primary))] text-white font-bold shadow-sm shadow-blue-500/20'
                                        : 'text-white/80 hover:text-white hover:bg-white/10 hover:font-bold'
                                }`}
                            >
                                <Icon
                                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-white/40'}`}
                                    strokeWidth={isActive ? 2 : 1.5}
                                />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
