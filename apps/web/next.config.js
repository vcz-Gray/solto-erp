/** @type {import('next').NextConfig} */
const nextConfig = {
    transpilePackages: ['@solto/ui', '@solto/shared', '@solto/supabase'],
};

module.exports = nextConfig;
