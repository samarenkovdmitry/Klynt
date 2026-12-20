import { type NextRequest, NextResponse } from 'next/server'
import { updateSession, sanitizeInternalHeaders } from '@/lib/supabase/middleware'

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/register',
  '/auth/confirm',
  '/terms',
  '/privacy',
  '/security',
  '/v2',
  '/brand-study',
  '/story-study',
  '/cta-study',
  '/palette-study',
  '/font-study',
  '/asset-study',
  '/email-study',
  '/design-system',
  '/cover-study',
  '/crystal-study',
  '/clear-study',
  '/error-study',
  '/x-study',
  '/lab',
  '/audit-preview',
  '/landing-v3',
  '/robots.txt',
  '/favicon.ico',
  '/klynt-logo-dark.svg',
  '/manifest.webmanifest',
  '/fonts',
])

// Dev/design exploration pages — public in development, hidden in production
// unless STUDY_PAGES=1 is set on the deployment env.
const STUDY_PATHS = new Set([
  '/brand-study',
  '/story-study',
  '/cta-study',
  '/palette-study',
  '/font-study',
  '/asset-study',
  '/email-study',
  '/design-system',
  '/cover-study',
  '/crystal-study',
  '/clear-study',
  '/error-study',
  '/x-study',
  '/lab',
  '/audit-preview',
  '/landing-v3',
  '/fonts',
])

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true
  if (pathname.startsWith('/_next/')) return true
  // Static assets served from /public
  if (/\.(png|jpe?g|svg|gif|webp|avif|ico|webmanifest|txt|xml|woff2?|mp4|webm)$/i.test(pathname)) return true
  if (pathname.startsWith('/invite/')) return true
  if (pathname.startsWith('/api/waitlist/')) return true
  // Auth API does its own session work (register/confirm must not 401)
  if (pathname.startsWith('/api/auth/')) return true
  // Invite info lookup is public; accept does its own session check
  if (pathname.startsWith('/api/invites/')) return true
  if (pathname.startsWith('/api/webhooks/')) return true
  if (pathname.startsWith('/api/integrations/')) return true
  // Job endpoints do their own auth (CRON_SECRET bearer or session)
  if (pathname.startsWith('/api/jobs/')) return true
  // Agent API does its own auth (project API key)
  if (pathname.startsWith('/api/v1/')) return true
  // MCP endpoint authenticates with the same project API key
  if (pathname === '/api/mcp') return true
  return false
}

export async function middleware(request: NextRequest) {
  // Internal session headers are only ever set by updateSession —
  // always strip client-supplied values first, even on public routes.
  const requestHeaders = sanitizeInternalHeaders(request)

  // Isolated UX prototype: never expose it on a production deployment.
  if (request.nextUrl.pathname === '/focus-study' || request.nextUrl.pathname.startsWith('/focus-study/')) {
    return process.env.NODE_ENV === 'development'
      ? NextResponse.next({ request: { headers: requestHeaders } })
      : new NextResponse('Not found', { status: 404 })
  }

  if (
    STUDY_PATHS.has(request.nextUrl.pathname) &&
    process.env.NODE_ENV === 'production' &&
    !process.env.STUDY_PAGES
  ) {
    return new NextResponse('Not found', { status: 404 })
  }

  if (isPublicRoute(request.nextUrl.pathname)) {
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  const { user, response } = await updateSession(request, requestHeaders)

  if (!user) {
    // API callers need a status code they can branch on, not a redirect
    // to an HTML login page that res.json() then chokes on.
    if (request.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

// Skip middleware entirely for build output and static files — isPublicRoute
// would pass them anyway, this just avoids an edge invocation per asset.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:png|jpe?g|svg|gif|webp|avif|ico|webmanifest|txt|xml|woff2?|mp4|webm)$).*)',
  ],
}
