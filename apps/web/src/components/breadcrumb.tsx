'use client'

/**
 * 브레드크럼 내비게이션
 * URL 경로를 기반으로 자동 생성, 사이드바에 없는 하위 화면도 커버
 *
 * 사용법:
 *   <Breadcrumb /> — 자동 (pathname 기반)
 *   <Breadcrumb items={[{ label: 'PO 관리', href: '/po' }, { label: 'PO 파싱 상세' }]} /> — 수동 오버라이드
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, Home } from 'lucide-react'

// 경로 → 레이블 매핑 (사이드바 메뉴 + 하위 화면 전부)
const ROUTE_LABELS: Record<string, string> = {
  '/': '대시보드',
  '/weekly': '통합 위클리',
  '/po': 'PO 관리',
  '/po/parse': 'PO 파싱 상세',
  '/pi': 'PI 관리',
  '/pi/create': 'PI 생성',
  '/product-codes': '제품 코드 관리',
  '/product-codes/queue': '미매칭 확인',
  '/production': '생산 관리',
  '/production/stpo': 'STPO 발주',
  '/production/film': '전사지 관리',
  '/production/dtp': 'DTP/잉크',
  '/inventory': '재고',
  '/inventory/ml': 'ML 관리',
  '/inventory/backing': 'Backing 재고',
  '/shipment': '출하 스케줄',
  '/shipment/invoice': '인보이스',
  '/finance': '정산',
  '/finance/bs': 'B&S',
  '/finance/receivables': '물품대',
  '/finance/debit-notes': 'Debit Note',
  '/development': '개발',
  '/development/trials': '컬러 트라이얼',
  '/quality': '품질',
  '/quality/tests': '테스트 결과',
  '/quality/nc': 'NC 관리',
  '/labels': '라벨 관리',
  '/labels/create': '라벨 생성',
  '/master': '마스터 데이터',
  '/master/items': '아이템 마스터',
  '/master/suppliers': '거래선(SP)',
  '/master/colors': '컬러 마스터',
  '/master/prices': '가격 관리',
  '/admin': '시스템 관리',
  '/admin/codes': '코드 관리',
  '/admin/users': '사용자 관리',
  '/org-chart': '조직도',
  '/notifications': '알림',
  '/ai': 'AI 어시스턴트',
  '/profile': '내 프로필',
  '/announcements': '전사 공지',
}

// 특수 경로: 부모가 사이드바 메뉴가 아닌 경우의 부모 오버라이드
const PARENT_OVERRIDE: Record<string, string> = {
  '/po/parse': '/po',              // PO 파싱 → PO 관리로 돌아감
  '/product-codes/queue': '/product-codes', // 미매칭 확인 → 제품 코드 관리
  '/pi/create': '/pi',             // PI 생성 → PI 관리
  '/labels/create': '/labels',     // 라벨 생성 → 라벨 관리
}

interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbProps {
  /** 수동 오버라이드 (생략 시 pathname 기반 자동 생성) */
  items?: BreadcrumbItem[]
}

export function Breadcrumb({ items: manualItems }: BreadcrumbProps) {
  const pathname = usePathname()

  const items: BreadcrumbItem[] = manualItems ?? buildBreadcrumb(pathname)

  // 대시보드(홈)에서는 브레드크럼 표시 안 함
  if (pathname === '/') return null

  return (
    <nav className="flex items-center gap-1 text-xs text-muted-foreground">
      <Link href="/" className="hover:text-foreground transition-colors">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="h-3 w-3" />
          {item.href && i < items.length - 1 ? (
            <Link href={item.href} className="hover:text-foreground transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}

function buildBreadcrumb(pathname: string): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = []

  // 동적 세그먼트 ([id]) 감지 — UUID 또는 숫자
  const segments = pathname.split('/').filter(Boolean)
  const lastSegment = segments[segments.length - 1] ?? ''
  const isDynamicLast = segments.length > 0 && /^[0-9a-f-]{8,}$/i.test(lastSegment)

  // 부모 오버라이드 확인
  const basePath = isDynamicLast
    ? '/' + segments.slice(0, -1).join('/')
    : pathname

  const parentPath = PARENT_OVERRIDE[basePath]

  if (parentPath) {
    // 오버라이드된 부모 경로 추가
    items.push({
      label: ROUTE_LABELS[parentPath] ?? parentPath,
      href: parentPath,
    })
  } else {
    // URL 세그먼트를 순회하며 중간 경로 추가
    let accumulated = ''
    for (let i = 0; i < segments.length; i++) {
      accumulated += '/' + segments[i]
      const label = ROUTE_LABELS[accumulated]

      // 마지막 세그먼트가 아니고, 레이블이 있으면 추가
      if (label && accumulated !== pathname) {
        items.push({ label, href: accumulated })
      }
    }
  }

  // 현재 페이지 (마지막 — 링크 없음)
  if (isDynamicLast) {
    // 동적 세그먼트: "상세" 레이블
    const parentLabel = ROUTE_LABELS[basePath]
    items.push({ label: `${parentLabel ?? ''} 상세`.trim() })
  } else {
    const currentLabel = ROUTE_LABELS[pathname]
    if (currentLabel) {
      items.push({ label: currentLabel })
    }
  }

  return items
}
