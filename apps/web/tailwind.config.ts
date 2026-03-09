import type { Config } from 'tailwindcss';

const config: Config = {
    content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
    theme: {
        extend: {
            spacing: {
                'erp-xs': '2px',
                'erp-sm': '4px',
                'erp-md': '8px',
                'erp-lg': '12px',
            },
            fontSize: {
                'erp-xs': ['11px', { lineHeight: '14px' }],
                'erp-sm': ['12px', { lineHeight: '16px' }],
                'erp-base': ['13px', { lineHeight: '18px' }],
                'erp-lg': ['14px', { lineHeight: '20px' }],
            },
            colors: {
                'row-default': '#FFFFFF',
                'row-shipped': '#FFA500',
                'row-cancelled': '#D3D3D3',
                'erp-primary': '#1a56db',
                'erp-danger': '#dc2626',
            },
        },
    },
    plugins: [],
};

export default config;
