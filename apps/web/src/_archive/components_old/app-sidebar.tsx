'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@solto/supabase/client';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarRail,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@solto/ui';
import {
    LayoutDashboard,
    ShoppingCart,
    FileText,
    Truck,
    FlaskConical,
    BookOpen,
    BarChart3,
    Database,
    Shuffle,
    Mail,
    CalendarDays,
    Shield,
    Bot,
    ChevronRight,
    ChevronsUpDown,
    LogOut,
    Settings,
    CircleUser,
    Star,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface NavChild {
    label: string;
    href: string;
}

interface NavGroup {
    label: string;
    icon: React.ElementType;
    children: NavChild[];
}

interface UserInfo {
    email?: string;
    user_metadata?: { full_name?: string };
}

// ─── Favorites (localStorage) ────────────────────────────────────────────────

const FAV_KEY = 'solto-sidebar-favorites';

function loadFavorites(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    } catch {
        return [];
    }
}

function saveFavorites(favs: string[]) {
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
}

// ─── Role-based route access ─────────────────────────────────────────────────

const ROLE_ROUTES: Record<string, string[]> = {
    admin: ['*'],
    executive: ['*'],
    mk_order: [
        '/',
        '/po',
        '/weekly',
        '/pi',
        '/files',
        '/normalization',
        '/email',
        '/calendar',
        '/notifications',
    ],
    coach_order: [
        '/',
        '/po',
        '/weekly',
        '/pi',
        '/files',
        '/normalization',
        '/email',
        '/calendar',
        '/notifications',
    ],
    mk_dev: [
        '/',
        '/dev',
        '/transfer',
        '/labels',
        '/designs',
        '/repeats',
        '/inventory',
        '/files',
        '/calendar',
        '/notifications',
    ],
    coach_dev: [
        '/',
        '/dev',
        '/transfer',
        '/labels',
        '/designs',
        '/repeats',
        '/inventory',
        '/files',
        '/calendar',
        '/notifications',
    ],
    shipping: ['/', '/shipment', '/bs', '/production', '/files', '/calendar', '/notifications'],
    accounting: ['/', '/bs', '/ap', '/reports', '/projection', '/files', '/notifications'],
    factory_vn: ['/', '/production', '/shipment', '/files', '/notifications'],
    viewer: ['/', '/notifications'],
};

// ─── Navigation structure ────────────────────────────────────────────────────

