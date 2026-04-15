'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

// ─── Route label mapping ─────────────────────────────────────────────────────

const ROUTE_LABELS: Record<string, string> = {
    '/': '대시보드',
    '/po': 'PO 관리',
    '/po/upload': 'PO 업로드',
    '/po/templates': '파싱 템플릿',
    '/po/coach-rms': 'Coach RMS',
    '/weekly': '위클리 마스터',
    '/weekly/mk': 'MK',
    '/weekly/coach': 'Coach',
    '/pi': 'PI 관리',
    '/pi/history': 'PI 이력',
    '/pi/logs': '발송 로그',
    '/shipment': '출고 관리',
    '/shipment/new': '출고 등록',
    '/shipment/history': '출고 이력',
    '/shipment/dashboard': '출고 대시보드',
    '/dev': '개발 관리',
    '/dev/fds': 'FDS 관리',
    '/production': '공정 현황',
    '/inventory': '샘플 재고',
    '/transfer': '전사지',
    '/transfer/orders': '발주 관리',
    '/transfer/shipments': '출고 관리',
    '/labels': '라벨',
    '/labels/history': '라벨 이력',
    '/bs': 'B&S 장부',
    '/bs/approval': '결재 대기',
    '/bs/exchange-rates': '환율 관리',
    '/bs/report': 'B&S 리포트',
    '/ap': '물품대',
    '/ap/transactions': '거래 내역',
    '/ap/overdue': '연체 목록',
    '/ap/closing': '월말 마감',
    '/ap/report': '물품대 리포트',
    '/reports': '리포트',
    '/reports/settings': '리포트 설정',
    '/projection': 'Projection',
    '/projection/chart': 'Projection 차트',
    '/master/products': '제품',
    '/master/colors': '칼라',
    '/master/suppliers': '업체',
    '/master/factories': '공장',
    '/master/seasons': '시즌',
    '/normalization/dictionary': '토큰 사전',
    '/normalization/queue': '확인 큐',
    '/normalization/stats': '통계',
    '/email': '이메일',
    '/email/rules': '이메일 규칙',
    '/calendar': '캘린더',
    '/allocation': '공장 배분',
    '/designs': '도안 DB',
    '/repeats': '리핏 이력',
    '/tests': '테스트 이력',
    '/anomaly': '이상 데이터',
    '/ai': 'AI 어시스턴트',
    '/notifications': '알림',
    '/files': '파일 관리',
    '/admin/users': '사용자 관리',
    '/admin/settings': '시스템 설정',
    '/admin/settings/roles': '권한 관리',
    '/admin/settings/activity-logs': '활동 로그',
    '/admin/settings/data-lock': '데이터 잠금',
    '/admin/settings/notices': '공지사항',
    '/admin/settings/code-masters': '코드 마스터',
    '/admin/settings/data-correction': '데이터 보정',
    '/admin/settings/migration': '데이터 이관',
    '/admin/settings/monitoring': '시스템 모니터링',
    '/admin/settings/schedulers': '스케줄러',
    '/admin/settings/usage-stats': '사용 통계',
    '/admin/settings/handoff-rules': '핸드오프 규칙',
    '/admin/organization': '조직도',
    '/bs/ceo': 'CEO B&S 요약',
    '/dev/import': '개발차트 일괄 관리',
    '/reports/preview': '리포트 미리보기',
    '/reports/settings/customize': '리포트 커스터마이징',
    '/projection/input': 'Projection 입력',
    '/ap/summary': '물품대 요약',
    '/anomaly/detail': '이상 데이터 관리',
    '/anomaly/price': 'AI 단가 추천',
    '/notifications/settings': '알림 설정',
    '/email/classify': '이메일 분류 결과',
    '/allocation/history': '배분 이력',
    '/calendar/rebuild': '캘린더',
    '/designs/upload': '도안 업로드',
    '/tests/upload': '테스트 업로드',
    '/repeats/manage': '리핏 관리',
    '/transfer/groups': '전사지 그룹',
    '/files/search': '파일 검색',
    '/shipment/domestic': '국내 간편 출고',
    '/po/upload/image': '이미지 PO (OCR)',
    '/pi/send': 'PI 발송',
    '/bs/ceo/report': 'CEO B&S 리포트',
    '/dev/chart': '개발차트 (신)',
    '/dev/fds/rebuild': 'FDS 재구축',
    '/dev/production/toggle': '공정 토글',
    '/transfer/workflow': '전사지 워크플로우',
    '/labels/batch': '라벨 일괄 생성',
    '/labels/manage': '라벨 관리',
    '/ap/overdue-dashboard': '연체 대시보드',
    '/reports/history': '발송 이력',
    '/projection/compare': 'Projection 비교표',
    '/email/search': '이메일 검색',
    '/email/send': '이메일 발송',
    '/allocation/manual': '수동 배분',
    '/allocation/factory-orders': '공장 오더리스트',
    '/calendar/team': '팀 캘린더',
    '/tests/history': '테스트 히스토리',
};

