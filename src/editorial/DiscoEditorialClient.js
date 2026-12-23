'use client';

import Link from 'next/link';
import Botao from '@/components/Botao';
import { useRouter } from 'next/navigation';
import { FiArrowLeft, FiCheck, FiChevronRight, FiShoppingBag } from 'react-icons/fi';
import AlbumCover from '@/components/AlbumCover';
import Localizacao from '@/components/Localizacao';
import { useCart } from '@/components/CartProvider';
import { formatCaixa, extractRecordLabel } from '@/utils/stringUtils';
import { hrefDaCaixa } from '@/utils/lojas';
import ListaEditorial from './ListaEditorial';
import ListaFaixas from '@/components/ListaFaixas';
import { LinhaFichaGenero } from '@/components/SobreGenero';
import { generosDoItem } from '@/utils/generos';
import { condicoesDoItem } from '@/utils/condicoes';
import { ehDiscoNovo } from '@/utils/chegaramAgora';

const FORMATO = { discos: 'Vinil (LP)', cds: 'CD', dvds: 'DVD', vhs: 'VHS' };

function precoBRL(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Página própria de um disco, com endereço para compartilhar. No celular a lista
 * abre o detalhe, então aqui só chega quem veio por link compartilhado.
 */
export default function DiscoEditorialClient({ item, vizinhos = [], faixas = null }) {
  const router = useRouter();
  const { estaNaSacola, adicionar } = useCart();
  const naSacola = estaNaSacola(item);

  const rotuloCaixa = formatCaixa(item.caixa, item.loja);
  const generos = generosDoItem(item);
  const condicoes = condicoesDoItem(item, item.categoria);
  const rotuloCondicao = condicoes.length > 0 ? condicoes.join(', ') : ehDiscoNovo(item, item.categoria) ? 'Novo' : '';
  const temCaixa = rotuloCaixa !== '—';
  const caixaHref = temCaixa ? hrefDaCaixa(item.loja, item.caixa) : null;
  const selo = extractRecordLabel(item.observacao);
  const ano = item.ano && String(item.ano) !== 'null' ? String(item.ano).trim() : '';
  const mostrarAno = Boolean(ano) && (!selo || !selo.includes(ano));
  const observacao = item.observacao ? String(item.observacao).replace(/\[[^\]]+\]/g, '').trim() : '';

  const botaoSacola = (classe = '') => (
    <Botao
      variante="primario"
      tamanho="g"
      bloco
      className={`${classe} ${naSacola ? 'botao--feito' : ''}`}
      prefixo={naSacola ? <FiCheck size={18} aria-hidden="true" /> : <FiShoppingBag size={18} aria-hidden="true" />}
      onClick={() => adicionar(item)}
    >
      {naSacola ? 'Na sacola · abrir sacola' : 'Adicionar à sacola'}
    </Botao>
  );

  // Volta para onde o cliente estava se navegou dentro do site/PWA; senão vai para o catálogo.
  const voltar = () => {
    let veioDeFora = false;
    try {
      veioDeFora = Boolean(document.referrer) && new URL(document.referrer).origin !== window.location.origin;
    } catch {
      veioDeFora = false;
    }
    const podeVoltar = Number(window.history.state?.idx) > 0 || (window.history.length > 1 && !veioDeFora);
    if (podeVoltar) router.back();
    else router.push('/');
  };

  return (
    <article className="edDisco">
      <nav className="edDiscoTrilha" aria-label="Você está em">
        <Botao onClick={voltar} prefixo={<FiArrowLeft size={16} aria-hidden="true" />}>
          Voltar
        </Botao>
        <span className="edDiscoCaminho">
          <Link href="/">Catálogo</Link>
          {caixaHref && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={caixaHref}>
                {rotuloCaixa} · {item.loja}
              </Link>
            </>
          )}
        </span>
      </nav>

      <div className="edDiscoCorpo">
        <div className="edDiscoCapa">
          <AlbumCover
            id={item.id}
            artista={item.artista}
            titulo={item.titulo}
            ano={item.ano}
            capaUrl={item.capa_url}
            fluid
            tipo={item.categoria}
            priority
          />
        </div>

        <div className="edDiscoFicha">
          {item.artista && <p className="edDiscoArtista">{item.artista}</p>}
          <h1 className="edDiscoTitulo">{item.titulo}</h1>
          <p className="edDiscoPreco tabularNums">{precoBRL(item.preco)}</p>

          {caixaHref ? (
            <Link href={caixaHref} className="sheetLocal tabularNums" aria-label={`${rotuloCaixa}, ${item.loja}. Ver tudo desta caixa`}>
              <span style={{ display: 'flex', minWidth: 0, flex: 1 }}>
                <Localizacao caixa={item.caixa} loja={item.loja} tamanho="detalhe" />
              </span>
              <FiChevronRight size={20} color="var(--text-muted)" aria-hidden="true" />
            </Link>
          ) : (
            <p className="sheetLocal tabularNums">
              <Localizacao caixa={item.caixa} loja={item.loja} tamanho="detalhe" />
            </p>
          )}

          <dl className="specList tabularNums">
            <div className="specRow">
              <dt>Formato</dt>
              <dd>{FORMATO[item.categoria] || 'Disco'}</dd>
            </div>
            <LinhaFichaGenero generos={generos} />
            {rotuloCondicao && (
              <div className="specRow">
                <dt>Condição</dt>
                <dd>{rotuloCondicao}</dd>
              </div>
            )}
            {selo && (
              <div className="specRow">
                <dt>Selo</dt>
                <dd>{selo}</dd>
              </div>
            )}
            {mostrarAno && (
              <div className="specRow">
                <dt>Ano</dt>
                <dd>{ano}</dd>
              </div>
            )}
            {observacao && (
              <div className="specRow">
                <dt>Obs.</dt>
                <dd style={{ fontWeight: 500, whiteSpace: 'pre-line' }}>{observacao}</dd>
              </div>
            )}
          </dl>

          {botaoSacola('edDiscoSacola')}
        </div>

        {/* Terceira coluna a partir de 1280px. A descrição do gênero (SobreGenero) entra aqui quando voltar. */}
        {faixas && (
          <div className="edDiscoFaixas">
            <ListaFaixas faixas={faixas.faixas} fonte={faixas.fonte} />
          </div>
        )}

        {/* No celular o botão fica preso embaixo, depois das faixas, como na folha de detalhe. */}
        <div className="edDiscoAcaoMovel">{botaoSacola()}</div>
      </div>

      {vizinhos.length > 0 && (
        <section className="edDiscoVizinhos" aria-label="Mais desta caixa">
          <div className="edCaixaCab">
            <h2 className="edCaixaNum">Mais desta caixa</h2>
            {caixaHref && (
              <Link href={caixaHref} className="edCaixaLink">
                Ver caixa
                <FiChevronRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
          <ListaEditorial
            itens={vizinhos}
            categoria={item.categoria}
            agruparPorCaixa={false}
            mostrarCaixa={false}
            estaNaSacola={estaNaSacola}
            onAdicionar={adicionar}
            onAbrir={(v) => router.push(`/disco/${v.categoria}/${v.id}`)}
          />
        </section>
      )}
    </article>
  );
}
