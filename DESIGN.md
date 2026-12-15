---
name: Freelancer Discos
description: Vitrine editorial de alto contraste (tema escuro padrão e tema claro opcional) para garimpo de vinil, CDs, DVDs e fitas VHS mapeados por loja e caixa física.
colors:
  carmim-profundo: "#8b1e1e"
  carmim-ativo: "#a32424"
  carmim-ativo-claro: "#731717"
  carmim-texto: "#e64545"
  azul-cobalto: "#1d4ed8"
  verde-floresta: "#15803d"
  verde-whatsapp: "#25d366"
  verde-whatsapp-hover: "#2ee070"
  onix-escuro: "#09090b"
  onix-profundo: "#050506"
  carvao-campo: "#111114"
  carvao-superficie: "#151518"
  carvao-elevado: "#18181c"
  borda-sutil: "#232328"
  borda-estrutural: "#2d2d35"
  borda-foco: "#d4d4d8"
  branco-puro: "#ffffff"
  zinco-texto: "#e4e4e7"
  zinco-secundario: "#a1a1aa"
  zinco-apagado: "#8a8a93"
  papel-claro: "#ecece8"
  papel-hover: "#e5e5e0"
  borda-clara: "#8a8a94"
  borda-clara-estrutural: "#767680"
  tinta-clara-texto: "#141417"
  tinta-clara-secundaria: "#38383f"
  tinta-clara-apagada: "#4a4a52"
  selo-neutro: "#3f3f46"
  selo-etiqueta: "#4c3d63"
  selo-sucesso: "#1f5f3a"
typography:
  display:
    fontFamily: "'Barlow Condensed', system-ui, -apple-system, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "0"
  headline:
    fontFamily: "'Barlow Condensed', system-ui, -apple-system, sans-serif"
    fontSize: "clamp(1.875rem, 3vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0"
  title:
    fontFamily: "'Barlow Condensed', system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  body:
    fontFamily: "'Figtree', system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "'Barlow Condensed', system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.04em"
rounded:
  etiqueta: "2px"
  capa: "4px"
  sm: "4px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.carmim-profundo}"
    textColor: "{colors.branco-puro}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.carmim-ativo}"
    textColor: "{colors.branco-puro}"
  button-secondary:
    backgroundColor: "{colors.onix-escuro}"
    textColor: "{colors.branco-puro}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-whatsapp:
    backgroundColor: "{colors.verde-whatsapp}"
    textColor: "{colors.onix-profundo}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "52px"
  input-search:
    backgroundColor: "{colors.carvao-campo}"
    textColor: "{colors.branco-puro}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 42px 0 38px"
    height: "44px"
  chip-active:
    backgroundColor: "{colors.carmim-profundo}"
    textColor: "{colors.branco-puro}"
    rounded: "{rounded.pill}"
    padding: "0 8px 0 12px"
    height: "32px"
  card-disco:
    backgroundColor: "{colors.carvao-superficie}"
    textColor: "{colors.zinco-texto}"
    rounded: "{rounded.lg}"
    padding: "8px"
  card-disco-hover:
    backgroundColor: "{colors.carvao-elevado}"
---

# Design System: Freelancer Discos

## Overview

**Creative North Star: "A Bancada do Garimpo"**

O sistema visual da Freelancer Discos traduz a experiência física de garimpar caixas de discos para uma vitrine editorial de alto contraste — escura por padrão, com alternância persistente para tema claro em papel neutro (`#f5f5f4`). Nos dois temas, a interface recua em superfícies sólidas para que a arte das capas, o preço e a localização física do exemplar (loja e caixa numerada) conduzam a atenção sem competição.

A linguagem combina sinalização física de loja — títulos em caixa alta condensada, traços curtos de cor por loja e números alinhados em coluna — com controles utilitários de toque generoso. A prioridade central é a **hierarquização intencional**: nem tudo precisa compartilhar a mesma cor, borda ou tamanho, desde que cada diferença visual traduza um nível real de importância na tela. O sistema rejeita expressamente superfícies translúcidas ou efeitos de vidro fosco, assim como a estética ruidosa de marketplace genérico.

