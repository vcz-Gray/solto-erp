'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@solto/supabase/client';

const PUBLIC_PATHS = ['/login', '/register', '/pending'];

export function AuthGuard({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const [checked, setChecked] = useState(false);

    const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

    useEffect(() => {
        if (isPublic) {
            setChecked(true);
            return;
        }

        const supabase = createClient();
        supabase.auth.getUser().then(({ data, error }) => {
            if (error || !data.user) {
                router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
            } else {
                setChecked(true);
            }
        });
    }, [pathname, isPublic, router]);

    if (isPublic) return <>{children}</>;
    if (!checked) {
        return (
            <div className="flex h-screen items-center justify-center">
                <div className="text-sm text-gray-500">로딩 중...</div>
            </div>
        );
    }

    return <>{children}</>;
}
