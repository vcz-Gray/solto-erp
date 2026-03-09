import type { CacheClient } from './cache';
import { CACHE_KEYS, CACHE_TTL } from '../constants';

export type Locale = 'ko' | 'en' | 'vi';

export interface I18nTerm {
    term_key: string;
    ko: string | null;
    en: string | null;
    vi: string | null;
}

/** i18n 용어 조회 (캐시 우선) */
export async function getTranslations(
    kv: CacheClient | null,
    locale: Locale,
    fetchFromDb: () => Promise<I18nTerm[]>,
): Promise<Record<string, string>> {
    const cacheKey = `${CACHE_KEYS.I18N}:${locale}`;

    // 캐시 시도
    if (kv) {
        try {
            const cached = await kv.get<Record<string, string>>(cacheKey);
            if (cached) return cached;
        } catch {
            // KV 장애 시 DB 직접 조회
        }
    }

    // DB 조회
    const terms = await fetchFromDb();
    const translations: Record<string, string> = {};
    for (const term of terms) {
        const value = term[locale];
        if (value) {
            translations[term.term_key] = value;
        }
    }

    // 캐시 저장
    if (kv) {
        try {
            await kv.set(cacheKey, translations, { ex: CACHE_TTL.I18N });
        } catch {
            // 캐시 저장 실패 무시
        }
    }

    return translations;
}

/** 번역 키로 값 조회 (fallback: key 자체 반환) */
export function t(translations: Record<string, string>, key: string): string {
    return translations[key] ?? key;
}
