import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://fdehub.example').replace(/\/$/, '')
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/api',
        '/dashboard',
        '/login',
        '/register',
        '/subscription',
        '/prototype',
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  }
}
