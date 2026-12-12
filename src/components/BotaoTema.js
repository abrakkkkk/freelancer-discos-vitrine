'use client';

import { useEffect, useState } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';

const STORAGE_KEY = 'freelancer-tema';

function lerTemaPreferido() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo === 'light' || salvo === 'dark') return salvo;
  } catch {
    // Ignora erro de armazenamento em modo privado restrito.
  }
  if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function atualizarMetaThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    // Mantém a barra de status alinhada à faixa superior vermelha (.vlFaixa) nos dois temas.
    meta.setAttribute('content', '#8b1e1e');
  }
}

export function aplicarTema(tema, persistir = false) {
  document.documentElement.setAttribute('data-theme', tema);
  if (persistir) {
    try {
      localStorage.setItem(STORAGE_KEY, tema);
    } catch {
      // Ignora erro de armazenamento em modo privado restrito.
    }
  }
  atualizarMetaThemeColor(tema);
  window.dispatchEvent(new CustomEvent('freelancer-tema-mudou', { detail: tema }));
}

export default function BotaoTema({ className = '' }) {
  const [tema, setTema] = useState('dark');
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    // Reaplica a preferência salva após a hidratação do React para impedir que data-theme se perca no reload.
    const inicial = lerTemaPreferido();
    if (document.documentElement.getAttribute('data-theme') !== inicial) {
      document.documentElement.setAttribute('data-theme', inicial);
    }
    atualizarMetaThemeColor(inicial);
    setTema(inicial);
    setMontado(true);

    const aoMudar = (e) => {
      if (e?.detail === 'light' || e?.detail === 'dark') {
        setTema(e.detail);
      } else {
        setTema(lerTemaPreferido());
      }
    };

    const aoMudarStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      const proximo = lerTemaPreferido();
      document.documentElement.setAttribute('data-theme', proximo);
      atualizarMetaThemeColor(proximo);
      setTema(proximo);
    };

    const media = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: light)')
      : null;
    const aoMudarSistema = (e) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // Segue a preferência do sistema.
      }
      aplicarTema(e.matches ? 'light' : 'dark', false);
    };

    window.addEventListener('freelancer-tema-mudou', aoMudar);
    window.addEventListener('storage', aoMudarStorage);
    media?.addEventListener?.('change', aoMudarSistema);
    return () => {
      window.removeEventListener('freelancer-tema-mudou', aoMudar);
      window.removeEventListener('storage', aoMudarStorage);
      media?.removeEventListener?.('change', aoMudarSistema);
    };
  }, []);

  const alternar = () => {
    const proximo = tema === 'light' ? 'dark' : 'light';
    aplicarTema(proximo, true);
  };

  const ehClaro = montado && tema === 'light';
  const rotulo = ehClaro ? 'Mudar para tema escuro' : 'Mudar para tema claro';

  return (
    <button
      type="button"
      onClick={alternar}
      className={`temaToggleBtn ${className}`.trim()}
      aria-label={rotulo}
      title={rotulo}
    >
      {ehClaro ? <FiMoon size={18} aria-hidden="true" /> : <FiSun size={18} aria-hidden="true" />}
    </button>
  );
}