const NAV_GROUPS: NavGroup[] = [
    {
        label: '대시보드',
        icon: LayoutDashboard,
        children: [{ label: '대시보드', href: '/' }],
    },
    {
        label: 'AI 어시스턴트',
        icon: Bot,
        children: [{ label: 'AI 어시스턴트', href: '/ai' }],
    },
    {
        label: '오더 관리',
        icon: ShoppingCart,
        children: [
            { label: 'PO 관리', href: '/po' },
            { label: 'PO 업로드', href: '/po/upload' },
            { label: '이미지 PO (OCR)', href: '/po/upload/image' },
            { label: '파싱 템플릿', href: '/po/templates' },
            { label: 'Coach RMS', href: '/po/coach-rms' },
            { label: '발주 필요 리스트', href: '/po/reorder-list' },
            { label: '오더정리파일', href: '/po/order-summary' },
            { label: 'ECV 파일', href: '/po/ecv' },
            { label: '위클리 마스터', href: '/weekly' },
            { label: 'PI 관리', href: '/pi' },
            { label: 'PI 발송', href: '/pi/send' },
            { label: 'PI 이력', href: '/pi/history' },
            { label: '발송 로그', href: '/pi/logs' },
        ],
    },
    {
        label: '출고 관리',
        icon: Truck,
        children: [
            { label: '출고 예정', href: '/shipment' },
            { label: '출고 등록', href: '/shipment/new' },
            { label: '출고 이력', href: '/shipment/history' },
            { label: '출고 대시보드', href: '/shipment/dashboard' },
            { label: '국내 간편 출고', href: '/shipment/domestic' },
            { label: '위클리 인보이스', href: '/shipment/weekly-invoice' },
            { label: 'VN 인보이스', href: '/shipment/vn-invoice' },
            { label: '거래명세표', href: '/shipment/transaction-statement' },
            { label: '출고예정 리스트', href: '/shipment/planned-list' },
            { label: '부킹 디테일', href: '/shipment/booking' },
            { label: '패킹/Contract', href: '/shipment/packing-contract' },
        ],
    },
    {
        label: '개발 관리',
        icon: FlaskConical,
        children: [
            { label: '개발차트', href: '/dev' },
            { label: '개발차트 (신)', href: '/dev/chart' },
            { label: 'FDS 관리', href: '/dev/fds' },
            { label: 'FDS 재구축', href: '/dev/fds/rebuild' },
            { label: '일괄 관리', href: '/dev/import' },
            { label: '코멘트 분류', href: '/dev/comments/classify' },
            { label: '공정 현황', href: '/production' },
            { label: '공정 토글', href: '/dev/production/toggle' },
            { label: '샘플 재고', href: '/inventory' },
            { label: '용도별 사용량', href: '/inventory/usage' },
            { label: '전사지', href: '/transfer' },
            { label: '전사지 그룹', href: '/transfer/groups' },
            { label: '전사지 워크플로우', href: '/transfer/workflow' },
            { label: '수량 정리', href: '/transfer/quantity-organize' },
            { label: 'VN 재고 입력', href: '/transfer/vn-stock' },
            { label: '위클리 입력', href: '/transfer/weekly-import' },
            { label: 'PSD 추출', href: '/transfer/psd-export' },
            { label: '라벨', href: '/labels' },
            { label: '라벨 이력', href: '/labels/history' },
            { label: '라벨 일괄', href: '/labels/batch' },
            { label: '라벨 관리', href: '/labels/manage' },
            { label: 'Submission form', href: '/labels/submission' },
        ],
    },
    {
        label: '경리',
        icon: BookOpen,
        children: [
            { label: 'B&S 장부', href: '/bs' },
            { label: 'CEO B&S', href: '/bs/ceo' },
            { label: 'CEO 리포트', href: '/bs/ceo/report' },
            { label: '결재 대기', href: '/bs/approval' },
            { label: '환율 관리', href: '/bs/exchange-rates' },
            { label: 'B&S 리포트', href: '/bs/report' },
            { label: '업체별 정리', href: '/bs/by-supplier' },
            { label: 'VN B&S 자동', href: '/bs/vn-auto' },
            { label: 'B&S 자동 입력', href: '/bs/auto-import' },
            { label: '물품대', href: '/ap' },
            { label: '거래 내역', href: '/ap/transactions' },
            { label: '연체 목록', href: '/ap/overdue' },
            { label: '연체 대시보드', href: '/ap/overdue-dashboard' },
            { label: '월말 마감', href: '/ap/closing' },
            { label: '물품대 리포트', href: '/ap/report' },
            { label: '물품대 요약', href: '/ap/summary' },
        ],
    },
    {
        label: '리포트',
        icon: BarChart3,
        children: [
            { label: '리포트 이력', href: '/reports' },
            { label: '리포트 설정', href: '/reports/settings' },
            { label: '리포트 미리보기', href: '/reports/preview' },
            { label: '발송 이력', href: '/reports/history' },
            { label: 'Projection 비교', href: '/projection' },
            { label: 'Projection 입력', href: '/projection/input' },
            { label: 'Projection 비교표', href: '/projection/compare' },
            { label: 'Projection 차트', href: '/projection/chart' },
        ],
    },
    {
        label: '마스터 데이터',
        icon: Database,
        children: [
            { label: '제품', href: '/master/products' },
            { label: '칼라', href: '/master/colors' },
            { label: '업체', href: '/master/suppliers' },
            { label: '공장', href: '/master/factories' },
            { label: '시즌', href: '/master/seasons' },
        ],
    },
    {
        label: '정규화',
        icon: Shuffle,
        children: [
            { label: '토큰 사전', href: '/normalization/dictionary' },
            { label: '확인 큐', href: '/normalization/queue' },
            { label: '통계', href: '/normalization/stats' },
        ],
    },
    {
        label: '이메일',
        icon: Mail,
        children: [
            { label: '이메일', href: '/email' },
            { label: '이메일 규칙', href: '/email/rules' },
            { label: '분류 결과', href: '/email/classify' },
            { label: '이메일 검색', href: '/email/search' },
            { label: '이메일 발송', href: '/email/send' },
            { label: 'Weekly mail', href: '/email/weekly-mail' },
        ],
    },
    {
        label: '캘린더',
        icon: CalendarDays,
        children: [
            { label: '캘린더', href: '/calendar/rebuild' },
            { label: '팀 캘린더', href: '/calendar/team' },
            { label: '공장 배분', href: '/allocation' },
            { label: '수동 배분', href: '/allocation/manual' },
            { label: '배분 이력', href: '/allocation/history' },
            { label: '공장 오더리스트', href: '/allocation/factory-orders' },
        ],
    },
    {
        label: '도안/테스트',
        icon: FileText,
        children: [
            { label: '도안 DB', href: '/designs' },
            { label: '도안 업로드', href: '/designs/upload' },
            { label: '도안 검색', href: '/designs/search' },
            { label: '리핏 이력', href: '/repeats' },
            { label: '리핏 관리', href: '/repeats/manage' },
            { label: '테스트 이력', href: '/tests' },
            { label: '테스트 업로드', href: '/tests/upload' },
            { label: '테스트 히스토리', href: '/tests/history' },
            { label: '이상 데이터', href: '/anomaly' },
            { label: '이상 관리', href: '/anomaly/detail' },
            { label: 'AI 단가 추천', href: '/anomaly/price' },
            { label: '재고 초과 분석', href: '/anomaly/stock-excess' },
        ],
    },
    {
        label: '관리자',
        icon: Shield,
        children: [
            { label: '사용자 관리', href: '/admin/users' },
            { label: '시스템 설정', href: '/admin/settings' },
            { label: '권한 관리', href: '/admin/settings/roles' },
            { label: '활동 로그', href: '/admin/settings/activity-logs' },
            { label: '데이터 잠금', href: '/admin/settings/data-lock' },
            { label: '공지사항', href: '/admin/settings/notices' },
            { label: '코드 마스터', href: '/admin/settings/code-masters' },
            { label: '데이터 보정', href: '/admin/settings/data-correction' },
            { label: '데이터 이관', href: '/admin/settings/migration' },
            { label: '시스템 모니터링', href: '/admin/settings/monitoring' },
            { label: '스케줄러', href: '/admin/settings/schedulers' },
            { label: '사용 통계', href: '/admin/settings/usage-stats' },
            { label: '핸드오프 규칙', href: '/admin/settings/handoff-rules' },
            { label: '조직도', href: '/admin/organization' },
        ],
    },
];