**Key Characteristics:**
- Hierarquia visual intencional: cor, borda e escala variam conforme o papel de cada elemento, nunca por uniformidade mecânica.
- Superfícies 100% sólidas e opacas sobre fundo escuro contínuo, sem `backdrop-filter` nem fundos semitransparentes.
- Sinalização editorial em caixa alta condensada para caixas, prateleiras, lojas e valores numéricos.
- Codificação cromática disciplinada que separa ação principal, lojas físicas e fechamento no WhatsApp.
- Geometria concêntrica entre painel do disco (12px), espaçamento interno (8px) e capa quase quadrada (4px).
- Controles utilitários, firmes e táteis com alvos mínimos de 44px para uso confortável no celular e no computador.

## Colors

Paleta de alto contraste com tema escuro padrão (`:root`) e tema claro opcional (`:root[data-theme='light']`), mantendo sempre um único destaque carmim para a marca e cores dedicadas exclusivamente à sinalização das lojas físicas e ao envio pelo WhatsApp.

### Primary
- **Carmim Profundo** (`#8b1e1e`): Ação principal da vitrine, faixa de serviço no topo, botões primários, abas/filtros ativos, seleção de texto, traço editorial de seção e sinalização da Loja 1. No tema claro, atua também como cor de texto/links de destaque (contraste 7,9:1) e anel de foco.
- **Carmim Ativo** (`#a32424` no escuro; `#731717` no claro): Estado de hover dos botões primários e da ação da sacola no cabeçalho desktop.
- **Carmim Texto** (`#e64545` no escuro; `#8b1e1e` no claro): Variante de vermelho calibrada para texto, contadores em destaque e links (contraste mínimo 5,0:1 no escuro e 7,9:1 no claro).

### Secondary
- **Azul Cobalto** (`#1d4ed8`): Sinalização exclusiva da Loja 2 (pontos de localização, traços sob o nome da loja e identificadores de caixa).
- **Verde Floresta** (`#15803d`): Sinalização exclusiva do Anexo quando exibido na localização de itens.

### Tertiary
- **Verde WhatsApp** (`#25d366`, hover `#2ee070`): Reservado exclusivamente ao botão de envio do pedido para o WhatsApp da loja, com texto em Ônix Profundo para máximo contraste.
- **Roxo Etiqueta** (`#4c3d63`) e **Verde Selo** (`#1f5f3a`): Etiquetas compactas sobre capas ou metadados de estado/sucesso.

### Neutral
- **Tema escuro (`:root`):** Ônix Escuro (`#09090b`) no fundo da página, Ônix Profundo (`#050506`) em sobreposições, Carvão de Campo (`#111114`) em inputs, Carvão de Superfície (`#151518`) em cards e Carvão Elevado (`#18181c`) em hover/modais; bordas `#232328` / `#2d2d35` / `#d4d4d8` (foco); textos `#ffffff` / `#e4e4e7` / `#a1a1aa` / `#8a8a93`.
- **Tema claro (`:root[data-theme='light']`):** "Moldura de Vinil" — cabeçalho, barra mobile e rodapé em Ônix Escuro (`#09090b`, preservando `public/logo.png`) com sombra arquitetônica (`--shadow-chrome-top` / `--shadow-chrome-bottom`), enquadrando miolo em Papel Pedra (`#ecece8`), Branco Puro (`#ffffff`) em cards/inputs/modais/lateral de filtros com elevação sutil (`--shadow-card` / `--shadow-painel` / `--shadow-controle`), Papel Hover (`#e5e5e0`) no hover, capas vazias em vinil preto (`#18181b`) e Sacola em 3 camadas (`#09090b` → `#ffffff` → `#ecece8`); bordas `#8a8a94` / `#767680` / `#8b1e1e` (foco); textos `#09090b` / `#141417` / `#38383f` / `#4a4a52`.

### Named Rules
**The Solid Surface Rule.** Nenhuma superfície do sistema usa `backdrop-filter` nem `background`/`background-color` com `rgba()` ou `hsla()`. Toda camada é opaca e construída por contraste tonal sólido (regra auditada automaticamente nos testes).

