/**
 * 통화 포맷 유틸리티 및 공통 포맷 헬퍼
 */

/**
 * 통화 포맷 함수
 * - KRW: ₩1,234,567 (소수점 없음, 천단위 콤마)
 * - USD: $1,234.56 (소수점 2자리, 천단위 콤마)
 * - null/undefined/NaN → '-'
 */
export function formatCurrency(amount: number | null | undefined, currency: 'KRW' | 'USD'): string {
    if (amount == null || isNaN(amount)) return '-';

    if (currency === 'KRW') {
        return `₩${Math.round(amount).toLocaleString('ko-KR')}`;
    }

    return `$${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

/**
 * 날짜 포맷 함수 — 한국식 (YYYY.MM.DD)
 * - 유효하지 않은 날짜 → '-'
 */
export function formatDate(date: string | Date | null | undefined): string {
    if (!date) return '-';

    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '-';

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    return `${year}.${month}.${day}`;
}

/**
 * 숫자 포맷 함수 — 천단위 콤마
 * - null/undefined/NaN → '-'
 */
export function formatNumber(num: number | null | undefined): string {
    if (num == null || isNaN(num)) return '-';
    return num.toLocaleString('ko-KR');
}

/**
 * 파일 크기 포맷 함수
 * - bytes → KB/MB/GB
 */
export function formatFileSize(bytes: number | null | undefined): string {
    if (bytes == null || isNaN(bytes)) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
