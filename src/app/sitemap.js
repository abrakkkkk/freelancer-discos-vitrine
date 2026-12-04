import { supabaseServer } from '@/lib/supabaseServer';
import { caixaService } from '@/services/caixaService';
import { contarDiscosPorGenero, VALID_CATEGORIES } from '@/services/catalogService';
import { GENEROS } from '@/utils/generos';
import { MINIMO_DISCOS_GENERO_INDEXAVEL } from '@/editorial/PaginaGenero';
import { hrefDaCaixa } from '@/utils/lojas';

const SITE = 'https://freelancerdiscos.com.br';
const PAGINA = 1000;

// O estoque muda o tempo todo: o sitemap é refeito a cada hora.
export const revalidate = 3600;

// Data da última mudança de cada tabela (vira o <lastmod> que o Google usa para priorizar o rastreio).
const COLUNA_DATA = { discos: 'atualizado_em', cds: 'created_at', dvds: 'created_at', vhs: 'created_at' };

// Itens à venda de uma categoria, com a data (o banco devolve no máximo 1000 por vez).
// Se a coluna de data não existir na tabela, segue só com os ids.
async function itensDaCategoria(categoria, comData = true) {
  const coluna = comData ? COLUNA_DATA[categoria] : null;
  const itens = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabaseServer
      .from(categoria)
      .select(coluna ? `id, ${coluna}` : 'id')
      .eq('deletado', false)
      .eq('ativo', true)
      .order('id')
      .range(inicio, inicio + PAGINA - 1);
    if (error && coluna) return itensDaCategoria(categoria, false);
    if (error) throw new Error(`Sitemap: erro ao listar ${categoria}: ${error.message}`);
    itens.push(...(data || []).map((d) => ({ id: d.id, data: coluna ? d[coluna] : null })));
    if (!data || data.length < PAGINA) return itens;
  }
}

export default async function sitemap() {
  const agora = new Date();
  const fixas = [
    { url: SITE, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE}/lojas`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE}/lojas/loja-1`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE}/lojas/loja-2`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE}/contato`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE}/trocas-e-devolucoes`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${SITE}/compartilhar`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE}/chegaram-agora`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${SITE}/importados`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE}/generos`, changeFrequency: 'weekly', priority: 0.6 },
  ].map((p) => ({ ...p, lastModified: agora }));

  if (!supabaseServer) return fixas;

  // Caixas com itens e a página de cada disco à venda. Se o banco falhar,
  // o sitemap sai só com as páginas fixas em vez de quebrar.
  try {
    const [caixasLoja1, caixasLoja2, contagemGeneros, ...itensPorCategoria] = await Promise.all([
      caixaService.getCaixasComContagem('Loja 1'),
      caixaService.getCaixasComContagem('Loja 2'),
      contarDiscosPorGenero(GENEROS.map((g) => g.id)).catch(() => ({})),
      ...VALID_CATEGORIES.map((c) => itensDaCategoria(c)),
    ]);

    const generos = GENEROS.filter((g) => (contagemGeneros[g.id] || 0) >= MINIMO_DISCOS_GENERO_INDEXAVEL).map(
      (g) => ({
        url: `${SITE}/generos/${g.id}`,
        lastModified: agora,
        changeFrequency: 'daily',
        priority: 0.7,
      })
    );

    const caixas = [...caixasLoja1, ...caixasLoja2]
      .filter((cx) => cx.total > 0)
      .map((cx) => hrefDaCaixa(cx.loja, cx.caixa))
      .filter(Boolean)
      .map((href) => ({ url: `${SITE}${href}`, lastModified: agora, changeFrequency: 'daily', priority: 0.6 }));

    const discos = VALID_CATEGORIES.flatMap((categoria, i) =>
      itensPorCategoria[i].map(({ id, data }) => ({
        url: `${SITE}/disco/${categoria}/${id}`,
        ...(data && { lastModified: new Date(data) }),
        changeFrequency: 'weekly',
        priority: 0.5,
      }))
    );

    return [...fixas, ...generos, ...caixas, ...discos];
  } catch (erro) {
    console.error(erro);
    return fixas;
  }
}
