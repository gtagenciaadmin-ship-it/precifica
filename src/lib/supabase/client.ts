import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

export function createClient() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // O build local pode ocorrer sem .env.local; a Vercel fornece os valores em runtime.
  // As telas de autenticação exibem um erro orientativo caso a configuração esteja ausente.
  client = createBrowserClient(url || 'http://localhost:54321', key || 'public-anon-key');
  return client;
}
