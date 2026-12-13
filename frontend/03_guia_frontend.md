# LTDIA Hub v4.11 — Guia do Frontend (complemento ao `ltdia_hub_guia_fonte.md`)

Este pacote resume o frontend **real** do LTDIA Hub para recriar a interface num tutorial HTML autocontido.

| Ficheiro | Conteúdo | Como usar |
| :--- | :--- | :--- |
| `01_design_system.css` | Tokens e os 9 temas (cópia 1:1 de `tokens.css`) + CSS dos componentes, com os valores **finais** já fundidos a partir das ~7.700 linhas de `style.css` | Copiar diretamente para o `<style>` do tutorial |
| `02_estrutura_ecras.html` | Marcação real (classes e hierarquia de `index.html`, `material.html`, `simulador.html` e dos templates JS) com dados de exemplo e o sprite real de 57 ícones SVG. Contém 8 ecrãs: 1 Perfis · 2 Hub · 3a MAT·PowerPoint · 3b MAT·Exame · 3c **F.A.D·PowerPoint** · 4 **dentro de um PPT de F.A.D** · 3d **F.A.D·Exame + Testes** · 5 **dentro do Simulador Final de F.A.D** | Abrir no browser ao lado do `01`; copiar blocos |
| `03_guia_frontend.md` | Este ficheiro: regras visuais, estados, animações, mobile e correções ao guia-fonte | Ler primeiro |

> **Prioridade em caso de conflito:** `01`/`02` (código real) > capturas de ecrã > `ltdia_hub_guia_fonte.md`. Ver a secção 8 (correções).

---

## 1. Linguagem visual em 6 regras

1. **Superfícies em camadas, sem branco puro.** `--bg-page` (fundo) → `--bg-surface` (cartões) → `--bg-surface-alt` (pílulas, botões ghost) → `--bg-hover`. As bordas de 1px usam `--border-color`; nos estados de hover/tracejado usa-se `--border-strong`.
2. **Uma única cor de destaque (`--accent`)** para a ação principal (**Abrir**, **Continuar**, **Entrar**), o separador ativo da sidebar e o foco. As variantes `--accent-hover`, `--accent-text` e `--accent-soft` são derivadas com `color-mix`. O texto sobre o destaque usa sempre `--on-accent`.
3. **Cada cadeira tem a sua cor (`--course-color`)**, aplicada só como apontamento:
   - faixa de 4px no topo do cartão;
   - gradiente de 16% no fundo do cartão;
   - sigla tingida;
   - borda esquerda de 4px no cartão da sidebar;
   - brilho radial suave no topo e no fundo da sidebar;
   - ponto e faixa de 2px na timeline.

   Nunca se usa em blocos sólidos grandes.
4. **Cores semânticas fixas:**
   - estrela/fixado = amarelo (`--star-color`);
   - visto = verde (`--success`);
   - útil = destaque;
   - exame = laranja (`--warning`), também na barra lateral de 3px da linha;
   - PDF = vermelho;
   - PPTX = laranja;
   - Word = azul;
   - Link = roxo;
   - Pódio = dourado (`#fde047` sobre `rgba(250,204,21,.11)`).
5. **Tipografia Inter Variable** com pesos intermédios (550/650/750/800) e `letter-spacing` negativo nos títulos:
   - h1 do ecrã: 1.55rem/750 → `.view-title`;
   - h1 do hub/perfis: `clamp(1.7rem, 4.5vw, 2.75rem)`/750;
   - siglas: 2.1rem/800;
   - meta: 0.78rem `--text-muted`;
   - micro-rótulos: 0.72rem.

   Os números usam `font-variant-numeric: tabular-nums`.
6. **Formas:** cantos de 8, 12, 16 e 20px. Pílulas (`999px`) para badges, contadores, a versão e o botão do Chat. Avatares **sempre quadrados arredondados**. Ações sem destaque são tracejadas: criar perfil, cadeira vazia, dropzone e seta do 2.º semestre.

---

## 2. Ecrã 1 — Perfis (`#auth-gate`) · captura 1

- Fundo `--bg-page` com 2 gradientes radiais no topo (`--glow-1` roxo à esquerda, `--glow-2` ciano à direita). Tudo centrado vertical e horizontalmente.
- **Marca:** logo de 48px. É um quadrado com gradiente `#6d28d9 → #2563eb → #0891b2` e um "L" branco ligado a um nó ciano `#a5f3fc` (SVG no `02`). Ao lado, "LTDIA Hub" (1.2rem/800) e, por baixo, "ISCTE-Sintra · `v4.11`" (o `v4.11` é um chip monoespaçado em pílula).
- **"Quem está a estudar?"**, seguido de uma grelha flex centrada com espaçamento `1.75rem 1.5rem`:
  - Cada cartão tem 132px de largura e um avatar de 128×128 com raio de 16px. A foto vem com contorno de 2px na cor do perfil; o emoji vem sobre fundo dessa cor.
  - O nome fica por baixo, a 0.95rem/600 em `--text-muted`.
  - Último cartão: **"+ Criar Perfil"**, com borda tracejada e "+" fino.
