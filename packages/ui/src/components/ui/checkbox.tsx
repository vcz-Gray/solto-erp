'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

interface CheckboxProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
}

const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(
    ({ className, checked = false, onCheckedChange, ...props }, ref) => (
        <button
            ref={ref}
            type="button"
            role="checkbox"
            aria-checked={checked}
            className={cn(
                'peer h-4 w-4 shrink-0 rounded-sm border border-primary shadow focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
                checked && 'bg-primary text-primary-foreground',
                className,
            )}
            onClick={() => onCheckedChange?.(!checked)}
            {...props}
        >
            {checked && <Check className="h-3.5 w-3.5" />}
        </button>
    ),
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
