'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
    CommandDialog,
    CommandInput,
    CommandList,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandSeparator,
} from '@solto/ui';
import {
    Search,
    Package,
    Palette,
    Building2,
    FileText,
    ShoppingCart,
    LayoutDashboard,
    Settings,
    Calendar,
} from 'lucide-react';
import { createClient } from '@solto/supabase/client';

interface SearchResult {
    id: string;
    label: string;
    description?: string;
    href: string;
    icon: React.ReactNode;
    group: string;
}

const QUICK_LINKS: SearchResult[] = [
    {
        id: 'dashboard',
        label: '대시보드',
        href: '/',
        icon: <LayoutDashboard className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'weekly',
        label: '위클리 마스터',
        href: '/weekly',
        icon: <FileText className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'po',
        label: 'PO 관리',
        href: '/po',
        icon: <ShoppingCart className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'products',
        label: '제품 관리',
        href: '/master/products',
        icon: <Package className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'colors',
        label: '칼라 관리',
        href: '/master/colors',
        icon: <Palette className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'suppliers',
        label: '업체 관리',
        href: '/master/suppliers',
        icon: <Building2 className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'calendar',
        label: '캘린더',
        href: '/calendar',
        icon: <Calendar className="size-4" />,
        group: '바로가기',
    },
    {
        id: 'settings',
        label: '시스템 설정',
        href: '/admin/settings',
        icon: <Settings className="size-4" />,
        group: '바로가기',
    },
];

export function GlobalSearch() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [searching, setSearching] = useState(false);
    const router = useRouter();

    // Cmd+K shortcut
    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const search = useCallback(async (q: string) => {
        if (!q.trim()) {
            setResults([]);
            return;
        }
        setSearching(true);
        const supabase = createClient();
        const searchResults: SearchResult[] = [];

        // Search products
        const { data: products } = await supabase
            .from('products')
            .select('id, canonical_name, internal_code, brand')
            .is('deleted_at', null)
            .or(`canonical_name.ilike.%${q}%,internal_code.ilike.%${q}%`)
            .limit(5);
        for (const p of products ?? []) {
            searchResults.push({
                id: `product-${p.id}`,
                label: p.canonical_name as string,
                description: `${p.internal_code} · ${p.brand}`,
                href: '/master/products',
                icon: <Package className="size-4" />,
                group: '제품',
            });
        }

        // Search suppliers
        const { data: suppliers } = await supabase
            .from('suppliers')
            .select('id, name, short_name, country')
            .is('deleted_at', null)
            .or(`name.ilike.%${q}%,short_name.ilike.%${q}%`)
            .limit(5);
        for (const s of suppliers ?? []) {
            searchResults.push({
                id: `supplier-${s.id}`,
                label: s.name as string,
                description: `${s.short_name ?? ''} · ${s.country ?? ''}`,
                href: '/master/suppliers',
                icon: <Building2 className="size-4" />,
                group: '업체',
            });
        }

        // Search colors
        const { data: colors } = await supabase
            .from('colors')
            .select('id, canonical_name, p_code, brand')
            .is('deleted_at', null)
            .or(`canonical_name.ilike.%${q}%,p_code.ilike.%${q}%`)
            .limit(5);
        for (const c of colors ?? []) {
            searchResults.push({
                id: `color-${c.id}`,
                label: c.canonical_name as string,
                description: `${c.p_code ?? ''} · ${c.brand}`,
                href: '/master/colors',
                icon: <Palette className="size-4" />,
                group: '칼라',
            });
        }

        setResults(searchResults);
        setSearching(false);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => search(query), 300);
        return () => clearTimeout(timer);
    }, [query, search]);

    function handleSelect(href: string) {
        setOpen(false);
        setQuery('');
        router.push(href);
    }

    // Group results
    const grouped = new Map<string, SearchResult[]>();
    for (const r of results) {
        const arr = grouped.get(r.group) ?? [];
        arr.push(r);
        grouped.set(r.group, arr);
    }

    const filteredLinks = query
        ? QUICK_LINKS.filter((l) => l.label.toLowerCase().includes(query.toLowerCase()))
        : QUICK_LINKS;

    return (
        <CommandDialog open={open} onOpenChange={setOpen}>
            <CommandInput
                placeholder="제품, 업체, 칼라, 페이지 검색... (⌘K)"
                value={query}
                onValueChange={setQuery}
            />
            <CommandList>
                <CommandEmpty>{searching ? '검색 중...' : '검색 결과가 없습니다'}</CommandEmpty>
                {filteredLinks.length > 0 && (
                    <CommandGroup heading="바로가기">
                        {filteredLinks.map((link) => (
                            <CommandItem key={link.id} onSelect={() => handleSelect(link.href)}>
                                {link.icon}
                                <span className="ml-2">{link.label}</span>
                            </CommandItem>
                        ))}
                    </CommandGroup>
                )}
                {Array.from(grouped.entries()).map(([group, items]) => (
                    <CommandGroup key={group} heading={group}>
                        {items.map((item) => (
                            <CommandItem key={item.id} onSelect={() => handleSelect(item.href)}>
                                {item.icon}
                                <div className="ml-2 flex flex-col">
                                    <span>{item.label}</span>
                                    {item.description && (
                                        <span className="text-xs text-muted-foreground">
                                            {item.description}
                                        </span>
                                    )}
                                </div>
                            </CommandItem>
                        ))}
                    </CommandGroup>
                ))}
            </CommandList>
        </CommandDialog>
    );
}
