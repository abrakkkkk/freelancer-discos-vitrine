import Link from 'next/link';
import { FiArrowLeft, FiChevronRight } from 'react-icons/fi';
import Botao from '@/components/Botao';
import { supabaseServer } from '@/lib/supabaseServer';
import { contarDiscosPorGenero } from '@/services/catalogService';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';
import { hrefDoGenero } from '@/components/SobreGenero';
import { GENEROS } from '@/utils/generos';
import { compartilhamento } from '@/utils/seo';
import { JsonLd, trilha } from '@/utils/dadosEstruturados';

// Contagens e capas: refeita no máximo a cada 10 minutos.
export const revalidate = 600;

const CAMINHO = '/generos';

export const metadata = {
  title: 'Gêneros',
  alternates: { canonical: CAMINHO },
  ...compartilhamento({
    titulo: 'Gêneros · Freelancer Discos',
    descricao: 'Discos de vinil por gênero: MPB, samba, bossa nova, rock, soul e mais.',
    caminho: CAMINHO,
  }),
};

const CAPAS_POR_GENERO = 3;
const AMOSTRA_CAPAS_RECENTES = 500;
const CONCORRENCIA_CAPAS = 4;

// Uma consulta única de discos recentes com capa cobre quase todos os gêneros sem N+1.
async function capasRecentesPorGenero() {
  const mapa = new Map();
  if (!supabaseServer) return mapa;
  const { data, error } = await supabaseServer
    .from('discos')
    .select('id, capa_url, generos')
    .eq('deletado', false)
    .eq('ativo', true)
    .not('capa_url', 'is', null)
    .not('generos', 'is', null)
    .order('id', { ascending: false })
    .limit(AMOSTRA_CAPAS_RECENTES);
  if (error || !Array.isArray(data)) return mapa;

  for (const item of data) {
    if (!Array.isArray(item.generos)) continue;
    for (const gId of item.generos) {
      const lista = mapa.get(gId) || [];
      if (lista.length < CAPAS_POR_GENERO) {
        lista.push({ id: item.id, capa_url: item.capa_url });
        mapa.set(gId, lista);
      }
    }
  }
  return mapa;
}

// Fallback pontual só para gêneros raros que não completaram 3 capas na amostra recente.
async function capasDoGenero(id) {
  if (!supabaseServer) return [];
  const { data, error } = await supabaseServer
    .from('discos')
    .select('id, capa_url')
    .eq('deletado', false)
    .eq('ativo', true)
    .contains('generos', [id])
    .not('capa_url', 'is', null)
    .order('id', { ascending: false })
    .limit(CAPAS_POR_GENERO);
  return error ? [] : data || [];
}

async function mapComLimite(itens, limite, fn) {
  const resultados = new Array(itens.length);
  let indice = 0;
  async function worker() {
    while (indice < itens.length) {
      const atual = indice++;
      resultados[atual] = await fn(itens[atual], atual);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, worker));
  return resultados;
}

export default async function GenerosPage() {
  const [contagem, mapaCapas] = await Promise.all([
    contarDiscosPorGenero(GENEROS.map((g) => g.id)).catch(() => ({})),
    capasRecentesPorGenero().catch(() => new Map()),
  ]);
  const generos = GENEROS.map((g) => ({ ...g, total: contagem[g.id] || 0 }))
    .filter((g) => g.total > 0)
    .sort((a, b) => b.total - a.total);

  const faltantes = generos.filter((g) => (mapaCapas.get(g.id)?.length || 0) < Math.min(CAPAS_POR_GENERO, g.total));
  if (faltantes.length > 0) {
    const extras = await mapComLimite(faltantes, CONCORRENCIA_CAPAS, (g) => capasDoGenero(g.id));
    faltantes.forEach((g, idx) => {
      if (extras[idx]?.length) mapaCapas.set(g.id, extras[idx]);
    });
  }
  const capas = generos.map((g) => mapaCapas.get(g.id) || []);

  return (
    <div className="pageContainer edGenerosPagina">
      <JsonLd dados={trilha([['Início', '/'], ['Gêneros', CAMINHO]])} />
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Botao href="/" icone aria-label="Voltar para o catálogo">
            <FiArrowLeft size={19} />
          </Botao>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Gêneros</h1>
            <p className="headerSubtitle">Vitrine do estoque</p>
          </div>
        </div>
        <NavDesktopEditorial />
      </header>

      <main id="conteudo">
        {generos.length === 0 ? (
          <p className="edGenerosVazio">Os gêneros dos discos ainda estão sendo organizados.</p>
        ) : (
          <ul className="edGenerosLista">
            {generos.map((g, i) => (
              <li key={g.id}>
                <Link href={hrefDoGenero(g.id)} className="edGeneroItem">
                  <span className="edGeneroItemTexto">
                    <span className="edGeneroItemNome">{g.nome}</span>
                    <span className="edGeneroItemTotal tabularNums">
                      <strong>{g.total.toLocaleString('pt-BR')}</strong> {g.total === 1 ? 'disco' : 'discos'}
                    </span>
                  </span>
                  <span className="edGeneroItemCapas" aria-hidden="true">
                    {capas[i].map((c) => (
                      <img key={c.id} src={c.capa_url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                    ))}
                  </span>
                  <FiChevronRight className="edGeneroItemSeta" size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>

      <BarraEditorial />
    </div>
  );
}