// Build a flat lookup: href → label for favorites display
const HREF_LABEL_MAP = new Map<string, string>();
for (const g of NAV_GROUPS) {
    for (const c of g.children) {
        HREF_LABEL_MAP.set(c.href, c.label);
    }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function canAccess(role: string, href: string): boolean {
    const routes = ROLE_ROUTES[role];
    if (!routes) return false;
    if (routes.includes('*')) return true;
    return routes.some((r) => href === r || href.startsWith(r + '/'));
}

/**
 * 정확한 active 판정:
 * - pathname이 child.href와 정확히 일치하면 active
 * - pathname이 child.href + '/...' 형태이면, 더 구체적인 다른 child가 없을 때만 active
 *   (예: pathname=/po/upload/image → /po/upload/image이 정확 매칭, /po는 매칭 안 됨)
 */
function isChildActive(childHref: string, pathname: string, allHrefs: string[]): boolean {
    if (pathname === childHref) return true;
    // pathname이 childHref의 하위 경로인 경우
    if (pathname.startsWith(childHref + '/')) {
        // 더 구체적인(더 긴) 매칭이 있으면 이 child는 active가 아님
        const hasMoreSpecific = allHrefs.some(
            (h) => h !== childHref && h.length > childHref.length && pathname.startsWith(h),
        );
        return !hasMoreSpecific;
    }
    return false;
}

function isGroupActive(group: NavGroup, pathname: string): boolean {
    const allHrefs = group.children.map((c) => c.href);
    return group.children.some((c) => isChildActive(c.href, pathname, allHrefs));
}

// ─── Collapsible Nav Group ───────────────────────────────────────────────────

function CollapsibleNavGroup({
    group,
    pathname,
    role,
    favorites,
    onToggleFav,
}: {
    group: NavGroup;
    pathname: string;
    role: string;
    favorites: Set<string>;
    onToggleFav: (href: string) => void;
}) {
    const visibleChildren = group.children.filter((c) => canAccess(role, c.href));
    if (visibleChildren.length === 0) return null;

    const active = isGroupActive(group, pathname);
    const [open, setOpen] = useState(active);
    const Icon = group.icon;
    const allHrefs = group.children.map((c) => c.href);

    // 단일 항목 그룹은 바로 링크
    if (visibleChildren.length === 1) {
        const child = visibleChildren[0]!;
        const childActive = isChildActive(child.href, pathname, allHrefs);
        return (
            <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={childActive} tooltip={group.label}>
                    <Link href={child.href}>
                        <Icon />
                        <span>{group.label}</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        );
    }

    return (
        <SidebarMenuItem>
            <SidebarMenuButton
                onClick={() => setOpen(!open)}
                isActive={active}
                tooltip={group.label}
            >
                <Icon />
                <span>{group.label}</span>
                <ChevronRight
                    className={`ml-auto transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
                />
            </SidebarMenuButton>
            {open && (
                <SidebarMenuSub>
                    {visibleChildren.map((child) => {
                        const childActive = isChildActive(child.href, pathname, allHrefs);
                        const isFav = favorites.has(child.href);
                        return (
                            <SidebarMenuSubItem key={child.href}>
                                <SidebarMenuSubButton asChild isActive={childActive}>
                                    <Link href={child.href} className="group/fav">
                                        <span className="flex-1 truncate">{child.label}</span>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                onToggleFav(child.href);
                                            }}
                                            className={`ml-1 shrink-0 ${
                                                isFav
                                                    ? 'text-yellow-500'
                                                    : 'text-transparent group-hover/fav:text-muted-foreground/50'
                                            } hover:text-yellow-500 transition-colors`}
                                            aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                                        >
                                            <Star
                                                className={`size-3 ${isFav ? 'fill-current' : ''}`}
                                            />
                                        </button>
                                    </Link>
                                </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                        );
                    })}
                </SidebarMenuSub>
            )}
        </SidebarMenuItem>
    );
}

// ─── Main Sidebar Component ──────────────────────────────────────────────────

export function AppSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState<UserInfo | null>(null);
    const [role, setRole] = useState<string>('viewer');
    const [favorites, setFavorites] = useState<Set<string>>(new Set());
    const [favOpen, setFavOpen] = useState(true);

    useEffect(() => {
        setFavorites(new Set(loadFavorites()));
    }, []);

    const toggleFavorite = useCallback((href: string) => {
        setFavorites((prev) => {
            const next = new Set(prev);
            if (next.has(href)) next.delete(href);
            else next.add(href);
            saveFavorites([...next]);
            return next;
        });
    }, []);

    useEffect(() => {
        const supabase = createClient();

        supabase.auth.getUser().then(async ({ data }) => {
            if (!data.user) return;
            setUser(data.user);

            const { data: profile } = await supabase
                .from('user_profiles')
                .select('role')
                .eq('id', data.user.id)
                .single();

            if (profile?.role) setRole(profile.role);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    // 인증 페이지에서는 사이드바 숨김
    if (
        pathname.startsWith('/login') ||
        pathname.startsWith('/register') ||
        pathname.startsWith('/pending')
    ) {
        return null;
    }

    async function handleSignOut() {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push('/login');
        router.refresh();
    }

    const userEmail = user?.email ?? '';
    const userName = user?.user_metadata?.full_name ?? userEmail.split('@')[0] ?? '사용자';
    const userInitial = (userName[0] ?? 'U').toUpperCase();

    const favArray = [...favorites].filter((href) => HREF_LABEL_MAP.has(href));

    return (
        <Sidebar collapsible="icon">
            {/* 헤더: 로고 */}
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/">
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <span className="text-sm font-bold">S</span>
                                </div>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-semibold">SOLTO ERP</span>
                                    <span className="truncate text-xs text-muted-foreground">
                                        Solto Industries Co.,Ltd.
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            {/* 네비게이션 */}
            <SidebarContent>
                {/* 즐겨찾기 섹션 (접기 가능) */}
                {favArray.length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel
                            className="cursor-pointer select-none"
                            onClick={() => setFavOpen((v) => !v)}
                        >
                            <Star className="size-3 mr-1 fill-yellow-500 text-yellow-500" />
                            즐겨찾기
                            <ChevronRight
                                className={`ml-auto size-3 transition-transform duration-200 ${favOpen ? 'rotate-90' : ''}`}
                            />
                        </SidebarGroupLabel>
                        {favOpen && (
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {favArray.map((href) => {
                                        const isActive = pathname === href;
                                        return (
                                            <SidebarMenuItem key={href}>
                                                <SidebarMenuButton asChild isActive={isActive}>
                                                    <Link href={href}>
                                                        <span>{HREF_LABEL_MAP.get(href)}</span>
                                                    </Link>
                                                </SidebarMenuButton>
                                            </SidebarMenuItem>
                                        );
                                    })}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        )}
                    </SidebarGroup>
                )}

                <SidebarGroup>
                    <SidebarGroupLabel>메뉴</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {NAV_GROUPS.map((group) => (
                                <CollapsibleNavGroup
                                    key={group.label}
                                    group={group}
                                    pathname={pathname}
                                    role={role}
                                    favorites={favorites}
                                    onToggleFav={toggleFavorite}
                                />
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            {/* 푸터: 사용자 메뉴 */}
            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <SidebarMenuButton
                                    size="lg"
                                    className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                                >
                                    <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-semibold">
                                        {userInitial}
                                    </div>
                                    <div className="grid flex-1 text-left text-sm leading-tight">
                                        <span className="truncate font-semibold">{userName}</span>
                                        <span className="truncate text-xs text-muted-foreground">
                                            {role}
                                        </span>
                                    </div>
                                    <ChevronsUpDown className="ml-auto size-4" />
                                </SidebarMenuButton>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                                side="bottom"
                                align="end"
                                sideOffset={4}
                            >
                                <DropdownMenuItem asChild>
                                    <Link
                                        href="/admin/settings"
                                        className="flex items-center gap-2"
                                    >
                                        <Settings className="size-4" />
                                        설정
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/notifications" className="flex items-center gap-2">
                                        <CircleUser className="size-4" />
                                        알림
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={handleSignOut}
                                    className="flex items-center gap-2 text-destructive"
                                >
                                    <LogOut className="size-4" />
                                    로그아웃
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}