- **Hover num perfil:** o avatar sobe 5px e cresce 3%, ganha borda `--text-primary` e `--shadow-md`, e o nome passa a `--text-primary`.
- **Login:** a grelha é substituída por um `.gate-card` (420px, raio 20px) com avatar de 92px, campo "Perfil" readonly, "Palavra-passe" e os botões **Entrar** (primário) e **Voltar** (outline), ambos a largura total.
- **Criar Perfil:** `.gate-card-wide` com pré-visualização ao vivo do avatar, paleta de cores mais um seletor livre, grelha de emojis, campo para colar emoji, **Carregar foto**, nome (gera um `@identificador`) e palavra-passe com confirmação.

## 3. Ecrã 2 — Hub (`#hub-screen`) · captura 2

- **Topbar** (da esquerda para a direita): logo de 36px, "LTDIA Hub" e o chip `v4.11`. Depois, à direita:
  - 🔍 pesquisa (icon-btn 36px) e 🔔 Novidades, com ponto vermelho de contagem;
  - **🏆 Pódio** (botão dourado);
  - separador vertical de 1px;
  - ☀ tema e ⚙ preferências;
  - **⬇ Instalar App** (com tom do destaque);
  - chip de perfil: avatar de 36px, nome, **Editar** e **Trocar perfil** (ghost, xs).
- **"O que vais estudar hoje?"** centrado, com 2.75rem de espaço vertical entre blocos.
- **Cartões de cadeira** (210px, quadrados, raio 20px):
  - por dentro: faixa colorida de 4px no topo, sigla grande tingida, contagem ("12 sim. · 16 mat.") em 0.75rem muted e uma marca de água SVG a 8.5% de opacidade, rodada −6°, no canto inferior direito ({ } para PROG, gráfico para FAD, Σ para MAT, organograma para TOT, máscaras para APTT);
  - por baixo do cartão: o nome completo em 0.95rem/600.
  - **Hover:** sobe 6px e cresce 2.5%, a borda passa à cor da cadeira e aparece uma sombra colorida `0 18px 38px -12px`.
  - **Cadeira vazia:** borda tracejada, sem faixa, sigla apagada (55%) e pílula **"+ Contribuir"**.
- **Seta "›" tracejada** (36×54px) à direita da grelha: troca para o **2.º Semestre**. Os cartões saem e entram com deslize horizontal de 22px; os do 2.º semestre estão bloqueados, com a tag "2.º Sem.".
- **Timeline "PRÓXIMAS AVALIAÇÕES":**
  - cabeçalho em maiúsculas com tracking, a 0.78rem; à direita, "Próxima: **MAT** em 7 dias";
  - linha horizontal de 2px que esbate nas pontas, com pontos de 12px na cor da cadeira (o próximo tem 14px e um anel extra);
  - por baixo, cartões com data/hora em tabular, pílula "em 7d" e "**MAT** Teste 3".
  - Estados da pílula: próximo = destaque; menos de 7 dias = `.is-soon` (laranja); hoje = `.is-today` (vermelho).
- **Botão "💬 Chat"** fixo no canto inferior direito: pílula de 40px com borda do destaque e sombra.

## 4. Ecrã 3 — Cadeira (`#app-shell`) · capturas 3 e 4

### Sidebar (264px fixa à esquerda; recolhe para um carril de 84px)
1. Cabeçalho com logo, "LTDIA Hub" e `v4.11`.
2. **Cartão de perfil** (fundo `--bg-page`, raio 12px): avatar de 36px, nome a 0.88rem, `@handle` muted e a grelha `Editar | Trocar perfil` (proporção 1 : 1.35).
3. **Cartão da cadeira ativa:** fundo tingido a 11%, borda a 45% e uma barra esquerda de 4px na cor da cadeira, com "MAT" (1.15rem/800) e "Matemática Aplicada". Por baixo, o botão **← Trocar cadeira** a largura total.
4. **🔍 Pesquisar**, com `kbd` "Ctrl+K" alinhado à direita.
5. **4 separadores** (40px): ícone, texto e contador em pílula. O ativo tem fundo `--accent-soft`, texto `--accent-text` e contador sólido no destaque.
6. **Rodapé** (separado por uma borda no topo):
   - [☀ Modo Claro] [⚙];
   - [⬇] [⬆] (exportar e importar; no desktop só ícone);
   - [Instalar App];
   - [🏆 Pódio].
