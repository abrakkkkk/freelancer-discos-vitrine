import { notFound } from 'next/navigation';
import { supabaseServer } from '@/lib/supabaseServer';
import { aplicarFiltroCaixaNaQuery } from '@/services/catalogService';
import { caixaService } from '@/services/caixaService';
import { chaveCaixa } from '@/utils/caixaUtils';
import CaixaEditorialClient from '@/editorial/CaixaEditorialClient';
import { NavDesktopEditorial } from '@/editorial/NavEditorial';
import VoltarDaCaixa from '@/components/VoltarDaCaixa';
import { formatCaixa } from '@/utils/stringUtils';
import { nomeLojaPorSlug, hrefDaCaixa } from '@/utils/lojas';
import { compartilhamento } from '@/utils/seo';
import { JsonLd, trilha } from '@/utils/dadosEstruturados';

// O estoque avisa (/api/revalidar) quando há mudança; 6h é a rede de segurança.
export const revalidate = 21600;

export function generateStaticParams() {
  return [];
}

function decodificarCaixa(caixaParam) {
  try {
    return decodeURIComponent(caixaParam || '').trim();
  } catch {
    return '';
  }
}

export async function generateMetadata({ params }) {
  const { loja: lojaSlug, caixa: caixaParam } = await params;
  const nomeLoja = nomeLojaPorSlug(lojaSlug);
  const caixa = decodificarCaixa(caixaParam);
  if (!nomeLoja || !caixa) return {};
  const nome = `${formatCaixa(caixa, nomeLoja)} · ${nomeLoja}`;
  // Endereço padrão da caixa, sem variações de grafia nem ?de=catalogo.
  const caminho = hrefDaCaixa(nomeLoja, caixa);
  // Caixa vazia fica fora do Google (era "soft 404" no Search Console), mas os links continuam valendo.
  const chave = chaveCaixa(caixa, nomeLoja);
  const caixas = await caixaService.getCaixasComContagem(nomeLoja);
  const vazia = !caixas.some((c) => c.loja === nomeLoja && c.caixa === chave && c.total > 0);
  return {
    title: nome,
    alternates: { canonical: caminho },
    ...(vazia && { robots: { index: false, follow: true } }),
    ...compartilhamento({
      titulo: `${nome} · Freelancer Discos`,
      descricao: `Tudo o que está na ${formatCaixa(caixa, nomeLoja)} da ${nomeLoja}, Freelancer Discos.`,
      caminho,
    }),
  };
}

export default async function CaixaDetalhePage({ params }) {
  const { loja: lojaSlug, caixa: caixaParam } = await params;

  const nomeLoja = nomeLojaPorSlug(lojaSlug);
  if (!nomeLoja) notFound();

  const caixaDecodificada = decodificarCaixa(caixaParam);
  if (!caixaDecodificada) notFound();

  let todosItens = [];

  const tabelas = [
    { id: 'discos', temArtista: true },
    { id: 'cds', temArtista: true },
    { id: 'dvds', temArtista: false },
    { id: 'vhs', temArtista: false },
  ];

  const [caixasComContagem, resultadosTabelas] = await Promise.all([
    caixaService.getCaixasComContagem(nomeLoja),
    supabaseServer
      ? Promise.all(
          tabelas.map(async (tab) => {
            let cols = 'id, titulo, preco, loja, caixa, ano, capa_url, observacao, condicoes';
            if (tab.temArtista) cols += ', artista';
            // Gêneros só nos LPs: a ficha do disco aberto aqui mostra igual à do catálogo.
            if (tab.id === 'discos') cols += ', generos';

            let query = supabaseServer
              .from(tab.id)
              .select(cols)
              .eq('deletado', false)
              .eq('ativo', true)
              .eq('loja', nomeLoja);

            query = aplicarFiltroCaixaNaQuery(query, caixaDecodificada, nomeLoja);
            const { data, error } = await query.order('titulo');

            // Erro do banco vai para lojas/error.js em vez de aparecer como "caixa vazia".
            if (error) throw new Error(`Erro ao buscar itens de ${tab.id}: ${error.message}`);
            return (data || []).map((d) => ({ ...d, categoria: tab.id }));
          })
        )
      : Promise.resolve([]),
  ]);

  if (resultadosTabelas.length > 0) {
    // Discos, CDs, DVDs e fitas juntos por título, a ordem do caixote.
    const comparador = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true, ignorePunctuation: true });
    todosItens = resultadosTabelas.flat().sort((a, b) => comparador.compare(a.titulo || '', b.titulo || ''));
  }

  const chaveAtual = chaveCaixa(caixaDecodificada, nomeLoja);
  const caixasDaLoja = caixasComContagem.filter((c) => c.loja === nomeLoja);
  const indiceAtual = caixasDaLoja.findIndex((c) => c.caixa === chaveAtual);
  const vizinha = (c) => c && { rotulo: formatCaixa(c.caixa, nomeLoja), href: hrefDaCaixa(nomeLoja, c.caixa) };
  const anterior = indiceAtual > 0 ? vizinha(caixasDaLoja[indiceAtual - 1]) : null;
  const proxima = indiceAtual >= 0 ? vizinha(caixasDaLoja[indiceAtual + 1]) : null;

  // Caixa sem itens só existe se for uma das caixas padrão da loja; senão é 404.
  if (todosItens.length === 0) {
    const chave = chaveCaixa(caixaDecodificada, nomeLoja);
    const existe = caixaService.getDefaultCaixas(nomeLoja).some((c) => c.caixa === chave);
    if (!existe) notFound();
  }

  const rotuloCaixa = formatCaixa(caixaDecodificada, nomeLoja);
  const caminhoCanonico = hrefDaCaixa(nomeLoja, caixaDecodificada) || `/lojas/${lojaSlug}/${caixaParam}`;

  return (
    <div className="pageContainer">
      <JsonLd
        dados={trilha([
          ['Início', '/'],
          ['Caixas', '/lojas'],
          [nomeLoja, `/lojas/${lojaSlug}`],
          [rotuloCaixa, caminhoCanonico],
        ])}
      />
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <VoltarDaCaixa lojaHref={`/lojas/${lojaSlug}`} nomeLoja={nomeLoja} />
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">{rotuloCaixa}</h1>
            <p className="headerSubtitle tabularNums">
              {nomeLoja} · {todosItens.length.toLocaleString('pt-BR')}{' '}
              {todosItens.length === 1 ? 'item' : 'itens'}
            </p>
          </div>
        </div>

        <NavDesktopEditorial />
      </header>

      <CaixaEditorialClient
        itens={todosItens}
        rotuloCaixa={rotuloCaixa}
        nomeLoja={nomeLoja}
        anterior={anterior}
        proxima={proxima}
      />
    </div>
  );
}
