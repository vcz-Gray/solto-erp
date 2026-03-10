'use client';

import React from 'react';
import { Button, type ButtonProps } from '@solto/ui';
import { Loader2 } from 'lucide-react';

export interface LoadingButtonProps extends ButtonProps {
    loading?: boolean;
}

export const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>(
    ({ loading = false, disabled, children, ...props }, ref) => {
        return (
            <Button ref={ref} disabled={loading || disabled} {...props}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {children}
            </Button>
        );
    },
);
LoadingButton.displayName = 'LoadingButton';
