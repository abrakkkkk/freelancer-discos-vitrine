'use client';

import { createContext, useContext } from 'react';

export const VitrineSecaoContext = createContext('tudo');
export const VitrineAbrirContext = createContext(null);
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiArrowDown, FiChevronRight } from 'react-icons/fi';
import { useCart } from '@/components/CartProvider';
import ListaEditorial from './ListaEditorial';
import { TotalEstoqueContext } from './totalEstoque';

function Prateleira({ titulo, href, itens, estaNaSacola, adicionar, abrir }) {
  if (!itens?.length) return null;
  return (
    <section className="vlPrateleira" aria-label={titulo}>
      <div className="edCaixaCab">
        <h2 className="edCaixaNum">{titulo}</h2>
        {href && (
          <Link href={href} className="edCaixaLink" aria-label={`Ver mais: ${titulo}`}>
            Ver mais
            <FiChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      <ListaEditorial
        itens={itens}
        categoria="discos"
        agruparPorCaixa={false}
        estaNaSacola={estaNaSacola}
        onAdicionar={adicionar}
        onAbrir={abrir}
      />
    </section>
  );
}

function CapaPilha({ disco, className, priority = false, onAbrir }) {
  return (
    <Link
      href={`/disco/discos/${disco.id}`}
      className={`vlPilhaCapa ${className}`}
      title={`${disco.artista} — ${disco.titulo}`}
      onClick={(e) => {
        if (!onAbrir || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onAbrir(disco);
      }}
    >
      <img
        src={disco.capa_url}
        alt={`${disco.artista} — ${disco.titulo}`}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
      />
    </Link>
  );
}

// Capas soltas como na bancada da loja, a do destaque por cima.
function Pilha({ hero, onAbrir }) {
  if (!hero?.destaque && !hero?.capas?.length) return null;
  return (
    <div className="vlPilha">
      {/* O destaque vem primeiro na ordem do Tab; o z-index o mantém por cima das outras. */}
      {hero.destaque && <CapaPilha disco={hero.destaque} className="vlPilhaDestaque" priority onAbrir={onAbrir} />}
      {hero.capas.map((d, i) => (
        <CapaPilha key={d.id} disco={d} className={`vlPilha${i + 1}`} onAbrir={onAbrir} />
      ))}
    </div>
  );
}

// Desce até o título "Todo o estoque" que estiver visível (no celular ele fica depois das prateleiras).
function irParaEstoque(e) {
  const alvo = [...document.querySelectorAll('[data-todo-o-estoque]')].find((el) => el.offsetParent);
  if (!alvo) return;
  e.preventDefault();
  alvo.scrollIntoView({ block: 'start' });
}

export default function VitrineLoja({ vitrine }) {
  const router = useRouter();
  const { estaNaSacola, adicionar } = useCart();
  const abrirNoCard = useContext(VitrineAbrirContext);
  const abrir = abrirNoCard || ((item) => router.push(`/disco/discos/${item.id}`));
  const comuns = { estaNaSacola, adicionar, abrir };
  // Mesmo número de "Todo o estoque" quando o catálogo já contou; senão, o do servidor.
  const total = useContext(TotalEstoqueContext) || vitrine.total;
  const secao = useContext(VitrineSecaoContext);
  const mostrarAbertura = secao !== 'prateleiras';
  const mostrarPrateleiras = secao !== 'abertura';

  return (
    <div className="vlVitrine">
      {mostrarAbertura && (
        <section className="vlAbertura" aria-label="Freelancer Discos">
          <div className="vlAberturaTextos">
            <h2 className="vlAberturaTitulo tabularNums">
              {/* Celular: "12.700 / DISCOS EM / ESTOQUE". Computador: "12.700 DISCOS EM / ESTOQUE". */}
              {total > 0 && <span className="vlTituloNumero">{total.toLocaleString('pt-BR')} </span>}
              {total > 0 ? 'discos em' : 'Discos em'}
              {' '}<br />
              estoque
            </h2>
            <p className="vlAberturaTexto">
              <span>Confira nosso </span>
              <a href="#todo-o-estoque" className="vlAberturaLink" onClick={irParaEstoque}>
                catálogo completo
                <FiArrowDown size={14} className="vlAberturaSeta" aria-hidden="true" />
              </a>
            </p>
          </div>
          <Pilha hero={vitrine.hero} onAbrir={abrirNoCard} />
        </section>
      )}

      {mostrarPrateleiras && (
        <>
          <Prateleira titulo="Chegaram agora" href="/chegaram-agora" itens={vitrine.chegaram} {...comuns} />
          <Prateleira titulo="Em destaque" itens={vitrine.destaques} {...comuns} />
          <Prateleira titulo="Importados" href="/importados" itens={vitrine.importados} {...comuns} />
          <Prateleira titulo="Compactos" href="/compactos" itens={vitrine.compactos} {...comuns} />
        </>
      )}
    </div>
  );
}
