'use client';

import { useEffect, useRef, useState } from 'react';
import AlbumCover from './AlbumCover';
import Localizacao from './Localizacao';
import Botao from './Botao';
import { generateWhatsAppUrl, getCartItemKey } from '@/utils/cartUtils';
import { avisoLojaFechada } from '@/utils/horarioLoja';
import { useModalDialog } from '@/hooks/useModalDialog';
import { FiX, FiTrash2, FiInfo, FiRotateCcw } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';

const FORMAT_SHORT = {
  discos: 'LP',
  cds: 'CD',
  dvds: 'DVD',
  vhs: 'VHS',
};

export default function CartDrawer({
  isOpen,
  onClose,
  itens = [],
  onRemoveItem,
  onClearCart,
  onReplaceCart,
}) {
  const [nome, setNome] = useState('');
  const [bairro, setBairro] = useState('');
  const [validando, setValidando] = useState(false);
  const [feedback, setFeedback] = useState(null);
  // Última remoção, com a sacola anterior, para o botão "Desfazer".
  const [desfazer, setDesfazer] = useState(null);
  const panelRef = useRef(null);
  const validacaoAbortRef = useRef(null);
  const itensRef = useRef(itens);
  const nomeRef = useRef(nome);
  const bairroRef = useRef(bairro);
  itensRef.current = itens;
  nomeRef.current = nome;
  bairroRef.current = bairro;
  useModalDialog(isOpen, onClose, panelRef);

  // Avisos valem só enquanto a sacola está aberta; fechar cancela validação em curso.
  useEffect(() => {
    if (!isOpen) {
      validacaoAbortRef.current?.abort();
      validacaoAbortRef.current = null;
      setValidando(false);
      setDesfazer(null);
      setFeedback(null);
    }
  }, [isOpen]);

  useEffect(() => () => validacaoAbortRef.current?.abort(), []);

  if (!isOpen) return null;

  const removerComDesfazer = (texto, acao) => {
    setDesfazer({ texto, itensAntes: itens });
    setFeedback(null);
    acao();
  };

  const handleLimpar = () => {
    if (validando) return;
    const qtd = itens.length;
    removerComDesfazer(
      `${qtd} ${qtd === 1 ? 'item removido' : 'itens removidos'} da sacola.`,
      onClearCart
    );
  };

  const handleRemover = (item, itemKey) => {
    if (validando) return;
    removerComDesfazer(`"${item.titulo}" saiu da sacola.`, () => onRemoveItem && onRemoveItem(itemKey));
  };

  const handleDesfazer = () => {
    if (desfazer && onReplaceCart) onReplaceCart(desfazer.itensAntes);
    setDesfazer(null);
  };

  const total = itens.reduce((acc, item) => acc + (Number(item.preco) || 0), 0);
  const totalFmt = total.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
  const avisoFechada = avisoLojaFechada();

  // Depois do await, o Safari do iPhone pode bloquear a nova aba;
  // nesse caso abre o WhatsApp na mesma aba (a sacola continua salva).
  const abrirWhatsApp = (urlWa) => {
    const janela = window.open(urlWa, '_blank');
    if (janela) {
      janela.opener = null;
      onClose();
    } else {
      window.location.href = urlWa;
    }
  };

  const handleFinalizarWhatsApp = async () => {
    if (itens.length === 0 || validando) return;
    setValidando(true);
    setFeedback(null);

    const fecharController = new AbortController();
    validacaoAbortRef.current = fecharController;
    const timeoutController = new AbortController();
    const timer = setTimeout(() => timeoutController.abort(), 5000);
    const onFecharAbort = () => timeoutController.abort();
    fecharController.signal.addEventListener('abort', onFecharAbort, { once: true });

    try {
      const res = await fetch('/api/sacola/validar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itens: itensRef.current.map((i) => ({ id: i.id, categoria: i.categoria || 'discos' })),
        }),
        // Se o estoque não responder logo, segue para o WhatsApp sem remover nada
        // (a disponibilidade é confirmada lá).
        signal: timeoutController.signal,
      });

      if (fecharController.signal.aborted) return;

      const itensAtuais = itensRef.current;
      if (itensAtuais.length === 0) return;

      if (res.ok) {
        const data = await res.json();
        if (fecharController.signal.aborted) return;

        const indisponiveisKeys = new Set(data.indisponiveisKeys || []);
        const indisponiveisIds = new Set(data.indisponiveis || []);

        const qtdIndisponiveis =
          indisponiveisKeys.size > 0 ? indisponiveisKeys.size : indisponiveisIds.size;

        if (qtdIndisponiveis > 0) {
          const disponivel = (i) =>
            indisponiveisKeys.size > 0
              ? !indisponiveisKeys.has(getCartItemKey(i))
              : !indisponiveisIds.has(i.id);
          const restantes = itensAtuais.filter(disponivel);
          const removidos = itensAtuais.filter((i) => !disponivel(i));
          if (removidos.length > 0) {
            if (onReplaceCart) onReplaceCart(restantes);

            // O aviso fica até o cliente fechar: ele precisa saber quais discos saíram.
            setDesfazer(null);
            setFeedback({
              tipo: 'aviso',
              texto:
                removidos.length === 1
                  ? 'Este item não está mais disponível e saiu da sacola:'
                  : `Estes ${removidos.length} itens não estão mais disponíveis e saíram da sacola:`,
              titulos: removidos.map((i) => [i.artista, i.titulo].filter(Boolean).join(' - ')),
            });
            return;
          }
        }
      }

      abrirWhatsApp(generateWhatsAppUrl(itensAtuais, nomeRef.current, bairroRef.current));
    } catch (err) {
      if (fecharController.signal.aborted) return;
      console.error('Erro ao validar sacola:', err);
      const itensAtuais = itensRef.current;
      if (itensAtuais.length > 0) {
        abrirWhatsApp(generateWhatsAppUrl(itensAtuais, nomeRef.current, bairroRef.current));
      }
    } finally {
      clearTimeout(timer);
      fecharController.signal.removeEventListener('abort', onFecharAbort);
      if (validacaoAbortRef.current === fecharController) {
        validacaoAbortRef.current = null;
        setValidando(false);
      }
    }
  };

  return (
    <div className="cartDrawerBackdrop">
      <div onClick={onClose} className="cartFundo" />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Sua Sacola"
        className="cartDrawerPanel"
      >
        <div className="cartTopo">
          <div className="cartTopoTitulo">
            <h2>Sua sacola</h2>
            <span className="tabularNums cartContagem">
              {itens.length} {itens.length === 1 ? 'item' : 'itens'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {itens.length > 1 && onClearCart && (
              <Botao onClick={handleLimpar} disabled={validando}>Limpar</Botao>
            )}

            <Botao icone onClick={onClose} aria-label="Fechar sacola">
              <FiX size={19} />
            </Botao>
          </div>
        </div>

        <div role="status" aria-live="polite">
          {desfazer && (
            <div className="cartAviso cartAvisoDesfazer">
              <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{desfazer.texto}</span>
              <button type="button" onClick={handleDesfazer} className="cartAvisoBtn">
                <FiRotateCcw size={15} aria-hidden="true" />
                Desfazer
              </button>
            </div>
          )}

          {feedback && (
            <div className="cartAviso cartAvisoVendido">
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600 }}>{feedback.texto}</p>
                {feedback.titulos?.length > 0 && (
                  <ul style={{ marginTop: '4px', paddingLeft: '18px', overflowWrap: 'anywhere' }}>
                    {feedback.titulos.map((t, idx) => (
                      <li key={`${t}-${idx}`}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
                className="cartAvisoBtn cartAvisoFechar"
              >
                <FiX size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '4px 0',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {itens.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '40px 16px',
                color: 'var(--text-dim)',
                fontSize: '14px',
              }}
            >
              Sua sacola está vazia. Explore o catálogo e adicione os títulos desejados.
            </div>
          ) : (
            itens.map((item) => {
              const precoFmt = Number(item.preco || 0).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              });
              const itemKey = getCartItemKey(item);
              const fmtTag = FORMAT_SHORT[item.categoria] || 'LP';

              return (
                <div key={itemKey} className="cartItem">
                  <AlbumCover
                    id={item.id}
                    artista={item.artista}
                    titulo={item.titulo}
                    ano={item.ano}
                    capaUrl={item.capa_url}
                    size={50}
                    tipo={item.categoria || 'discos'}
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {item.artista && <p className="cartItemArtista">{item.artista}</p>}
                    <h3 className="cartItemTitulo">{item.titulo}</h3>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', minWidth: 0 }}>
                      <Localizacao caixa={item.caixa} loja={item.loja} tamanho="sacola" />
                      <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>{fmtTag}</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <span className="tabularNums cartItemPreco">{precoFmt}</span>

                    <Botao
                      variante="perigo"
                      icone
                      disabled={validando}
                      onClick={() => handleRemover(item, itemKey)}
                      aria-label={`Remover ${item.titulo} da sacola`}
                    >
                      <FiTrash2 size={15} />
                    </Botao>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {itens.length > 0 && (
          <div
            className="cartFecho"
            style={{
              paddingTop: '12px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {/* Rótulos visíveis porque o placeholder some quando o cliente digita. */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label className="cartCampo">
                <span>Seu nome (opcional)</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="fieldInput"
                  style={{ padding: '0 12px' }}
                />
              </label>
              <label className="cartCampo">
                <span>Bairro (opcional)</span>
                <input
                  type="text"
                  autoComplete="address-level3"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  className="fieldInput"
                  style={{ padding: '0 12px' }}
                />
              </label>
            </div>

            <p role="note" className="cartNota">
              <FiInfo size={14} aria-hidden="true" />
              A loja confirma a disponibilidade no WhatsApp.
            </p>

            <div className="tabularNums cartTotal">
              <span>Total</span>
              <strong>{totalFmt}</strong>
            </div>

            <Botao
              variante="whatsapp"
              tamanho="g"
              bloco
              carregando={validando}
              prefixo={<FaWhatsapp size={20} />}
              onClick={handleFinalizarWhatsApp}
            >
              {validando ? 'Verificando estoque...' : 'Enviar pedido no WhatsApp'}
            </Botao>

            {avisoFechada && (
              <p role="note" className="cartAvisoFechada tabularNums">
                <span className="cartAvisoFechadaSelo">{avisoFechada.selo}</span>
                <span>{avisoFechada.detalhe}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