7. **Botão "‹" de recolha** (20×38px) a meio da borda direita.

### Área principal (máx. 1100px, centrada, espaçamento de 1.15rem)
- Título da secção, com o subtítulo "MAT · Matemática Aplicada" em muted.
- **Só nos testes e no exame:** banner **"Continuar último simulador"**, com gradiente do destaque da esquerda para a direita. Tem um ícone 🕐 de 40px num quadrado sólido do destaque, o rótulo "Continuar último simulador" a 0.72rem no destaque, o título a negrito, a meta "Exame · Por iniciar", o botão **Continuar →** e um ✕.
- **Só nos testes e no exame:** 3 cartões KPI: **Tentativas**, **Média** (% e /20) e **Fixados** (n.º e ★ amarela).
- **Dropzone** compacta: borda de 2px tracejada `--border-strong`, fundo `--bg-page`, ícone de pasta ou upload no destaque, título a 0.88rem/700 e subtítulo muted. Durante um arrastamento, a borda passa a sólida no destaque, o fundo fica `--accent-soft` e o bloco cresce 1%.
- Botão **"+ Adicionar Link (Google Docs, Drive, Web)"** (outline, sm).
- **Barra de controlos:**
  - pesquisa com ícone (flex 260px);
  - nos simuladores, `select` "Ordenar: Padrão (Estudo)";
  - **⇅ Mais recente**;
  - **★ Fixados**: toggle que, quando ativo, fica amarelo com fundo `--warning-soft`;
  - nos materiais, mais **Por ver** e **👍 Mais úteis**.
- **Acordeões** (`details`, raio 16px, `--shadow-sm`): chevron que roda 90° ao abrir, nome do grupo a 1rem/700, unidades opcionais em muted e contagem à direita ("22 ficheiros"). As linhas são separadas por 1px.
  - **Linha de material:** ★, badge de tipo, título a 0.93rem/650 e meta ("42,5 KB · 11/12/2026 · por Inês"). À direita: **Abrir** (primário sm), ✓ visto, 👍 contador, 💬 enviar no chat, 🔗 copiar link e ⬇ descarregar (ou ↗ nos links). Os botões são quadrados de 32px.
  - **Linha de simulador:** em grelha `★ | conteúdo | progresso | ações`. O progresso é o estado "Por iniciar" ou "Melhor: 85%" com uma barra de 6px. As tentativas de exame têm uma barra lateral laranja de 3px.
  - Autor ou moderador: aparecem ainda **Editar** e **Apagar** (outline vermelho).
  - Qualquer linha pode ser **arrastada para o Chat**.

## 5. Flutuantes

- **Chat:** janela ancorada em baixo à direita, com cantos superiores de 16px.
  - Tamanhos: 355×460 normal, 440×580 expandida e 255×44 minimizada (só o cabeçalho).
  - Animação de entrada `chat-pop-in`: sobe 16px e cresce de 0.95 para 1.
  - Ao arrastar um recurso, o botão e a janela ganham um anel de 3px em `--accent-soft`.
- **Toast:** no canto inferior direito, com borda esquerda de 4px no destaque e entrada a subir 12px.
- **Modais:** fundo `rgba(4,6,14,.66)` com `blur(3px)`, cartão de 480px com raio 20px e entrada a subir 12px.
- **Popover de Novidades:** desce 8px ao abrir.
- **Splash de arranque:** logo de 64px a pulsar, "LTDIA Hub" e uma barra de 140px com um segmento do destaque que desliza em ciclo.

## 5b. Duas cadeiras, o mesmo shell (MAT e F.A.D)

O tutorial **não se deve focar só em MAT**. O ecrã da cadeira é igual para todas; só mudam três coisas:

1. **`--course-color`** na sidebar e no cartão da cadeira (MAT `#dc2626`, F.A.D `#ca92ff`). Isto muda o brilho radial da sidebar, a barra de 4px e a sigla tingida.
2. **Os dados:** contadores das 4 secções, grupos (acordeões) e linhas.
3. **O tipo de conteúdo:** MAT tem sobretudo PDFs de slides e um Guia de Estudo; F.A.D tem PPTX e PDFs por módulo e muitos simuladores de diagnóstico.

