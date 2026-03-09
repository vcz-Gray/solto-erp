// Description 정규화 유틸리티 — 토큰 분해, 분류, confidence 계산

import type { TokenCategory } from '../types/normalization';

const SEPARATORS = /[\s/\-_,;()]+/;

/** Description 문자열을 토큰 배열로 분해 */
export function tokenize(description: string): string[] {
    return description
        .toUpperCase()
        .trim()
        .split(SEPARATORS)
        .filter((t) => t.length > 0);
}

/** 토큰을 사전 기반으로 분류 */
export function classifyToken(
    token: string,
    dictionary: { token: string; category: TokenCategory; synonyms: string[] }[],
): { token: string; category: TokenCategory } | null {
    // 정확 매칭
    const exact = dictionary.find((d) => d.token.toUpperCase() === token.toUpperCase());
    if (exact) return { token, category: exact.category };

    // 동의어 매칭
    for (const entry of dictionary) {
        if (entry.synonyms.some((s) => s.toUpperCase() === token.toUpperCase())) {
            return { token, category: entry.category };
        }
    }

    return null;
}

/** 두 토큰 집합 간 Jaccard 유사도 계산 */
export function jaccardSimilarity(setA: string[], setB: string[]): number {
    const a = new Set(setA.map((s) => s.toUpperCase()));
    const b = new Set(setB.map((s) => s.toUpperCase()));
    const intersection = new Set([...a].filter((x) => b.has(x)));
    const union = new Set([...a, ...b]);
    if (union.size === 0) return 0;
    return intersection.size / union.size;
}