**The Store Signal Rule.** Carmim Profundo, Azul Cobalto e Verde Floresta têm significado espacial fixo (Loja 1, Loja 2 e Anexo). Não reutilize Azul Cobalto ou Verde Floresta em elementos decorativos ou ações genéricas.

## Typography

**Display Font:** `Barlow Condensed` (pesos 600 e 700, fallback `system-ui, -apple-system, sans-serif`)
**Body Font:** `Figtree` (pesos 400 a 800, fallback `system-ui, -apple-system, sans-serif`)

**Character:** O contraste entre a condensada firme em caixa alta (`Barlow Condensed`) e a geométrica limpa de leitura (`Figtree`) replica a relação entre divisórias impressas de caixa de vinil e fichas catalográficas fáceis de escanear.

### Hierarchy
- **Display** (`Barlow Condensed`, 700, 40px no celular até 68px no computador, line-height 0.95, caixa alta): Abertura da vitrine com o total de discos em estoque.
- **Headline** (`Barlow Condensed`, 700, 30px a 44px, line-height 0.95–1.0, caixa alta): Nomes de loja, números de caixa e títulos de prateleira.
- **Title** (`Barlow Condensed`, 700, 20px a 26px, line-height 1.05, tracking `-0.025em`): Títulos de página, cabeçalhos de detalhe do disco e identificadores de localização em destaque.
- **Body** (`Figtree`, 400–600, 14px a 16px, line-height 1.25–1.5, máximo ~52ch em textos introdutórios): Títulos de álbum nos cards (até 2 linhas), nomes de artista, descrições e textos de políticas/contato.
- **Label** (`Barlow Condensed` 600–700 ou `Figtree` 600, 12px a 16px, tracking `0.02em`–`0.04em`, caixa alta em sinalização): Preços (`18px`), localização de caixa (`16px`), barra inferior móvel (`12px`–`14px`), selos sobre capas (`12px`) e botões de filtro.

### Named Rules
**The Condensed Wayfinding Rule.** `Barlow Condensed` em caixa alta é reservada para sinalização estrutural (lojas, caixas, prateleiras, preços, navegação inferior e abertura). Nomes de artistas, metadados longos e textos corridos ficam sempre em `Figtree` em grafia normal.

**The Tabular Counter Rule.** Contadores de estoque, preços, horários e números de telefone usam `font-variant-numeric: tabular-nums` para evitar saltos horizontais e facilitar a leitura em grade.

## Layout

O layout usa container centralizado de até `1200px` com padding horizontal de `16px` no celular e `20px 24px` acima de `769px`, sempre reservando folga inferior para a barra fixa de `64px` no celular (somada à área segura `safe-area-inset-bottom`).