**Dados reais de F.A.D** (`data/fad.json`; na interface usar nomes de autor genéricos):

| Secção / grupo | Tipo | Título | Perguntas | Unidades |
| :--- | :--- | :--- | :--- | :--- |
| Exame · Exame | Exame | Simulador Final – F.A.D (45 de 135) | 45 | Aulas 1 a 11 |
| Testes · Teste 1 | Treino | Treino extra de Análise de Dados | 18 | todos os capítulos |
| Testes · Teste 1 | Treino | Diagnóstico CRISP-DM — Módulo 2 | 12 | modulo2 |
| Testes · Teste 1 | Treino | Diagnóstico Modulo 1 — Análise de Dados | 12 | Modulo 1 |
| Testes · Teste 1 | Treino | Diagnóstico Módulo 3 — Estatística Descritiva & Outliers | 15 | modulo3 |
| Testes · Teste 1 | Treino | Diagnóstico Módulo 4 — Probabilidades & Excel | 12 | modulo4 |
| Testes · Teste 1 | Treino | Diagnóstico Módulo 5 — Correlação & Regressão Linear | 12 | modulo5 |
| Testes · Teste 1 | Treino | Diagnóstico Excel: modulo 6 — Análise de Dados | 16 | modulo6 |
| Testes · Teste Moodle | Banco Oficial | Simulador Oficial – Teste Exemplo F.A.D | 30 | — |

Os **PowerPoints de F.A.D** no `02` (por exemplo "Módulo 5 — Correlação & Regressão Linear") são exemplos plausíveis alinhados com estes módulos. Os ficheiros reais estão no Supabase e não estão no repositório.

Para mostrar progresso, as linhas de simulador têm três estados: "Por iniciar", "Melhor: 92% · 18,4/20" com barra verde, ou "Melhor: 63%" com barra laranja.

## 5c. Visualizadores por dentro (`material.html` e `simulador.html`)

Ambos ocupam o ecrã inteiro e têm uma **barra fina de 48px** em `--bg-surface` (`#000` em AMOLED). Os botões da barra têm 32px, fundo `--bg-surface-alt` e não têm borda. O resto do ecrã é o conteúdo.

**`material.html` (ecrã 4, um PPTX de F.A.D):**
- À esquerda:
  - **‹ PowerPoint**: o botão voltar mostra o nome da secção de origem; sem origem mostra "LTDIA Hub";
  - chip `v4.11`;
  - badge do tipo (`PPTX`, `PDF`, `HTML`, `DOCX`, `LINK`);
  - título a 0.86rem/650.
- À direita:
  - **‹ Ant.** e **Próx. ›**, que percorrem os materiais da mesma secção (também com as teclas ← e →);
  - **✓ Visto**: quando marcado, fica com fundo e texto verde;
  - **👍 5**: quando votado, fica com o tom do destaque;
  - 🔗 copiar link;
  - ⤢ Modo Foco (tecla F);
  - **⬇ Descarregar** (primário).
- Área do documento: um `iframe` em fundo cinza ou branco, com o PDF nativo ou o PPTX/Word num visualizador online. Os resumos HTML correm numa sandbox e podem ter índice lateral, fórmulas e "Imprimir / PDF". Os links externos (Drive, Docs) abrem embebidos ou num separador novo.
- **Modo Foco:** a barra desaparece e fica só uma pílula translúcida **"⤡ Sair do Foco"** no canto superior direito.
- **Mobile (até 780px):** o título e o badge passam para uma segunda barra de 30px e os rótulos dos botões são ocultados, ficando só os ícones.

**`simulador.html` (ecrã 5, o Simulador Final de F.A.D):**
- À esquerda:
  - **‹ Exame** ou **‹ Testes**, conforme a secção de origem;
  - chip `v4.11`;
  - nome do simulador.
- À direita:
  - pílula de sincronização: **"Guardado na nuvem ✓"** ou "Sincronizado ✓" a verde, "A guardar…" ou "Offline (guarda local)" a amarelo, "Erro" a vermelho;
  - ⤢ Modo Foco;
  - mini-avatar de 24px com o nome.
- Corpo: o HTML do próprio simulador, ao estilo Moodle (contador "Pergunta 12 de 45", barra de progresso, cronómetro, opções e Anterior/Seguinte). Cada simulador tem o seu visual próprio; o do `02` é uma recriação genérica coerente com os tokens.
- No fim de cada tentativa, a nota (% e /20) é guardada na nuvem e atualiza os KPIs e a barra "Melhor" na lista.
- Os Guias de Estudo (o de MAT) acrescentam um drawer lateral para PDFs e vídeos.

