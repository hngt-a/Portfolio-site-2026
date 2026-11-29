import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const locales = ['en', 'ja']
// Show Japanese only to visitors whose browser language is Japanese.
// Everyone else (other languages, or no Accept-Language header) gets English.
const defaultLocale = 'en'

function getLocale(request: NextRequest) {
  const acceptLanguage = request.headers.get('accept-language')
  if (!acceptLanguage) return defaultLocale
  
  // Basic parsing of Accept-Language header
  const preferredLocale = acceptLanguage.split(',')[0].split('-')[0]
  if (locales.includes(preferredLocale)) {
    return preferredLocale
  }
  return defaultLocale
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Top page goes to the works listing in the browser's locale.
  // The works listing lives at /[lang] (not /[lang]/works), matching the nav.
  if (pathname === '/') {
    const locale = getLocale(request)
    request.nextUrl.pathname = `/${locale}`
    return NextResponse.redirect(request.nextUrl)
  }

  // Check if there is any supported locale in the pathname
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  )

  if (pathnameHasLocale) {
    // ルートレイアウトが <html lang> を決めるために、URL の言語をヘッダーで渡す
    const lang = pathname.startsWith('/ja') ? 'ja' : 'en'
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-lang', lang)
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  // Redirect if there is no locale
  const locale = getLocale(request)
  request.nextUrl.pathname = `/${locale}${pathname}`
  // e.g. incoming request is /products
  // The new URL is now /en/products
  return NextResponse.redirect(request.nextUrl)
}

export const config = {
  matcher: [
    // Skip all internal paths (_next)
    '/((?!_next|favicon.ico|api|.*\\..*).*)',
  ],
}
