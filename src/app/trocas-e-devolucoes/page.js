import Link from 'next/link';
import LogoLoja from '@/components/LogoLoja';
import { PiArrowUpRightBold, PiMapPinBold, PiWhatsappLogoBold } from 'react-icons/pi';
import { BarraEditorial, NavDesktopEditorial } from '@/editorial/NavEditorial';
import { compartilhamento } from '@/utils/seo';
import { JsonLd, LOJA, trilha } from '@/utils/dadosEstruturados';

const CAMINHO = '/trocas-e-devolucoes';
const WHATSAPP_TROCA = `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(
  'Olá! Gostaria de solicitar uma troca ou devolução.',
)}`;

export const metadata = {
  title: 'Trocas e devoluções',
  alternates: { canonical: CAMINHO },
  ...compartilhamento({
    titulo: 'Trocas e devoluções · Freelancer Discos',
    descricao:
      'Política de trocas e devoluções da Freelancer Discos: prazo de 7 dias, reembolso, crédito na loja ou troca por outro disco, na loja física ou por envio.',
    caminho: CAMINHO,
  }),
};

export default function TrocasEDevolucoesPage() {
  return (
    <div className="pageContainer">
      <JsonLd dados={trilha([['Início', '/'], ['Trocas e devoluções', CAMINHO]])} />
      <header className="storeHeader">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <Link href="/" className="headerLogoLink" aria-label="Ir para a página inicial">
            <LogoLoja alt="Freelancer Discos" />
          </Link>
          <div style={{ minWidth: 0 }}>
            <h1 className="headerTitle">Trocas e devoluções</h1>
            <p className="headerSubtitle">Política para compras na loja e para todo o Brasil</p>
          </div>
        </div>
        <NavDesktopEditorial />
      </header>

      <main id="conteudo" className="edPolitica">
        <section className="edContatoBloco" aria-labelledby="politica-prazo">
          <h2 id="politica-prazo" className="edContatoRotulo">Prazo</h2>
          <p className="edContatoValor">7 dias corridos</p>
          <p className="edContatoNota">
            O pedido de troca ou devolução pode ser feito em até <strong>7 dias corridos</strong> a partir da data da
            compra (na loja física) ou do recebimento do pedido (compras à distância para Fortaleza e outros estados,
            conforme o Código de Defesa do Consumidor).
          </p>
          <p className="edContatoNota">
            A política vale para discos, CDs, DVDs e fitas VHS novos e usados, desde que devolvidos nas mesmas
            condições em que foram entregues.
          </p>
        </section>

        <section className="edContatoBloco" aria-labelledby="politica-como">
          <h2 id="politica-como" className="edContatoRotulo">Como solicitar</h2>
          <p className="edContatoNota">
            Antes de enviar ou levar o item, fale com a loja pelo WhatsApp informando:
          </p>
          <ul className="edPoliticaLista">
            <li>qual disco (ou item) foi comprado;</li>
            <li>o motivo da troca ou devolução;</li>
            <li>qual opção de devolução você prefere.</li>
          </ul>
          <a href={WHATSAPP_TROCA} target="_blank" rel="noopener noreferrer" className="edContatoLink">
            <PiWhatsappLogoBold size={18} aria-hidden="true" />
            Solicitar pelo WhatsApp ({LOJA.telefoneVisivel})
            <PiArrowUpRightBold size={14} aria-hidden="true" />
          </a>
        </section>

        <section className="edContatoBloco" aria-labelledby="politica-opcoes">
          <h2 id="politica-opcoes" className="edContatoRotulo">Opções para o cliente</h2>
          <p className="edContatoNota">
            Confirmada a devolução do item, você escolhe como prefere resolver:
          </p>
          <ul className="edPoliticaLista">
            <li>
              <strong>Reembolso do valor:</strong> em dinheiro ou Pix, após recebermos e conferirmos o item;
            </li>
            <li>
              <strong>Crédito na loja:</strong> no mesmo valor pago, para escolher outro disco do estoque;
            </li>
            <li>
              <strong>Troca por outro exemplar igual:</strong> quando houver outra unidade disponível em estoque.
            </li>
          </ul>
        </section>

        <section className="edContatoBloco" aria-labelledby="politica-envio">
          <h2 id="politica-envio" className="edContatoRotulo">Como devolver e custos de envio</h2>
          <ul className="edPoliticaLista">
            <li>
              <strong>Na loja física:</strong> você pode trazer o disco diretamente à Freelancer Discos ({LOJA.rua},{' '}
              {LOJA.bairroCidade}), de terça a sábado, das 9h às 17h.
            </li>
            <li>
              <strong>Outros estados / compras à distância:</strong> a devolução é feita pelos Correios ou
              transportadora, com instruções combinadas pelo WhatsApp.
            </li>
            <li>
              <strong>Custo da devolução:</strong> gratuito para o cliente nos casos de arrependimento dentro de 7 dias
              em compras à distância ou de defeito/divergência no item recebido.
            </li>
          </ul>
          <div className="edPoliticaLinks">
            <a href={LOJA.mapa} target="_blank" rel="noopener noreferrer" className="edContatoLink">
              <PiMapPinBold size={18} aria-hidden="true" />
              Ver localização da loja
              <PiArrowUpRightBold size={14} aria-hidden="true" />
            </a>
            <Link href="/contato" className="edContatoLink">
              Página de contato
            </Link>
          </div>
        </section>
      </main>

      <BarraEditorial />
    </div>
  );
}
