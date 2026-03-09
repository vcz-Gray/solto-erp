'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface InlineEditCellProps {
    value: string | number | boolean | null;
    field: string;
    type?: 'text' | 'number' | 'select' | 'checkbox';
    options?: Array<{ label: string; value: string }>;
    /** 중요 필드 여부 — true이면 저장 전 확인 다이얼로그 표시 */
    requireConfirmation?: boolean;
    onSave: (field: string, value: unknown) => Promise<boolean>;
    disabled?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function InlineEditCell({
    value,
    field,
    type = 'text',
    options,
    requireConfirmation = false,
    onSave,
    disabled = false,
}: InlineEditCellProps) {
    const [editing, setEditing] = useState(false);
    const [editValue, setEditValue] = useState<string>(String(value ?? ''));
    const [saving, setSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

    useEffect(() => {
        if (editing && inputRef.current) {
            inputRef.current.focus();
            if (inputRef.current instanceof HTMLInputElement) {
                inputRef.current.select();
            }
        }
    }, [editing]);

    const displayValue = value === null || value === undefined ? '-' : String(value);

    const save = useCallback(async () => {
        if (saving) return;

        let finalValue: unknown = editValue;
        if (type === 'number') {
            finalValue = editValue === '' ? null : Number(editValue);
        }

        // 값이 변경되지 않았으면 편집 취소
        if (String(finalValue) === String(value)) {
            setEditing(false);
            return;
        }

        if (requireConfirmation) {
            const confirmed = window.confirm(`"${field}" 필드를 수정하시겠습니까?`);
            if (!confirmed) {
                setEditing(false);
                setEditValue(String(value ?? ''));
                return;
            }
        }

        setSaving(true);
        const ok = await onSave(field, finalValue);
        setSaving(false);

        if (ok) {
            setEditing(false);
        }
    }, [editValue, field, onSave, requireConfirmation, saving, type, value]);

    const cancel = useCallback(() => {
        setEditing(false);
        setEditValue(String(value ?? ''));
    }, [value]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || (e.ctrlKey && e.key === 's')) {
                e.preventDefault();
                save();
            } else if (e.key === 'Escape') {
                cancel();
            } else if (e.key === 'Tab') {
                // Tab은 기본 동작 유지 (다음 셀로 이동)
                save();
            }
        },
        [save, cancel],
    );

    // Checkbox 타입
    if (type === 'checkbox') {
        return (
            <input
                type="checkbox"
                checked={Boolean(value)}
                disabled={disabled || saving}
                onChange={async (e) => {
                    setSaving(true);
                    await onSave(field, e.target.checked);
                    setSaving(false);
                }}
                className="cursor-pointer"
            />
        );
    }

    // 읽기 모드
    if (!editing) {
        return (
            <span
                className={`block w-full truncate ${disabled ? 'text-gray-400' : 'cursor-pointer hover:bg-blue-50 rounded px-1'}`}
                onClick={() => !disabled && setEditing(true)}
                title={displayValue}
            >
                {saving ? '...' : displayValue}
            </span>
        );
    }

    // 편집 모드 — Select
    if (type === 'select' && options) {
        return (
            <select
                ref={inputRef as React.RefObject<HTMLSelectElement>}
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={save}
                onKeyDown={handleKeyDown}
                className="w-full rounded border px-1 py-0.5 text-xs"
            >
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
        );
    }

    // 편집 모드 — Text/Number
    return (
        <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type={type}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={save}
            onKeyDown={handleKeyDown}
            className="w-full rounded border px-1 py-0.5 text-xs"
            step={type === 'number' ? 'any' : undefined}
        />
    );
}
