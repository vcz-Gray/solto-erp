'use client';

import { Loader2 } from 'lucide-react';

export function PageLoading() {
    return (
        <div className="flex flex-1 items-center justify-center h-full min-h-[200px]">
            <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">로딩 중...</p>
            </div>
        </div>
    );
}
