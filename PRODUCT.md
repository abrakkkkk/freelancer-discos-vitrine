# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dois públicos com igual peso:

- **Garimpeiros e colecionadores de Fortaleza (CE):** consultam o estoque atualizado antes de visitar a loja física no Centro ou montam a sacola para combinar retirada.
- **Compradores de outros estados (todo o Brasil):** descobrem títulos pelo Google, Instagram ou links compartilhados, conferem disponibilidade e preço, montam a sacola e fecham a compra com envio pelos Correios ou transportadora.

## Product Purpose

Espelhar online o estoque real da Freelancer Discos (discos de vinil, CDs, DVDs e fitas VHS, novos e usados) para que o cliente garimpe títulos, localize em qual loja e caixa física cada item está, monte uma sacola validada contra o estoque e envie o pedido diretamente pelo WhatsApp da loja.

Sucesso significa o cliente encontrar o disco desejado (por busca, gênero, prateleira de novidades/importados ou navegando pelas caixas) e concluir o envio da sacola ou visita à loja sem atrito ou divergência de estoque.

## Positioning

Estoque físico real mapeado até a caixa numerada entre a Loja 1 e a Loja 2 — funcionando como espelho fiel do garimpo presencial na loja, sem disfarce de marketplace genérico.

## Operating Context

- **Loja física:** Rua Dr. João Moreira, 485 (próximo à Estação das Artes), Centro, Fortaleza - CE, CEP 60030-000. Loja 1, Loja 2 e o Anexo ficam lado a lado no mesmo endereço.
- **Horário de atendimento presencial:** terça a sábado, 9h às 17h (fechada domingo e segunda).
- **Fluxo de pedido:** não há checkout com pagamento online na vitrine; o cliente monta a sacola (com validação contra o estoque) e envia o pedido pelo WhatsApp `(85) 98881-7621` para confirmar estado, pagamento (dinheiro/Pix/etc. combinado no atendimento) e retirada ou envio para todo o Brasil.
- **Pós-venda:** política de trocas e devoluções de 7 dias corridos (reembolso em dinheiro/Pix, crédito na loja ou troca por outro exemplar igual), válida na loja física e em compras à distância.
- **Canais integrados:** vitrine (`https://freelancerdiscos.com.br`), WhatsApp (`(85) 98881-7621`), Instagram (`@freelancer_discosalex`) e Google Maps / Perfil da Empresa (telefone de cadastro `+55 85 98787-9214`).

## Capabilities and Constraints

- **Mídias e organização:** discos de vinil, CDs, DVDs e fitas VHS; navegação por catálogo completo com busca e filtros, prateleiras editoriais (`Chegaram agora`, `Em destaque`, `Importados`), páginas de gênero (`/generos/[genero]`), páginas por loja e caixa física (`/lojas/[loja]/[caixa]`), página individual do item (`/disco/[categoria]/[id]`) e compartilhamento de sacola (`/compartilhar`).
- **Fechamento exclusivamente via WhatsApp:** não implementar fluxo de pagamento ou checkout online integrado sem decisão explícita futura.
- **Canônicas e estoque em tempo real:** o estoque vive no Supabase (acesso restrito ao servidor, nunca no cliente), é servido com ISR e revalidado via `POST /api/revalidar`; cada caixa tem URL canônica única (`hrefDaCaixa` / `chaveCaixa`).
- **Terminologia de domínio (pt-BR):** usar *vitrine*, *sacola*, *garimpo*, *caixa*, *Loja 1*, *Loja 2*, *Anexo*; evitar jargão de e-commerce automatizado (ex.: "carrinho com checkout instantâneo").

## Brand Commitments

- **Nome:** Freelancer Discos.
- **Idioma e tom:** português do Brasil (pt-BR), direto, sem artifício comercial ou promessas infladas.
- **Ativos reais da marca:** `public/logo.png`, `public/logo-claro.png`, `public/logo.jpg`, `public/og.png` e capas reais dos discos no catálogo.

## Evidence on Hand

- Catálogo real sincronizado via Supabase (títulos, artistas, preços, gêneros, faixas, capas e localização por loja/caixa).
- Páginas factuais publicadas: `/contato` (endereço, mapa, horários, WhatsApp, Instagram) e `/trocas-e-devolucoes` (política completa de 7 dias).
- **Ausências que não devem ser fabricadas:** não existem depoimentos de clientes, avaliações/estrelas, selos de premiação ou números de vendas inventados no repositório.

## Product Principles

1. **Espelho fiel da loja física:** a organização por Loja 1, Loja 2 e caixas numeradas é parte central do produto, não metadado secundário.
2. **Garimpo rápido para quem sabe o que quer e para quem passeia:** atender tanto a busca direta por artista/título quanto a exploração por caixas, gêneros e prateleiras.
3. **Transparência até o WhatsApp:** mostrar disponibilidade real, preço e localização antes de levar o cliente à conversa humana, evitando promessas de checkout automático.
4. **Igualdade entre local e nacional:** deixar claro tanto o caminho de visita/retirada em Fortaleza quanto o envio para todo o Brasil e a garantia de troca em 7 dias.
