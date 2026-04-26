'use client'

/**
 * 언어 전환 — 국기 4개 버튼
 * - 인증 페이지 (미로그인): 쿠키 + 페이지 새로고침
 * - 로그인 후: user_profiles.locale 업데이트 + 쿠키 동기화 + 새로고침
 */

import { useTransition } from 'react'
import { useLocale } from 'next-intl'
import { useRouter } from 'next/navigation'
import { setLocale } from '@/actions/locale'

const LANGUAGES = [
  { code: 'en', flag: '🇺🇸', label: 'English' },
  { code: 'ko', flag: '🇰🇷', label: '한국어' },
  { code: 'vi', flag: '🇻🇳', label: 'Tiếng Việt' },
  { code: 'zh_cn', flag: '🇨🇳', label: '中文 (简体)' },
] as const

interface LanguageSwitcherProps {
  variant?: 'dark' | 'light'
}

export function LanguageSwitcher({ variant = 'dark' }: LanguageSwitcherProps) {
  const current = useLocale()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const handleChange = (code: string) => {
    if (code === current || pending) return
    startTransition(async () => {
      await setLocale(code)
      router.refresh()
    })
  }

  const isDark = variant === 'dark'

  return (
    <div className="inline-flex items-center gap-1">
      {LANGUAGES.map((lang) => {
        const active = current === lang.code
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => handleChange(lang.code)}
            disabled={pending}
            title={lang.label}
            aria-label={lang.label}
            aria-pressed={active}
            className={`flex h-8 w-8 items-center justify-center rounded-md text-lg leading-none transition disabled:opacity-50 ${
              active
                ? isDark
                  ? 'bg-white/15 ring-1 ring-white/40'
                  : 'bg-muted ring-1 ring-primary/40'
                : isDark
                  ? 'opacity-60 hover:opacity-100 hover:bg-white/10'
                  : 'opacity-60 hover:opacity-100 hover:bg-muted/60'
            }`}
          >
            <span aria-hidden>{lang.flag}</span>
          </button>
        )
      })}
    </div>
  )
}
