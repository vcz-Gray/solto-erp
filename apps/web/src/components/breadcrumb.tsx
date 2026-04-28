'use client';

/**
 * 브레드크럼 내비게이션
 * URL 경로 → i18n_terms 번역 키. DB에서 라벨을 읽어 다국어 지원.
 *
 * 사용법:
 *   <Breadcrumb /> — 자동 (pathname 기반)
 *   <Breadcrumb items={[{ label: 'XXX', href: '/po' }]} /> — 수동 오버라이드
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/i18n/use-t';
import { ChevronRight, Home } from 'lucide-react';

// 경로 → 번역 키 (네임스페이스.키 형식)
const ROUTE_KEYS: Record<string, string> = {
    '/': 'dashboard.title',
    '/weekly': 'weekly.title',
    '/po': 'po.title',
    '/po/parse': 'po_parse.title',
    '/pi': 'pi.title',
    '/product-codes': 'product_codes.title',
    '/product-codes/queue': 'product_codes_queue.title',
    '/production': 'menu.group_production',
    '/production/stpo': 'stpo.title',
    '/production/film': 'film.title',
    '/production/dtp': 'dtp.title',
    '/inventory': 'breadcrumb.inventory_group',
    '/inventory/ml': 'ml_inventory.title',
    '/inventory/backing': 'backing.title',
    '/shipment': 'shipment.title',
    '/shipment/invoice': 'invoice.title',
    '/finance': 'menu.group_finance',
    '/finance/bs': 'bs.title',
    '/finance/receivables': 'fin_receivables.title',
    '/finance/debit-notes': 'debit_notes.title',
    '/development': 'breadcrumb.development_group',
    '/development/trials': 'trials.title',
    '/quality': 'breadcrumb.quality_group',
    '/quality/tests': 'tests.title',
    '/quality/nc': 'nc.title',
    '/labels': 'labels.title',
    '/master': 'breadcrumb.master_group',
    '/master/items': 'master_items.title',
    '/master/suppliers': 'master_suppliers.title',
    '/master/colors': 'master_colors.title',
    '/master/prices': 'master_prices.title',
    '/admin': 'menu.group_admin',
    '/admin/codes': 'codes.title',
    '/admin/users': 'user_mgmt.title',
    '/admin/i18n': 'i18n_admin.title',
    '/org-chart': 'org_chart.title',
    '/notifications': 'notifications_page.title',
    '/ai': 'ai_assistant.title',
    '/profile': 'profile.title',
    '/announcements': 'announcements_page.title',
};

const PARENT_OVERRIDE: Record<string, string> = {
    '/po/parse': '/po',
    '/product-codes/queue': '/product-codes',
};

interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface BreadcrumbProps {
    items?: BreadcrumbItem[];
}

export function Breadcrumb({ items: manualItems }: BreadcrumbProps) {
    const pathname = usePathname();
    // 루트 네임스페이스 — t('weekly.title', 'Integrated Weekly') 같이 호출
    const t = useT();

    const labelFor = (path: string): string | null => {
        const key = ROUTE_KEYS[path];
        if (!key) return null;
        try {
            const v = t(key);
            return v && v !== key ? v : null;
        } catch {
            return null;
        }
    };

    if (pathname === '/') {
        return (
            <nav className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link href="/" className="hover:text-foreground transition-colors">
                    <Home className="h-3.5 w-3.5" />
                </Link>
            </nav>
        );
    }

    const items: BreadcrumbItem[] = manualItems ?? buildBreadcrumb(pathname, labelFor, t);

    return (
        <nav className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">
                <Home className="h-3.5 w-3.5" />
            </Link>
            {items.map((item, i) => (
                <span key={i} className="flex items-center gap-1 whitespace-nowrap">
                    <ChevronRight className="h-3 w-3" />
                    {item.href && i < items.length - 1 ? (
                        <Link href={item.href} className="hover:text-foreground transition-colors">
                            {item.label}
                        </Link>
                    ) : (
                        <span className="text-foreground font-medium">{item.label}</span>
                    )}
                </span>
            ))}
        </nav>
    );
}

function buildBreadcrumb(
    pathname: string,
    labelFor: (path: string) => string | null,
    t: ReturnType<typeof useT>,
): BreadcrumbItem[] {
    const items: BreadcrumbItem[] = [];

    const segments = pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1] ?? '';
    const isDynamicLast = segments.length > 0 && /^[0-9a-f-]{8,}$/i.test(lastSegment);

    const basePath = isDynamicLast ? '/' + segments.slice(0, -1).join('/') : pathname;
    const parentPath = PARENT_OVERRIDE[basePath];

    if (parentPath) {
        const parentLabel = labelFor(parentPath);
        if (parentLabel) items.push({ label: parentLabel, href: parentPath });
    } else {
        let accumulated = '';
        for (let i = 0; i < segments.length; i++) {
            accumulated += '/' + segments[i];
            const label = labelFor(accumulated);
            if (label && accumulated !== pathname) {
                items.push({ label, href: accumulated });
            }
        }
    }

    if (isDynamicLast) {
        const parentLabel = labelFor(basePath) ?? '';
        let detail = parentLabel;
        try {
            const suffix = t('breadcrumb.detail_suffix', 'Detail');
            if (suffix && suffix !== 'breadcrumb.detail_suffix') {
                detail = `${parentLabel} ${suffix}`.trim();
            }
        } catch {
            // ignore
        }
        items.push({ label: detail });
    } else {
        const currentLabel = labelFor(pathname);
        if (currentLabel) {
            items.push({ label: currentLabel });
        }
    }

    return items;
}
