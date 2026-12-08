// Limitação de tentativas em memória (por processo do servidor).
//
// ATENÇÃO — limitação conhecida: na Vercel (serverless) cada instância do
// servidor tem sua própria memória, então este limite não é global nem
// garantido entre instâncias ou após um cold start. Ele reduz tentativas
// em rajada contra uma mesma instância, mas não substitui um store
// externo (ex.: Upstash Redis) para um bloqueio rigoroso. Mesmo assim,
// é uma camada a mais sobre o custo do bcrypt em cada tentativa.

const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const LOGIN_BLOCK_MS = 15 * 60 * 1000; // bloqueio de 15 minutos

const IA_MAX_CALLS = 10;
const IA_WINDOW_MS = 10 * 60 * 1000; // 10 chamadas a cada 10 minutos

type LoginRecord = {
  failures: number;
  firstFailureAt: number;
  blockedUntil: number;
};

const loginAttempts = new Map<string, LoginRecord>();

type ApiRecord = {
  count: number;
  windowStart: number;
};

const apiCalls = new Map<string, ApiRecord>();

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function prune(store: Map<string, unknown>, limit: number): void {
  if (store.size > limit) {
    store.clear();
  }
}

/** Retorna false quando a conta está em bloqueio temporário por falhas. */
export function checkLoginAllowed(email: string): boolean {
  const key = normalizeKey(email);
  const record = loginAttempts.get(key);
  if (!record) {
    return true;
  }
  const now = Date.now();
  if (record.blockedUntil > now) {
    return false;
  }
  if (now - record.firstFailureAt > LOGIN_WINDOW_MS) {
    loginAttempts.delete(key);
    return true;
  }
  return true;
}

/** Registra uma tentativa de login falha; bloqueia após o limite. */
export function recordFailedLogin(email: string): void {
  const key = normalizeKey(email);
  const now = Date.now();
  prune(loginAttempts, 5000);
  const record = loginAttempts.get(key);
  if (!record || now - record.firstFailureAt > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, {
      failures: 1,
      firstFailureAt: now,
      blockedUntil: 0,
    });
    return;
  }
  record.failures += 1;
  if (record.failures >= LOGIN_MAX_FAILURES) {
    record.blockedUntil = now + LOGIN_BLOCK_MS;
  }
}

/** Limpa as falhas registradas após um login bem-sucedido. */
export function clearLoginAttempts(email: string): void {
  loginAttempts.delete(normalizeKey(email));
}

/**
 * Limite de chamadas da rota de IA por usuário logado.
 * Retorna se a chamada é permitida e, se não for, em quantos segundos
 * o usuário pode tentar novamente.
 */
export function checkIaAllowed(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const normalized = normalizeKey(key);
  const now = Date.now();
  prune(apiCalls, 5000);
  const record = apiCalls.get(normalized);
  if (!record || now - record.windowStart >= IA_WINDOW_MS) {
    apiCalls.set(normalized, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (record.count >= IA_MAX_CALLS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(
        (record.windowStart + IA_WINDOW_MS - now) / 1000
      ),
    };
  }
  record.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
