import { unstable_cache } from 'next/cache';

export const TAG_ESTOQUE = 'estoque';

// Usa o Data Cache compartilhado do Next.js (entre instâncias da Vercel) quando disponível;
// em testes unitários ou scripts fora do servidor Next, executa direto sem falhar.
export function comCacheServidor(fn, chaves, opcoes = {}) {
  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return fn;
  }

  const cached = unstable_cache(fn, chaves, {
    tags: [TAG_ESTOQUE],
    revalidate: 3600,
    ...opcoes,
  });

  return async (...args) => {
    try {
      return await cached(...args);
    } catch (err) {
      if (String(err?.message || '').includes('incrementalCache')) {
        return fn(...args);
      }
      throw err;
    }
  };
}
