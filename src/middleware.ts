import { auth } from '@/lib/auth';

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isOnLogin = req.nextUrl.pathname.startsWith('/login');
  const isOnApiAuth = req.nextUrl.pathname.startsWith('/api/auth');
  const isOnRegister = req.nextUrl.pathname.startsWith('/register');
  const isOnOperacionalPublico = req.nextUrl.pathname.startsWith('/op/');

  // Permitir rotas públicas
  if (isOnLogin || isOnApiAuth || isOnRegister || isOnOperacionalPublico) {
    return;
  }

  // Redirecionar para login se não autenticado
  if (!isLoggedIn) {
    const callbackUrl = req.nextUrl.pathname + req.nextUrl.search;
    return Response.redirect(new URL(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.nextUrl));
  }
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - login page
     * - api/auth
     * - register
     * - operacional público (/op/)
     */
    '/((?!_next/static|_next/image|favicon.ico|public|login|api/auth|register|op).*)',
  ],
};