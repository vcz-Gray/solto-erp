import { Button } from '@solto/ui';
import { AlertCircle } from 'lucide-react';

export interface ErrorStateProps {
    message: string;
    onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-12 w-12 text-destructive/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground">오류가 발생했습니다</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">{message}</p>
            {onRetry && (
                <Button onClick={onRetry} variant="outline" className="mt-4" size="sm">
                    다시 시도
                </Button>
            )}
        </div>
    );
}
