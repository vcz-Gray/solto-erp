import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils'

/**
 * 표준 ERP Button — 디자인 시스템 단일 진입점.
 *
 * 사용 원칙:
 *   - 모든 클릭 가능한 액션 = <Button>. raw <button>은 금지(예외: ErpDataTable 내부 등 필수적인 곳).
 *   - variant: 의미(primary/secondary/danger/...) — 색상은 globals.css 시맨틱 토큰에서.
 *   - size: 일관성 — 'sm'(h-7) | 'default'(h-8 ERP 표준) | 'md'(h-9) | 'lg'(h-10) | 'icon'.
 *
 * 마이그레이션:
 *   <button className="erp-btn-primary"> → <Button>
 *   <button className="erp-btn-secondary"> → <Button variant="secondary">
 *   <button className="erp-btn-ghost"> → <Button variant="ghost">
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 active:scale-[0.98]',
  {
    variants: {
      variant: {
        // 시맨틱 톤 — 본문(KpiCard/RowActionButton)과 일관
        default: 'bg-primary text-primary-foreground shadow-sm hover:opacity-90',
        secondary: 'border bg-card hover:bg-muted/60 active:bg-muted',
        outline: 'border border-input bg-transparent hover:bg-muted/60',
        ghost: 'hover:bg-muted/60',
        link: 'text-primary underline-offset-4 hover:underline px-0 active:scale-100',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:opacity-90',
        success: 'text-success border border-success bg-success-soft/30 hover:bg-success-soft',
        warning: 'text-warning border border-warning bg-warning-soft/30 hover:bg-warning-soft',
        danger: 'text-danger border border-danger bg-danger-soft/30 hover:bg-danger-soft',
        info: 'text-info border border-info bg-info-soft/30 hover:bg-info-soft',
      },
      size: {
        sm: 'h-7 px-2.5 [&_svg]:size-3',
        default: 'h-8 px-3.5 [&_svg]:size-3.5',
        md: 'h-9 px-4 text-sm [&_svg]:size-4',
        lg: 'h-10 px-5 text-sm [&_svg]:size-4',
        icon: 'h-8 w-8 [&_svg]:size-3.5',
        'icon-sm': 'h-7 w-7 [&_svg]:size-3',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
