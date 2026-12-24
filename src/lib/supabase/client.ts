import { createBrowserClient } from '@supabase/ssr';
import { createClient as criarCliente, type SupabaseClient } from '@supabase/supabase-js';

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

let clientePublico: SupabaseClient | undefined;

/**
 * Cliente que ignora o login do navegador, para links públicos. O banco só aceita fotos da equipe
 * de quem não tem login: com a sessão do gestor aberta no mesmo aparelho, o envio seria recusado.
 */
export function createClientPublico() {
  clientePublico ??= criarCliente(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'public-anon-key',
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'precifica-link-publico' } },
  );
  return clientePublico;
}
