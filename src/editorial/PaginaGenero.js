import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FiArrowLeft } from 'react-icons/fi';
import Botao from '@/components/Botao';
import { supabaseServer } from '@/lib/supabaseServer';
import { generoPorId } from '@/utils/generos';
import { compartilhamento } from '@/utils/seo';
import { JsonLd, trilha } from '@/utils/dadosEstruturados';
import CaixaEditorialClient from './CaixaEditorialClient';
import { NavDesktopEditorial } from './NavEditorial';

export const POR_PAGINA_GENERO = 60;
export const MINIMO_DISCOS_GENERO_INDEXAVEL = 5;

export function hrefPaginaGenero(generoId, pagina = 1) {
  return pagina > 1 ? `/generos/${generoId}/pagina/${pagina}` : `/generos/${generoId}`;
}

export const buscarDiscosDoGenero = cache(async (generoId, pagina = 1) => {
  const genero = generoPorId(generoId);
  if (!genero || !supabaseServer) return null;
  if (!Number.isInteger(pagina) || pagina < 1) return null;

  const inicio = (pagina - 1) * POR_PAGINA_GENERO;
  const { data, count, error } = await supabaseServer
    .from('discos')
    .select('id, artista, titulo, preco, loja, caixa, ano, capa_url, observacao, condicoes, generos', {
      count: 'exact',
    })
    .eq('deletado', false)
    .eq('ativo', true)
    .contains('generos', [genero.id])
    .order('artista', { ascending: true, nullsFirst: false })
    .order('titulo', { ascending: true })
    .order('id', { ascending: true })
    .range(inicio, inicio + POR_PAGINA_GENERO - 1);

  if (error) throw new Error(`Erro ao buscar discos de ${genero.id}: ${error.message}`);

  const total = count || 0;
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA_GENERO));
  if (pagina > totalPaginas) return null;

  return {
    genero,
    itens: (data || []).map((d) => ({ ...d, categoria: 'discos' })),
    total,
    pagina,
    totalPaginas,
  };
});

export async function metadadosDoGenero(generoId, pagina = 1) {
  const dados = await buscarDiscosDoGenero(generoId, pagina);
  if (!dados) return {};

  const { genero, total, totalPaginas, itens } = dados;
  const caminho = hrefPaginaGenero(genero.id, pagina);
  const sufixo = pagina > 1 ? ` · Página ${pagina}` : '';
  const titulo = `Discos de ${genero.nome}${sufixo}`;
  const descricao = `${genero.descricao} ${total.toLocaleString('pt-BR')} ${total === 1 ? 'disco de vinil' : 'discos de vinil'} disponíveis na Freelancer Discos, no Centro de Fortaleza.`;
  const primeiraCapa = itens.find((i) => i.capa_url)?.capa_url;

  return {
    title: titulo,
    alternates: { canonical: caminho },
    // Gêneros com poucos discos ficam fora do Google para não parecerem páginas fracas.
    ...(total < MINIMO_DISCOS_GENERO_INDEXAVEL && { robots: { index: false, follow: true } }),
    ...compartilhamento({
      titulo: `${titulo} · Freelancer Discos`,
      descricao,
      caminho,
      imagem: primeiraCapa ? { url: primeiraCapa, alt: `Discos de ${genero.nome} na Freelancer Discos` } : null,
    }),
    description: totalPaginas > 1 ? `${descricao} Página ${pagina} de ${totalPaginas}.` : descricao,
  };
}

export default async function PaginaGenero({ generoId, pagina = 1 }) {
  const dados = await buscarDiscosDoGenero(generoId, pagina);
  if (!dados) notFound();

  const { genero, itens, total, totalPaginas } = dados;
  const caminho = hrefPaginaGenero(genero.id, pagina);
  const anterior =
    pagina > 1 ? { rotulo: `Página ${pagina - 1}`, href: hrefPaginaGenero(genero.id, pagina - 1) } : null;
  const proxima =
    pagina < totalPaginas ? { rotulo: `Página ${pagina + 1}`, href: hrefPaginaGenero(genero.id, pagina + 1) } : null;

  return (
    <div className="pageContainer edPrateleiraPagina">
      <JsonLd
        dados={trilha([
          ['Início', '/'],
          ['Gêneros', '/generos'],
          [genero.nome, caminho],
        ])}
      />
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Botao href="/generos" icone aria-label="Voltar para gêneros">
            <FiArrowLeft size={19} />
          </Botao>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">{genero.nome}</h1>
            <p className="headerSubtitle tabularNums">
              {total.toLocaleString('pt-BR')} {total === 1 ? 'disco' : 'discos'}
              {totalPaginas > 1 ? ` · Página ${pagina} de ${totalPaginas}` : ''}
            </p>
          </div>
        </div>

        <NavDesktopEditorial />
      </header>

      <div className="edGeneroIntro">
        <p>{genero.descricao}</p>
        <Link href={`/?genero=${genero.id}`} className="edCaixaLink">
          Filtrar no catálogo completo
        </Link>
      </div>

      <CaixaEditorialClient
        itens={itens}
        anterior={anterior}
        proxima={proxima}
        porLetra={false}
        mostrarCaixa
        ondeBusca="nesta página"
        tituloVizinhas="Outras páginas"
      />
    </div>
  );
}
