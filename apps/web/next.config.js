const createNextIntlPlugin = require('next-intl/plugin')

// next-intl 4.x — i18n/request.ts 경로 지정
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
    transpilePackages: ['@solto/ui', '@solto/shared', '@solto/supabase'],
    experimental: {
        serverActions: {
            bodySizeLimit: '50mb',
        },
    },
}

module.exports = withNextIntl(nextConfig)
