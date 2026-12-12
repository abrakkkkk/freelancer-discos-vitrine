'use client';

import { useEffect } from 'react';
import { FiRefreshCw, FiWifiOff } from 'react-icons/fi';
import LogoLoja from '@/components/LogoLoja';
import Botao from '@/components/Botao';
import Localizacao from '@/components/Localizacao';
import { useCart } from '@/components/CartProvider';
import { getCartItemKey } from '@/utils/cartUtils';

const FORMAT_SHORT = {
  discos: 'LP',
  cds: 'CD',
  dvds: 'DVD',
  vhs: 'VHS',
};

export default function OfflineClient() {
  const { itens } = useCart();

  useEffect(() => {
    const aoVoltarOnline = () => window.location.reload();
    window.addEventListener('online', aoVoltarOnline);
    return () => window.removeEventListener('online', aoVoltarOnline);
  }, []);

  const total = itens.reduce((acc, item) => acc + (Number(item.preco) || 0), 0);
  const totalFmt = total.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return (
    <div className="pageContainer">
      <header className="storeHeader">
        <div className="headerBrandLink">
          <LogoLoja alt="Freelancer Discos" />
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Você está sem conexão</h1>
            <p className="headerSubtitle">Freelancer Discos</p>
          </div>
        </div>
      </header>

      <main id="conteudo" style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '16px 0 24px' }}>
        <section
          role="status"
          aria-live="polite"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '12px',
            padding: '32px 16px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <FiWifiOff size={28} color="var(--accent-texto)" aria-hidden="true" />
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-strong)' }}>
            Sem sinal de internet no momento
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '380px', lineHeight: 1.5 }}>
            O catálogo precisa de conexão para mostrar o estoque atualizado. Assim que o sinal voltar, você pode recarregar.
          </p>
          <div style={{ marginTop: '4px' }}>
            <Botao
              variante="primario"
              onClick={() => window.location.reload()}
              prefixo={<FiRefreshCw size={15} aria-hidden="true" />}
            >
              Tentar reconectar
            </Botao>
          </div>
        </section>

        {itens.length > 0 && (
          <section
            aria-labelledby="sacola-offline-titulo"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '20px 16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '12px',
              }}
            >
              <h2
                id="sacola-offline-titulo"
                style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-strong)' }}
              >
                Sua sacola salva
              </h2>
              <span className="tabularNums" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                {itens.length} {itens.length === 1 ? 'item' : 'itens'} · {totalFmt}
              </span>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.45 }}>
              Se estiver na loja, use a loja e a caixa abaixo para localizar seus discos enquanto o sinal não volta.
            </p>

            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {itens.map((item) => {
                const itemKey = getCartItemKey(item);
                const fmtTag = FORMAT_SHORT[item.categoria] || 'LP';
                const precoFmt = Number(item.preco || 0).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                });

                return (
                  <li
                    key={itemKey}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '12px 0',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {item.artista && (
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                          {item.artista}
                        </p>
                      )}
                      <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-strong)' }}>
                        {item.titulo}
                      </p>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginTop: '4px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <Localizacao caixa={item.caixa} loja={item.loja} tamanho="sacola" />
                        <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>{fmtTag}</span>
                      </span>
                    </div>
                    <span
                      className="tabularNums"
                      style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-strong)', flexShrink: 0 }}
                    >
                      {precoFmt}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
