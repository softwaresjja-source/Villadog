import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const isAdminRoute = request.nextUrl.pathname.startsWith('/Villadog-1234');
  const isLoginRoute = request.nextUrl.pathname === '/Villadog-1234/login';
  
  if (isAdminRoute && !isLoginRoute) {
    const adminToken = request.cookies.get('admin_token')?.value;
    
    if (adminToken !== 'auth_valid') {
      return NextResponse.redirect(new URL('/Villadog-1234/login', request.url));
    }
  }

  // Si ya tiene login y va al login, redirigir al dashboard principal
  if (isLoginRoute) {
    const adminToken = request.cookies.get('admin_token')?.value;
    if (adminToken === 'auth_valid') {
      return NextResponse.redirect(new URL('/Villadog-1234', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/Villadog-1234', '/Villadog-1234/:path*'],
};
