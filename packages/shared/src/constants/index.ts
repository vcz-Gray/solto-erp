// 공통 상수 정의

export const BRANDS = ['MK', 'COACH', 'KS'] as const;

export const PRODUCT_TYPES = [
    'SIGNATURE',
    'PRINT',
    'SOLID',
    'METALLIC',
    'FLOATER',
    'SAFFIANO',
] as const;

export const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE', 'DEVELOPING'] as const;

export const SEASON_TYPES = ['Spring', 'Fall', 'Trans', 'Resort', 'Holiday'] as const;

export const ORDER_STATUSES = [
    'PENDING',
    'PRODUCING',
    'SHIPPED',
    'COMPLETED',
    'CANCELLED',
] as const;

export const ROW_COLORS = ['WHITE', 'ORANGE', 'GRAY'] as const;

export const UNITS = ['M', 'YD', 'KG'] as const;

export const ROLE_LABELS: Record<string, string> = {
    admin: '관리자',
    executive: '경영진',
    mk_order: 'MK 오더팀',
    coach_order: '코치 오더팀',
    mk_dev: 'MK 개발팀',
    coach_dev: '코치 개발팀',
    shipping: '출고팀',
    accounting: '경리팀',
    factory_vn: '베트남 공장',
    viewer: '뷰어',
};

/** 캐시 키 접두사 */
export const CACHE_KEYS = {
    PRODUCTS: 'cache:products',
    COLORS: 'cache:colors',
    SUPPLIERS: 'cache:suppliers',
    FACTORIES: 'cache:factories',
    SEASONS: 'cache:seasons',
    TOKEN_DICT: 'cache:token-dict',
    ORDER_LINES: 'cache:order-lines',
    I18N: 'cache:i18n',
} as const;

/** 캐시 TTL (초) */
export const CACHE_TTL = {
    PRODUCTS: 3600, // 1시간
    COLORS: 3600, // 1시간
    SUPPLIERS: 3600, // 1시간
    FACTORIES: 86400, // 24시간
    SEASONS: 86400, // 24시간
    TOKEN_DICT: 1800, // 30분
    ORDER_LINES: 300, // 5분
    I18N: 86400, // 24시간
} as const;