- **Abertura e prateleiras:** A abertura é **aberta diretamente no fundo da página** (sem card cinza ao redor): no computador (`≥1024px`), divide a largura em texto à esquerda (`74px` display com contador em `--accent-texto` e link neutro em `Figtree` abaixo) e pilha de capas à direita (`minmax(0, 1fr) minmax(0, 560px)`, proporção `580/430`, padding `36px 0 44px`, divisória inferior `1px`), seguida de prateleiras em grade de 6 colunas. No celular, mantém o arranjo lado a lado (`minmax(0, 1fr) 44%`, padding `26px 0 30px`, número `44px` sobre título `28px` e link limpo em 2 linhas), com prateleiras em trilhos horizontais com `scroll-snap` (`160px` por card).
- **Catálogo completo:** No computador (`≥1024px`), opera em grade assimétrica de 2 colunas com barra lateral fixa de filtros (`240px`) e grade fluida de discos (`repeat(auto-fill, minmax(165px, 1fr))`, gap `12px`–`16px`). No celular, os filtros recolhem em painel/gaveta acionado por botão, com chips removíveis para filtros ativos.
- **Ritmo espacial:** Escala baseada em múltiplos de 4px (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`), com `28px` entre grupos de caixa e `32px`–`48px` entre prateleiras.

### Named Rules
**The Purposeful Hierarchy Rule.** Nem todo elemento precisa ter a mesma cor, borda ou tamanho; variação de peso, contorno e escala é intencional para guiar o olhar, mas toda diferença visual precisa corresponder a um nível real de prioridade na tarefa.

## Elevation & Depth

O sistema é plano por padrão: a hierarquia nasce de camadas tonais sólidas (`#09090b` → `#111114` → `#151518` → `#18181c`) separadas por bordas finas de 1px (`#232328` e `#2d2d35`). Sombras existem apenas como recurso estrutural discreto para descolar camadas flutuantes sobre o conteúdo (modais, gaveta da sacola, botões flutuantes e a pilha de capas em destaque).

### Shadow Vocabulary
- **Elevação média** (`--shadow-md`: `0 4px 12px rgba(0, 0, 0, 0.5)` no escuro / `0 4px 14px rgba(9, 9, 11, 0.14)` no claro): Avisos flutuantes e pequenos elementos sobrepostos.
- **Capas da pilha** (`--shadow-capa` / `--shadow-capa-destaque`): Profundidade tátil sob as capas soltas na abertura, calibrada para escuro e claro.
- **Gavetas e modais** (`--shadow-drawer`, `--shadow-drawer-side`, `--shadow-modal`): Camadas elevadas da sacola e detalhe do disco.

### Named Rules
**The Flat-By-Default Rule.** Cards, campos e barras em repouso nunca usam sombra para parecer "elevados". A separação visual no plano da página é resolvida por contraste de superfície sólida e borda de 1px.

## Shapes

A geometria segue uma progressão estrita de raios ligada à posição na pilha visual: quanto mais próxima do objeto físico (a capa de papelão do vinil), mais reta; quanto mais acima na camada de interface (gavetas e janelas), mais arredondada.

- **Etiquetas sobre capa** (`2px`): Quase retangulares, lembrando etiquetas adesivas coladas no plástico do disco.
- **Capas e controles internos** (`4px`): Preserva o formato quadrado característico da capa de vinil e de microbotões aninhados.
- **Controles padrão** (`8px`): Botões, abas de mídia, campos de busca e links de navegação desktop.
- **Painéis e cards** (`12px`): Cards de disco e blocos de conteúdo na página.
- **Gavetas e modais** (`16px`): Camadas que se sobrepõem à página inteira.
- **Contadores e chips removíveis** (`999px`): Pílulas compactas para contagem da sacola e filtros ativos.

### Named Rules
**The Concentric Sleeve Rule.** Todo card de disco usa raio externo de `12px` com `8px` de padding interno para que a capa quadrada interna tenha exatamente `4px` de raio (`12 - 8 = 4`), mantendo cantos perfeitamente concêntricos.

## Components

Controles utilitários, firmes e táteis — alvos de toque generosos (`44px`), bordas definidas, cantos concêntricos e zero ornamento desnecessário.

### Buttons
- **Shape:** Retângulo firme com cantos moderados (`8px`), altura mínima de `44px` (`36px` no compacto, `52px` no grande) e transição seca de `0.15s ease`.
- **Primary:** Fundo Carmim Profundo (`#8b1e1e`) com texto Branco Puro (`#ffffff`), padding horizontal `16px`. Hover escurece/ilumina para Carmim Ativo (`#a32424`).
- **Secondary / Ghost:** Fundo transparente com borda estrutural (`#2d2d35`) e texto branco; hover em `#1f1f24`. Variante terciária sem borda e texto cinza secundário (`#a1a1aa`).
- **WhatsApp Action:** Fundo Verde WhatsApp (`#25d366`), texto em Ônix Profundo (`#050506`), tipografia `Barlow Condensed` 700 em caixa alta (`18px`), altura `52px`.
- **Focus:** Anel sólido de `2px` em `#d4d4d8` com `outline-offset: 2px` em todos os controles interativos.

### Chips
- **Style:** Pílula completa (`999px`) de `32px` de altura mínima com padding `0 8px 0 12px` para filtros ativos removíveis no celular.
- **State:** Ativo em Carmim Profundo com texto branco em negrito; ação "Limpar" ao lado em estilo terciário sublinhado.

### Cards / Containers
- **Corner Style:** `12px` externo com capa interna de `4px` (concêntrico).
- **Background:** Carvão de Superfície (`#151518`), passando para Carvão Elevado (`#18181c`) no hover em dispositivos com ponteiro fino.
- **Shadow Strategy:** Plano em repouso (sem sombra), seguindo a regra Flat-By-Default.
- **Border:** `1px solid #2d2d35` no contorno e divisória interna de `1px solid #232328` acima da faixa de preço/ação.
- **Internal Padding:** `8px` uniforme com `12px` de espaçamento vertical entre capa, metadados e rodapé de ação.

### Inputs / Fields
- **Style:** Fundo Carvão de Campo (`#111114`), borda `1px solid #2d2d35`, raio `8px`, altura `44px` e fonte `16px` no campo de busca (evitando zoom automático no iOS).
- **Focus:** Anel de foco de `2px` em `#d4d4d8`; seletores com filtro ativo ganham borda ou fundo Carmim Profundo.
- **Clear Action:** Botão interno quadrado de `32px` (`4px` de raio) com pseudo-área expandida para atingir `44px` de toque.

### Navigation
- **Faixa de Serviço (topo):** Barra sólida em Carmim Profundo (`min-height: 36px`) com endereço, horário/status de abertura e link rápido em todas as páginas.
- **Cabeçalho Desktop (`≥769px`):** Logo à esquerda, links em botões sólidos de `Carvão de Superfície` (`8px` de raio) e botão da Sacola em Carmim Profundo com contador em pílula branca.
- **Barra Inferior Mobile (`<1024px`):** Fixa na base em Ônix Escuro (`64px` + `safe-area-inset-bottom`), grade de 5 colunas com rótulos em `Barlow Condensed` caixa alta e indicador superior de `3px` em Carmim Profundo no item ativo.

### Cabeçalho de Caixa Física (Signature Component)
- **Style:** Linha de base com borda estrutural (`1px solid #2d2d35`), número da caixa em `Barlow Condensed` 700 caixa alta (`30px`–`36px`) sublinhado por um traço sólido de `3px` na cor da loja (`#8b1e1e` na Loja 1, `#1d4ed8` na Loja 2), ponto colorido de `8px` indicando a loja e atalho à direita com área de toque de `44px`.

## Do's and Don'ts

### Do:
- **Do** diferenciar cor, borda e tamanho conforme o papel e a prioridade do elemento, mantendo uma hierarquia legível em vez de nivelar tudo no mesmo peso visual.
- **Do** manter todas as superfícies opacas usando exclusivamente os tokens de `:root`, preservando contraste alto para leitura de títulos, preços e caixas.
- **Do** preservar a geometria concêntrica (`12px` no card, `8px` de padding, `4px` na capa) e o alvo mínimo de toque de `44px` em botões, links de navegação e atalhos.
- **Do** usar `Barlow Condensed` em caixa alta e `tabular-nums` para sinalização de caixas, lojas, preços e contadores, deixando artistas e textos corridos em `Figtree`.
- **Do** reservar o traço/ponto azul (`#1d4ed8`) para a Loja 2, verde (`#15803d`) para o Anexo e verde WhatsApp (`#25d366`) exclusivamente para o envio de pedido.

### Don't:
- **Don't** usar `backdrop-filter`, glassmorphism ou `background`/`background-color` com `rgba()` ou `hsla()` em superfícies (quebra a identidade editorial e a auditoria de estilos).
- **Don't** adicionar sombras difusas em cards de catálogo em repouso ou bordas/selos promocionais ruidosos típicos de marketplace genérico.
- **Don't** usar `#8b1e1e` para texto corrido sobre fundo escuro — use sempre `#e64545` para links/texto em vermelho com contraste acessível.
- **Don't** aplicar `font-size` menor que `16px` em campos de texto de busca no celular (dispara zoom indesejado no Safari iOS).
