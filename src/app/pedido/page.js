import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import AlbumCover from '@/components/AlbumCover';
import Localizacao from '@/components/Localizacao';
import Botao from '@/components/Botao';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';
import { supabaseServer } from '@/lib/supabaseServer';
import { compartilhamento } from '@/utils/seo';
import { formatPrice } from '@/utils/cartUtils';
import { lerParamPedido, montarParamPedido, numeroDoPedido } from '@/utils/pedido';

const FORMATO = { discos: 'LP', cds: 'CD', dvds: 'DVD', vhs: 'VHS' };

// Busca os itens do link na ordem em que o cliente montou a sacola.
async function buscarPedido(pedidos) {
  if (!supabaseServer || pedidos.length === 0) return { itens: [], faltando: pedidos.length };

  const porCategoria = new Map();
  pedidos.forEach(({ categoria, id }) => {
    if (!porCategoria.has(categoria)) porCategoria.set(categoria, []);
    porCategoria.get(categoria).push(id);
  });

  const encontrados = new Map();
  await Promise.all(
    [...porCategoria.entries()].map(async ([categoria, ids]) => {
      const temArtista = categoria === 'discos' || categoria === 'cds';
      const { data, error } = await supabaseServer
        .from(categoria)
        .select(`id, titulo, preco, loja, caixa, ano, capa_url${temArtista ? ', artista' : ''}`)
        .in('id', ids)
        .eq('deletado', false)
        .eq('ativo', true);
      if (error) throw new Error(`Erro ao buscar o pedido: ${error.message}`);
      (data || []).forEach((row) => encontrados.set(`${categoria}-${row.id}`, { ...row, categoria }));
    })
  );

  const itens = pedidos.map((p) => encontrados.get(`${p.categoria}-${p.id}`)).filter(Boolean);
  return { itens, faltando: pedidos.length - itens.length };
}

function contagem(n) {
  return `${n} ${n === 1 ? 'item' : 'itens'}`;
}

export async function generateMetadata({ searchParams }) {
  const pedidos = lerParamPedido((await searchParams).itens);
  let imagem = null;
  let titulo = 'Pedido';
  try {
    const { itens } = await buscarPedido(pedidos);
    if (itens.length > 0) {
      titulo = `Pedido nº ${numeroDoPedido(montarParamPedido(pedidos))} · ${contagem(itens.length)}`;
      const comCapa = itens.find((i) => i.capa_url);
      if (comCapa) imagem = { url: comCapa.capa_url, alt: `Capa de ${comCapa.titulo}` };
    }
  } catch {
    // Sem prévia com capa; a página mostra o erro.
  }
  return {
    title: titulo,
    robots: { index: false, follow: false },
    ...compartilhamento({
      titulo,
      descricao: 'Itens escolhidos na vitrine da Freelancer Discos.',
      caminho: '/pedido',
      imagem,
    }),
  };
}

export default async function PedidoPage({ searchParams }) {
  const pedidos = lerParamPedido((await searchParams).itens);
  const { itens, faltando } = await buscarPedido(pedidos);
  const total = itens.reduce((acc, i) => acc + (Number(i.preco) || 0), 0);
  // O número vem do link inteiro, para bater com a mensagem mesmo se um item foi vendido.
  const numero = numeroDoPedido(montarParamPedido(pedidos));

  return (
    <div className="pageContainer">
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link href="/" className="headerLogoLink" aria-label="Ir para a página inicial">
            <LogoLoja alt="Freelancer Discos" />
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle tabularNums">{numero ? `Pedido nº ${numero}` : 'Pedido'}</h1>
            {itens.length > 0 && <p className="headerSubtitle tabularNums">{contagem(itens.length)}</p>}
          </div>
        </div>
        <NavDesktopEditorial />
      </header>

      <main id="conteudo" className="pedidoPagina">
        {itens.length === 0 ? (
          <div className="pedidoVazio">
            <p>
              {pedidos.length > 0
                ? 'Os itens deste pedido não estão mais disponíveis.'
                : 'Este link de pedido está vazio ou incompleto.'}
            </p>
            <Botao href="/" variante="primario">
              Ver o catálogo
            </Botao>
          </div>
        ) : (
          <>
            <ul className="pedidoLista">
              {itens.map((item) => (
                <li key={`${item.categoria}-${item.id}`}>
                  <Link href={`/disco/${item.categoria}/${item.id}`} className="pedidoItem">
                    <AlbumCover
                      id={item.id}
                      artista={item.artista}
                      titulo={item.titulo}
                      ano={item.ano}
                      capaUrl={item.capa_url}
                      size={88}
                      tipo={item.categoria}
                    />
                    <div className="pedidoItemTexto">
                      {item.artista && <p className="cartItemArtista">{item.artista}</p>}
                      <h2 className="cartItemTitulo pedidoItemTitulo">{item.titulo}</h2>
                      <p className="pedidoItemMeta tabularNums">
                        {FORMATO[item.categoria]}
                        {/^\d{4}$/.test(String(item.ano ?? '').trim()) && ` · ${String(item.ano).trim()}`}
                      </p>
                      <Localizacao caixa={item.caixa} loja={item.loja} tamanho="sacola" />
                    </div>
                    <span className="tabularNums cartItemPreco">{formatPrice(item.preco)}</span>
                  </Link>
                </li>
              ))}
            </ul>

            {faltando > 0 && (
              <p role="note" className="cartNota pedidoNota">
                {faltando === 1
                  ? '1 item deste pedido já não está disponível e não aparece aqui.'
                  : `${faltando} itens deste pedido já não estão disponíveis e não aparecem aqui.`}
              </p>
            )}

            <div className="tabularNums cartTotal pedidoTotal">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>
          </>
        )}
      </main>

      <BarraEditorial />
    </div>
  );
}
