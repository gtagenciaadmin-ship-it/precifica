import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

// Defesa em profundidade: além do middleware, cada área protegida verifica
// a sessão no servidor e redireciona para /login sem sessão.
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) {
    redirect('/login');
  }
  return <>{children}</>;
}
