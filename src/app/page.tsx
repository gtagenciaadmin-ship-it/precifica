'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function Home() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      router.replace(data.user ? '/dashboard' : '/login');
    }).finally(() => setChecking(false));
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900">
      <div className="animate-pulse flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-teal-600" />
        <div className="w-32 h-8 rounded-lg bg-stone-200 dark:bg-stone-700" aria-label={checking ? 'Carregando' : 'Redirecionando'} />
      </div>
    </div>
  );
}
