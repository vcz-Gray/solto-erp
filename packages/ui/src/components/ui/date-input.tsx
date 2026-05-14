'use client'

/**
 * DateInput — 영어 강제 date picker (react-day-picker 9 + Popover).
 *
 * 네이티브 <input type="date">의 locale을 강제할 방법이 없어 (Chrome은 OS 언어 사용)
 * 커스텀 picker로 교체. 입력값은 ISO yyyy-MM-dd 문자열.
 *
 * 사용:
 *   <DateInput value={iso} onChange={setIso} placeholder="YYYY-MM-DD" />
 */

import * as React from 'react'
import { DayPicker } from 'react-day-picker'
import { enUS } from 'date-fns/locale'
import { Calendar as CalendarIcon } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { cn } from '../../lib/utils'
import 'react-day-picker/dist/style.css'

export interface DateInputProps {
  value?: string | null
  /** ISO 'yyyy-MM-dd' (빈 문자열 = 미선택) */
  onChange?: (next: string) => unknown
  placeholder?: string
  className?: string
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
  title?: string
  /** rhf 호환 — defaultValue/onBlur 받지만 무시 (점진 마이그용) */
  defaultValue?: string | null
  onBlur?: (v: string) => unknown
}

function parseDate(s?: string | null): Date | undefined {
  if (!s) return undefined
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (!m) return undefined
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isFinite(d.valueOf()) ? d : undefined
}
function toIso(d?: Date): string {
  if (!d) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const DateInput = React.forwardRef<HTMLButtonElement, DateInputProps>(
  ({ value, defaultValue, onChange, onBlur, placeholder = 'YYYY-MM-DD', className, disabled, id, name, title }, ref) => {
    const [open, setOpen] = React.useState(false)
    const selected = parseDate(value ?? defaultValue)
    return (
      <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            name={name}
            type="button"
            disabled={disabled}
            title={title}
            onBlur={onBlur ? () => onBlur(value ?? '') : undefined}
            className={cn(
              'inline-flex h-9 items-center justify-between gap-2 rounded-md border bg-background px-3 py-1 text-sm shadow-sm transition-colors hover:bg-accent disabled:opacity-50',
              !selected && 'text-muted-foreground',
              className,
            )}
          >
            <span className="font-mono">{selected ? toIso(selected) : placeholder}</span>
            <CalendarIcon className="h-3.5 w-3.5 opacity-60" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <DayPicker
            mode="single"
            locale={enUS}
            selected={selected}
            onSelect={(d) => {
              onChange?.(d ? toIso(d) : '')
              setOpen(false)
            }}
            weekStartsOn={0}
            showOutsideDays
            captionLayout="dropdown"
            fromYear={2020}
            toYear={2030}
            footer={
              <div className="mt-2 flex justify-between border-t pt-2 text-xs">
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    onChange?.('')
                    setOpen(false)
                  }}
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => {
                    onChange?.(toIso(new Date()))
                    setOpen(false)
                  }}
                >
                  Today
                </button>
              </div>
            }
          />
        </PopoverContent>
      </Popover>
    )
  },
)
DateInput.displayName = 'DateInput'
