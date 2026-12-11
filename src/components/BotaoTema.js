'use client';

import { useEffect, useState } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';

const STORAGE_KEY = 'freelancer-tema';

function lerTemaAtual() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function atualizarMetaThemeColor(tema) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', tema === 'light' ? '#8b1e1e' : '#09090b');
  }
}

export function aplicarTema(tema, persistir = false) {
  document.documentElement.dataset.theme = tema;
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
    setTema(lerTemaAtual());
    setMontado(true);

    const aoMudar = (e) => {
      if (e?.detail === 'light' || e?.detail === 'dark') {
        setTema(e.detail);
      } else {
        setTema(lerTemaAtual());
      }
    };

    const media = window.matchMedia('(prefers-color-scheme: light)');
    const aoMudarSistema = (e) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // Segue a preferência do sistema.
      }
      aplicarTema(e.matches ? 'light' : 'dark', false);
    };

    window.addEventListener('freelancer-tema-mudou', aoMudar);
    media.addEventListener('change', aoMudarSistema);
    return () => {
      window.removeEventListener('freelancer-tema-mudou', aoMudar);
      media.removeEventListener('change', aoMudarSistema);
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
