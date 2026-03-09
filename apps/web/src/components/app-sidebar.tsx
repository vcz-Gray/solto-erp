'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
    label: string;
    href: string;
    children?: NavItem[];
}

const NAV_ITEMS: NavItem[] = [
    { label: '대시보드', href: '/' },
    {
        label: '마스터 데이터',
        href: '/master',
        children: [
            { label: '제품', href: '/master/products' },
            { label: '칼라', href: '/master/colors' },
            { label: '업체', href: '/master/suppliers' },
            { label: '공장', href: '/master/factories' },
            { label: '시즌', href: '/master/seasons' },
        ],
    },
    {
        label: '위클리 마스터',
        href: '/weekly',
        children: [
            { label: 'MK', href: '/weekly/mk' },
            { label: 'Coach', href: '/weekly/coach' },
        ],
    },
    {
        label: '정규화',
        href: '/normalization',
        children: [
            { label: '토큰 사전', href: '/normalization/dictionary' },
            { label: '확인 큐', href: '/normalization/queue' },
            { label: '통계', href: '/normalization/stats' },
        ],
    },
    {
        label: '관리',
        href: '/admin',
        children: [{ label: '사용자 관리', href: '/admin/users' }],
    },
];

export function AppSidebar() {
    const pathname = usePathname();

    // 인증 페이지에서는 사이드바 숨김
    if (
        pathname.startsWith('/login') ||
        pathname.startsWith('/register') ||
        pathname.startsWith('/pending')
    ) {
        return null;
    }

    return (
        <aside className="hidden w-52 shrink-0 border-r bg-white lg:block">
            <div className="flex h-12 items-center border-b px-4">
                <Link href="/" className="text-sm font-bold text-gray-900">
                    솔토 ERP
                </Link>
            </div>
            <nav className="p-2 text-xs">
                {NAV_ITEMS.map((item) => (
                    <NavGroup key={item.href} item={item} pathname={pathname} />
                ))}
            </nav>
        </aside>
    );
}

function NavGroup({ item, pathname }: { item: NavItem; pathname: string }) {
    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');

    if (!item.children) {
        return (
            <Link
                href={item.href}
                className={`block rounded px-3 py-1.5 ${isActive ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
            >
                {item.label}
            </Link>
        );
    }

    return (
        <div className="mb-1">
            <p
                className="px-3 py-1.5 font-semibold text-gray-400 uppercase tracking-wider"
                style={{ fontSize: '10px' }}
            >
                {item.label}
            </p>
            {item.children.map((child) => {
                const childActive =
                    pathname === child.href || pathname.startsWith(child.href + '/');
                return (
                    <Link
                        key={child.href}
                        href={child.href}
                        className={`block rounded px-3 py-1.5 pl-5 ${childActive ? 'bg-blue-50 font-semibold text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        {child.label}
                    </Link>
                );
            })}
        </div>
    );
}
