'use client';

import { useEffect } from 'react';

interface ShortcutConfig {
    key: string;
    ctrl?: boolean;
    meta?: boolean;
    shift?: boolean;
    handler: () => void;
}

/**
 * 글로벌 키보드 단축키 훅
 * - Cmd+K: 글로벌 검색 (GlobalSearch 컴포넌트에서 처리)
 * - Cmd+S: 저장 (기본 브라우저 동작 방지)
 */
export function useKeyboardShortcuts(shortcuts: ShortcutConfig[]) {
    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            for (const s of shortcuts) {
                const ctrlMatch = s.ctrl ? e.ctrlKey : true;
                const metaMatch = s.meta ? e.metaKey : true;
                const shiftMatch = s.shift ? e.shiftKey : !e.shiftKey;

                if (
                    e.key.toLowerCase() === s.key.toLowerCase() &&
                    ctrlMatch &&
                    metaMatch &&
                    shiftMatch
                ) {
                    e.preventDefault();
                    s.handler();
                    return;
                }
            }
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [shortcuts]);
}
