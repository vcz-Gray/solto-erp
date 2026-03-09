'use client';

import { type ReactNode } from 'react';

export interface ConfirmationDialogProps {
    open: boolean;
    title: string;
    message: string | ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
    onCancel: () => void;
}

const variantStyles = {
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-yellow-600 hover:bg-yellow-700',
    info: 'bg-blue-600 hover:bg-blue-700',
};

export function ConfirmationDialog({
    open,
    title,
    message,
    confirmLabel = '확인',
    cancelLabel = '취소',
    variant = 'danger',
    onConfirm,
    onCancel,
}: ConfirmationDialogProps) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
        >
            <div className="w-full max-w-sm rounded bg-white p-5 shadow-lg">
                <h3 id="confirm-title" className="mb-2 text-sm font-semibold text-gray-900">
                    {title}
                </h3>
                <div className="mb-4 text-xs text-gray-600 whitespace-pre-line">{message}</div>
                <div className="flex justify-end gap-2">
                    <button
                        onClick={onCancel}
                        className="rounded border px-3 py-1 text-xs text-gray-600 hover:bg-gray-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`rounded px-3 py-1 text-xs text-white ${variantStyles[variant]}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
