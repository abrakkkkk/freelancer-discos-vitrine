'use client';

import { useState, useEffect, useRef } from 'react';
import { PiVinylRecord, PiDisc, PiFilmStrip, PiCassetteTape } from 'react-icons/pi';

const memoryCoverCache = new Map();

const FORMAT_TAG = {
  discos: 'LP',
  cds: 'CD',
  dvds: 'DVD',
  vhs: 'VHS',
};

export default function AlbumCover({
  id = null,
  artista = '',
  titulo = '',
  ano = '',
  capaUrl = null,
  size = 80,
  fluid = false,
  tipo = 'discos',
  priority = false,
}) {
  const disableCovers = tipo === 'dvds' || tipo === 'vhs';
  const [resolvedUrl, setResolvedUrl] = useState(disableCovers ? null : capaUrl || null);
  const [error, setError] = useState(false);
  const [visivel, setVisivel] = useState(priority);
  const containerRef = useRef(null);

  useEffect(() => {
    if (visivel || disableCovers || capaUrl || priority) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisivel(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisivel(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visivel, disableCovers, capaUrl, priority]);

  useEffect(() => {
    setError(false);
    if (disableCovers) {
      setResolvedUrl(null);
      return;
    }
    if (capaUrl) {
      setResolvedUrl(capaUrl);
      return;
    }
    if (!visivel) {
      setResolvedUrl(null);
      return;
    }

    let isMounted = true;
    const cleanAno = ano && String(ano) !== 'null' ? String(ano).trim() : '';
    const q = `${artista || ''} ${titulo || ''}`.trim();
    const qWithAno = `${q} ${cleanAno}`.trim();
    const qKey = qWithAno.toLowerCase();
    // O prefixo v2 descarta capas em cache que não conferiam o disco.
    const cacheKey = `v2_${tipo}_${qKey}`;

    if (!q) {
      setResolvedUrl(null);
      return;
    }

    if (memoryCoverCache.has(cacheKey)) {
      setResolvedUrl(memoryCoverCache.get(cacheKey));
      return;
    }

    try {
      const stored = sessionStorage.getItem(`cover_${cacheKey}`);
      if (stored) {
        memoryCoverCache.set(cacheKey, stored);
        setResolvedUrl(stored);
        return;
      }
    } catch (_) {}

    setResolvedUrl(null);
    const controller = new AbortController();

    async function fetchCover() {
      try {
        const params = new URLSearchParams({
          id: String(id || ''),
          categoria: tipo,
          artista: artista || '',
          titulo: titulo || '',
        });
        if (cleanAno) params.set('ano', cleanAno);

        const res = await fetch(`/api/cover?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        const img = data.cover || data.thumb || null;

        if (isMounted && img) {
          setResolvedUrl(img);
        }

        if (img) {
          memoryCoverCache.set(cacheKey, img);
          try {
            sessionStorage.setItem(`cover_${cacheKey}`, img);
          } catch (_) {}
        }
      } catch (_) {}
    }

    fetchCover();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [id, artista, titulo, ano, capaUrl, tipo, visivel]);

  const containerStyle = fluid
    ? {
        width: '100%',
        aspectRatio: '1 / 1',
        borderRadius: 'var(--radius-capa)',
        overflow: 'hidden',
        backgroundColor: 'var(--capa-vazia-bg)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        flexShrink: 0,
      }
    : {
        width: `${size}px`,
        height: `${size}px`,
        minWidth: `${size}px`,
        minHeight: `${size}px`,
        aspectRatio: '1 / 1',
        borderRadius: 'var(--radius-capa)',
        overflow: 'hidden',
        backgroundColor: 'var(--capa-vazia-bg)',
        border: '1px solid var(--capa-vazia-borda)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        flexShrink: 0,
      };

  const iconSize = fluid ? 52 : Math.round(size * 0.46);
  const iconColor = 'var(--capa-vazia-icone)';
  const formatLabel = FORMAT_TAG[tipo] || 'LP';

  const renderIcon = () => {
    switch (tipo) {
      case 'cds':
        return <PiDisc size={iconSize} color={iconColor} />;
      case 'dvds':
        return <PiFilmStrip size={iconSize} color={iconColor} />;
      case 'vhs':
        return <PiCassetteTape size={iconSize} color={iconColor} />;
      default:
        return <PiVinylRecord size={iconSize} color={iconColor} />;
    }
  };

  if (resolvedUrl && !error) {
    return (
      <div ref={containerRef} style={containerStyle}>
        {renderIcon()}
        <img
          src={resolvedUrl}
          alt={`${artista ? `${artista} - ` : ''}${titulo || 'Capa'}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
          onError={() => setError(true)}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} style={containerStyle}>
      {renderIcon()}
      {(fluid || size >= 120) && (
        <span
          style={{
            position: 'absolute',
            bottom: '6px',
            right: '6px',
            padding: '2px 4px',
            borderRadius: 'var(--radius-etiqueta)',
            backgroundColor: 'var(--badge-neutral)',
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--text-strong)',
            letterSpacing: '0.04em',
          }}
        >
          {formatLabel}
        </span>
      )}
    </div>
  );
}
