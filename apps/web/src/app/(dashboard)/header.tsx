'use client';

/**
 * 대시보드 헤더 — 개인/유틸리티 메뉴
 * 사이드바 = 업무 프로세스 메뉴
 * 헤더 = 개인 메뉴 (알림, 조직도, 공지, 프로필)
 */

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@solto/supabase/client';
import { Bell, Users, Megaphone, User, LogOut, Settings, ChevronDown } from 'lucide-react';
import { Breadcrumb } from '@/components/breadcrumb';
import { useT } from '@/i18n/use-t';
import { LanguageSwitcher } from '@/components/language-switcher';

interface HeaderProps {
    userName: string;
    userRole: string;
}

export function Header({ userName, userRole }: HeaderProps) {
    const router = useRouter();
    const t = useT('header');
    const [profileOpen, setProfileOpen] = useState(false);

    const handleLogout = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push('/login');
        router.refresh();
    };

    return (
        <header className=" h-12 border-b bg-card flex items-center justify-between px-5 shrink-0">
            <Breadcrumb />

            <div className="flex items-center gap-1">
                <Link
                    href="/announcements"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                >
                    <Megaphone className="h-4 w-4" />
                    <span className="hidden sm:inline whitespace-nowrap">
                        {t('announcements', 'Announcements')}
                    </span>
                </Link>

                <Link
                    href="/org-chart"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                >
                    <Users className="h-4 w-4" />
                    <span className="hidden sm:inline whitespace-nowrap">
                        {t('org_chart', 'Org Chart')}
                    </span>
                </Link>

                <Link
                    href="/notifications"
                    className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                >
                    <Bell className="h-4 w-4" />
                    <span className="hidden sm:inline whitespace-nowrap">
                        {t('notifications', 'Notifications')}
                    </span>
                    {/* TODO: 실제 미읽음 카운트 연결 */}
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                        3
                    </span>
                </Link>

                <div className="h-5 w-px bg-border mx-1" />

                <div className="relative">
                    <button
                        onClick={() => setProfileOpen(!profileOpen)}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs hover:bg-muted/60 transition-colors"
                    >
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                            {userName.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium hidden sm:inline whitespace-nowrap">
                            {userName}
                        </span>
                        <ChevronDown className="h-3 w-3 text-muted-foreground" />
                    </button>

                    {profileOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-40"
                                onClick={() => setProfileOpen(false)}
                            />
                            <div className="absolute right-0 top-full mt-1 w-52 rounded-xl border bg-card shadow-lg z-50 py-1">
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
                                    {t('my_profile', 'My Profile')}
                                </Link>
                                <Link
                                    href="/profile/notifications"
                                    className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-muted/60 transition-colors"
                                    onClick={() => setProfileOpen(false)}
                                >
                                    <Settings className="h-3.5 w-3.5" />
                                    {t('notification_settings', 'Notification Settings')}
                                </Link>
                                <div className="border-t my-1" />
                                <div className="px-3 py-2">
                                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground mb-1.5">
                                        {t('language_settings', 'Language Settings')}
                                    </p>
                                    <LanguageSwitcher variant="light" />
                                </div>
                                <div className="border-t my-1" />
                                <button
                                    onClick={handleLogout}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-danger hover:bg-red-50 transition-colors"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    {t('logout', 'Sign out')}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
