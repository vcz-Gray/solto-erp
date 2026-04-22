'use client'

/**
 * 대시보드 헤더 — 개인/유틸리티 메뉴
 * 사이드바 = 업무 프로세스 메뉴
 * 헤더 = 개인 메뉴 (알림, 조직도, 공지, 프로필)
 */

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@solto/supabase/client'
import {
  Bell,
  Users,
  Megaphone,
  User,
  LogOut,
  Settings,
  Globe,
  ChevronDown,
} from 'lucide-react'
import { Breadcrumb } from '@/components/breadcrumb'

interface HeaderProps {
  userName: string
  userRole: string
}

export function Header({ userName, userRole }: HeaderProps) {
  const router = useRouter()
  const [profileOpen, setProfileOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="h-12 border-b bg-card flex items-center justify-between px-5 shrink-0">
      {/* 좌측: 브레드크럼 */}
      <Breadcrumb />

      {/* 우측: 개인/유틸리티 메뉴 */}
      <div className="flex items-center gap-1">
        {/* 전사 공지 */}
        <Link
          href="/announcements"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <Megaphone className="h-4 w-4" />
          <span className="hidden sm:inline">공지</span>
        </Link>

        {/* 조직도 (전 직원 조회용) */}
        <Link
          href="/org-chart"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <Users className="h-4 w-4" />
          <span className="hidden sm:inline">조직도</span>
        </Link>

        {/* 알림 벨 */}
        <Link
          href="/notifications"
          className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <Bell className="h-4 w-4" />
          <span className="hidden sm:inline">알림</span>
          {/* 미읽음 뱃지 — TODO: 실제 카운트 연결 */}
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            3
          </span>
        </Link>

        {/* 구분선 */}
        <div className="h-5 w-px bg-border mx-1" />

        {/* 프로필 드롭다운 */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-muted/60 transition-colors"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium hidden sm:inline">{userName}</span>
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>

          {profileOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border bg-card shadow-lg z-50 py-1">
                <div className="px-3 py-2 border-b">
                  <p className="text-sm font-medium">{userName}</p>
                  <p className="text-xs text-muted-foreground">{userRole}</p>
                </div>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 transition-colors"
                  onClick={() => setProfileOpen(false)}
                >
                  <User className="h-3.5 w-3.5" />
                  내 프로필
                </Link>
                <Link
                  href="/profile/notifications"
                  className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 transition-colors"
                  onClick={() => setProfileOpen(false)}
                >
                  <Settings className="h-3.5 w-3.5" />
                  알림 설정
                </Link>
                <Link
                  href="/profile/language"
                  className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 transition-colors"
                  onClick={() => setProfileOpen(false)}
                >
                  <Globe className="h-3.5 w-3.5" />
                  언어 설정
                </Link>
                <div className="border-t my-1" />
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  로그아웃
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
