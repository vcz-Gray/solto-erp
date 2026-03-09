// Vercel KV 캐시 헬퍼 — 실제 KV 클라이언트는 apps/web에서 주입

export interface CacheClient {
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: unknown, options?: { ex?: number }): Promise<void>;
    del(key: string): Promise<void>;
}

/** 캐시 우선 조회, 미스 시 fetcher 실행 후 캐싱 */
export async function getCachedOrFetch<T>(
    cache: CacheClient | null,
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds: number,
): Promise<T> {
    if (cache) {
        try {
            const cached = await cache.get<T>(key);
            if (cached !== null) return cached;
        } catch {
            // KV 장애 시 graceful degradation — DB 직접 조회
        }
    }

    const data = await fetcher();

    if (cache) {
        try {
            await cache.set(key, data, { ex: ttlSeconds });
        } catch {
            // 캐시 저장 실패 무시
        }
    }

    return data;
}

/** 캐시 무효화 */
export async function invalidateCache(cache: CacheClient | null, ...keys: string[]): Promise<void> {
    if (!cache) return;
    try {
        await Promise.all(keys.map((k) => cache.del(k)));
    } catch {
        // 무효화 실패 무시
    }
}
