import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import {
  checkLoginAllowed,
  recordFailedLogin,
  clearLoginAttempts,
} from './rateLimit';

// O segredo de assinatura da sessão é obrigatório e não tem valor padrão:
// um segredo conhecido por quem lê o repositório permitiria forjar sessões.
// Se a variável não estiver definida, a aplicação falha ao iniciar.
const AUTH_SECRET = process.env.AUTH_SECRET;
if (!AUTH_SECRET) {
  throw new Error(
    'AUTH_SECRET não configurada. Defina um valor longo e aleatório nas variáveis de ambiente (ex.: openssl rand -base64 32).'
  );
}

// Credenciais do administrador — somente por variáveis de ambiente, sem
// nenhum valor padrão. Sem elas, nenhum login é aceito.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
const ADMIN_NAME = process.env.ADMIN_NAME;

export const { handlers, signIn, signOut, auth } = NextAuth({
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'E-mail', type: 'text' },
        password: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === 'string'
            ? credentials.email.trim().toLowerCase()
            : '';
        const password =
          typeof credentials?.password === 'string' ? credentials.password : '';

        if (!email || !password) {
          return null;
        }

        // Limite de tentativas por conta: bloqueia temporariamente após
        // falhas repetidas. A mensagem de erro continua genérica.
        if (!checkLoginAllowed(email)) {
          return null;
        }

        if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH) {
          recordFailedLogin(email);
          return null;
        }

        if (email === ADMIN_EMAIL.toLowerCase()) {
          const isValid = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

          if (isValid) {
            clearLoginAttempts(email);
            return {
              id: '1',
              name: ADMIN_NAME || 'Administrador',
              email: ADMIN_EMAIL,
              role: 'admin',
            };
          }
        }

        recordFailedLogin(email);
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  secret: AUTH_SECRET,
});
