/**
 * 도안 유사도 검색 엔진 — pgvector 코사인 유사도 기반
 * SPEC-14 Task 4.1
 */

export interface DesignSearchResult {
    id: string;
    design_code: string;
    image_url: string;
    thumbnail_url?: string;
    product_name?: string;
    season_code?: string;
    brand?: string;
    similarity: number;
    repeat_file_exists: boolean;
}

export interface DesignSearchParams {
    embedding: number[];
    limit?: number;
    threshold?: number;
    season_id?: string;
    brand?: string;
    exclude_id?: string;
}

/**
 * pgvector 유사도 검색 SQL 생성
 * Supabase RPC 또는 raw SQL로 실행
 */
export function buildSimilaritySearchSQL(params: DesignSearchParams): {
    query: string;
    args: unknown[];
} {
    const limit = params.limit || 20;
    const threshold = params.threshold || 0.5;

    let whereClause = `1 - (embedding <=> $1::vector) > $2`;
    const args: unknown[] = [JSON.stringify(params.embedding), threshold];
    let argIdx = 3;

    if (params.season_id) {
        whereClause += ` AND season_id = $${argIdx}`;
        args.push(params.season_id);
        argIdx++;
    }

    if (params.brand) {
        whereClause += ` AND brand = $${argIdx}`;
        args.push(params.brand);
        argIdx++;
    }

    if (params.exclude_id) {
        whereClause += ` AND id != $${argIdx}`;
        args.push(params.exclude_id);
        argIdx++;
    }

    const query = `
    SELECT
      di.id,
      di.design_code,
      di.image_url,
      di.thumbnail_url,
      p.canonical_name as product_name,
      s.code as season_code,
      di.brand,
      1 - (di.embedding <=> $1::vector) as similarity,
      EXISTS(SELECT 1 FROM repeat_patterns rp WHERE rp.design_image_id = di.id) as repeat_file_exists
    FROM design_images di
    LEFT JOIN products p ON di.product_id = p.id
    LEFT JOIN seasons s ON di.season_id = s.id
    WHERE ${whereClause}
    ORDER BY di.embedding <=> $1::vector
    LIMIT ${limit}
  `;

    return { query, args };
}

/** 유사도 점수 해석 */
export function interpretSimilarity(score: number): {
    level: 'HIGH' | 'MEDIUM' | 'LOW';
    label: string;
    color: string;
} {
    if (score >= 0.85) return { level: 'HIGH', label: '매우 유사', color: 'green' };
    if (score >= 0.7) return { level: 'MEDIUM', label: '유사', color: 'yellow' };
    return { level: 'LOW', label: '약간 유사', color: 'gray' };
}

/** 검색 결과 기반 추천 액션 */
export function getRecommendedAction(results: DesignSearchResult[]): {
    action: 'REUSE_REPEAT' | 'NEW_REPEAT' | 'REVIEW';
    message: string;
} {
    const highSimilarity = results.filter((r) => r.similarity >= 0.85);

    if (highSimilarity.length > 0 && highSimilarity.some((r) => r.repeat_file_exists)) {
        return {
            action: 'REUSE_REPEAT',
            message: `기존 리핏 파일 활용 가능 (${highSimilarity.length}건 유사 도안 발견)`,
        };
    }

    if (highSimilarity.length > 0) {
        return {
            action: 'REVIEW',
            message: `유사 도안 ${highSimilarity.length}건 발견 (리핏 파일 없음 — 확인 필요)`,
        };
    }

    return {
        action: 'NEW_REPEAT',
        message: '유사 도안 미발견 — 신규 리핏 작업 필요',
    };
}
