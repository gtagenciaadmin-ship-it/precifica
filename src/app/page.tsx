'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'loading') return;

    if (session) {
      router.push('/dashboard');
    } else {
      router.push('/login');
    }
  }, [router, session, status]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="animate-pulse flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600" />
        <div className="w-32 h-8 rounded-lg bg-gray-200 dark:bg-gray-700" />
      </div>
    </div>
  );
}