## 6. Animações (manter este "feeling")

| Uso | Valor |
| :--- | :--- |
| Hover de cores e bordas | 0.16–0.22s `ease` |
| Elevação e escala de cartões | 0.28s `cubic-bezier(.25,1,.5,1)` (`--ease`) |
| Entrada de vistas, cartões e linhas | 0.28–0.32s, `opacity 0→1` + `translateY(8–12px)→0`, `--ease-out` |
| Escalonamento | `animation-delay: calc(var(--tile-i) * 28ms)` |
| Troca de semestre | deslize horizontal de 22px com fade |
| Clique em botões | `scale(.98)` |
| Barras de progresso | `width` em 0.5s |

- Nada de bounce, rotações (exceto o chevron) ou durações acima de 0.4s.
- Respeitar `prefers-reduced-motion`. O site tem também a preferência `data-motion="reduced"`, que desliga todas as animações.

## 7. Mobile (`max-width: 639.98px` ou ecrã tátil até 899.98px)

- A sidebar sai do layout e passa a ser uma gaveta com overlay, aberta pelo ☰.
- **Topbar fixa:** ☰, logo de 28px, "LTDIA Hub", ▦ (cadeiras), pílula da cadeira e as ações 🔍, 🔔, 🏆 e ⚙.
- **Barra inferior fixa** com 5 separadores (ícone, rótulo curto e contador): **Slides · Resumos · Testes · Exame · Chat**. Repara que o rótulo do primeiro é "Slides", não "PowerPoint".
- No telemóvel, o Chat abre em página inteira.
- O hub mostra os cartões de cadeira compactos, em lista ou grelha.

## 8. Correções ao `ltdia_hub_guia_fonte.md` (o código real prevalece)

1. **Cadeiras.** Os nomes e as cores reais de `data/courses.json` (iguais às capturas) são estes:

   | Sigla | Nome real | Cor (escuro) | Cor (claro) | Marca de água |
   | :--- | :--- | :--- | :--- | :--- |
   | PROG | Fundamentos de Programação | `#2563eb` | `#1d4ed8` | `code` { } |
   | F.A.D | Fundamentos de Análise de Dados | `#ca92ff` | `#7c3aed` | `chart` |
   | MAT | Matemática Aplicada | `#dc2626` | `#b91c1c` | `sigma` Σ |
   | TOT | Trabalho, Organizações e Tecnologia | `#ffffff` | `#334155` | `org` |
   | APTT | Apresentações em Público com Técnicas Teatrais | `#87e2ea` | `#0e7490` | `stage` |

   O guia-fonte indica "Programação", "Tecnologia, Organizações e Trabalho" e "Arquitetura e Protocolos", com cores diferentes; essa informação está errada. A sigla real de FAD escreve-se **F.A.D**. Nos temas claros usa-se a cor da coluna "claro".
2. **Hub:** não há um alternador de semestre na topbar. O 2.º semestre abre pela **seta tracejada "›"** ao lado da grelha. A topbar real é a da secção 3.
3. **Sidebar:** no desktop, Exportar e Importar mostram só os ícones ⬇ e ⬆.
4. **Mobile:** o 1.º separador chama-se **Slides**.
5. **Botão voltar dos visualizadores:** mostra a secção de origem ("‹ PowerPoint", "‹ Exame", "‹ Testes"), não "Voltar". O `material.html` também tem **Ant./Próx.**
6. **Capturas:** usam o tema AMOLED (`#000000`) com destaque azul. Para ficar igual às imagens, usar `<html class="dark-mode" data-theme="amoled">`.

## 9. Checklist de fidelidade para o tutorial

- [ ] Copiar o `01_design_system.css` sem alterar os tokens (todos os 9 temas e as 6 cores de destaque devem funcionar só trocando atributos no `<html>`).
- [ ] Usar o sprite de ícones do `02` (`<use href="#i-…">`), não emojis, para os ícones da interface.
- [ ] Respeitar a hierarquia: um único botão primário por linha ou bloco, e tudo o resto em outline, ghost ou icon-btn.
- [ ] Cor da cadeira só como apontamento (faixa, tinta, brilho), nunca como fundo sólido.
- [ ] Avatares quadrados arredondados e nomes de exemplo genéricos (Inês, Diogo, Sofia, Tiago).
- [ ] Mostrar pelo menos **duas cadeiras** (MAT e F.A.D), cada uma com a sua cor, e mostrar **por dentro** um material (PPT) e um simulador, não só a lista.
- [ ] Animações curtas, de opacidade e deslocação, com o escalonamento `--tile-i`.
