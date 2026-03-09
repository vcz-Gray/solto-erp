'use client';

export interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function SearchInput({
    value,
    onChange,
    placeholder = '검색...',
    className = '',
}: SearchInputProps) {
    return (
        <input
            type="search"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`rounded border px-2 py-1 text-xs ${className}`}
            aria-label={placeholder}
        />
    );
}
