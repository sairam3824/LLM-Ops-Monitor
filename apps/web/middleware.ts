export { auth as middleware } from '@/auth';

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/traces/:path*',
    '/alerts/:path*',
    '/prompts/:path*',
    '/deployments/:path*',
    '/settings/:path*',
    '/api/metrics/:path*',
    '/api/traces/:path*',
    '/api/alerts/:path*',
    '/api/live',
  ],
};
