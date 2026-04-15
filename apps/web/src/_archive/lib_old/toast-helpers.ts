import { toast } from 'sonner';

const DEFAULT_DURATION = 3000;

/** 성공 토스트 (초록) */
export function showSuccess(message: string) {
    toast.success(message, { duration: DEFAULT_DURATION });
}

/** 에러 토스트 (빨강) */
export function showError(message: string) {
    toast.error(message, { duration: DEFAULT_DURATION });
}

/** 경고 토스트 (노랑) */
export function showWarning(message: string) {
    toast.warning(message, { duration: DEFAULT_DURATION });
}