// 상위 경로 그룹 매핑
const PARENT_GROUPS: Record<string, string> = {
    '/po': '오더 관리',
    '/weekly': '오더 관리',
    '/pi': '오더 관리',
    '/shipment': '출고 관리',
    '/dev': '개발 관리',
    '/production': '개발 관리',
    '/inventory': '개발 관리',
    '/transfer': '개발 관리',
    '/labels': '개발 관리',
    '/bs': '경리',
    '/ap': '경리',
    '/reports': '리포트',
    '/projection': '리포트',
    '/master': '마스터 데이터',
    '/normalization': '정규화',
    '/designs': '도안/테스트',
    '/repeats': '도안/테스트',
    '/tests': '도안/테스트',
    '/anomaly': '도안/테스트',
    '/admin': '관리자',
};

interface Crumb {
    label: string;
    href?: string;
}

function buildCrumbs(pathname: string): Crumb[] {
    if (pathname === '/') return [{ label: '대시보드' }];

    const crumbs: Crumb[] = [];

    // 상위 그룹 찾기
    const parentKey = Object.keys(PARENT_GROUPS).find(
        (k) => pathname === k || pathname.startsWith(k + '/'),
    );
    if (parentKey) {
        crumbs.push({ label: PARENT_GROUPS[parentKey]! });
    }

    // 현재 경로 라벨
    const label = ROUTE_LABELS[pathname];
    if (label) {
        crumbs.push({ label });
    } else {
        // 동적 경로 (예: /bs/[id]) - 상위 경로 라벨 + ID
        const segments = pathname.split('/').filter(Boolean);
        if (segments.length >= 2) {
            const parentPath = '/' + segments.slice(0, -1).join('/');
            const parentLabel = ROUTE_LABELS[parentPath];
            if (parentLabel) {
                crumbs.push({ label: parentLabel, href: parentPath });
            }
            crumbs.push({ label: segments[segments.length - 1]! });
        } else {
            crumbs.push({ label: segments[0] ?? pathname });
        }
    }

    return crumbs;
}

export function BreadcrumbNav() {
    const pathname = usePathname();
    const crumbs = buildCrumbs(pathname);

    return (
        <nav
            aria-label="breadcrumb"
            className="flex items-center gap-1 text-sm text-muted-foreground"
        >
            {crumbs.map((crumb, i) => (
                <Fragment key={i}>
                    {i > 0 && <ChevronRight className="size-3.5" />}
                    {crumb.href ? (
                        <Link href={crumb.href} className="hover:text-foreground transition-colors">
                            {crumb.label}
                        </Link>
                    ) : i === crumbs.length - 1 ? (
                        <span className="font-medium text-foreground">{crumb.label}</span>
                    ) : (
                        <span>{crumb.label}</span>
                    )}
                </Fragment>
            ))}
        </nav>
    );
}
