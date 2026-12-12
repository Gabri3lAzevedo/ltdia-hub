# LTDIA Hub — Estado Global do Projeto & Especificação Técnica

> **Versão Atual:** `v4.9.3`  
> **Última Atualização:** 10 de Dezembro de 2026  
> **Finalidade deste documento:** Fonte única de verdade sobre a arquitetura, funcionalidades ativas, modelo de base de dados (Supabase), Edge Functions, workflows CI/CD, chaves de persistência e histórico de versões do **LTDIA Hub**.

---

## 1. Visão Geral & Contexto

O **LTDIA Hub** é um portal académico colaborativo para a Licenciatura em Tecnologias Digitais e Inteligência Artificial (**LTDIA**) no **ISCTE-Sintra**, reunindo PowerPoints, Resumos, Testes de Treino, Exames cronometrados, Pódio de Contribuidores, Novidades Recentes, Mini-Chat em tempo real e Painel de Moderação.

- **URL de Produção (GitHub Pages):** `https://gabri3lazevedo.github.io/ltdia-hub/`
- **Repositório GitHub:** `https://github.com/Gabri3lAzevedo/ltdia-hub`
- **Diretório Local (CachyOS Linux):** `/home/gabriel/OneDrive/!Iscte Sintra/zExtra e Projetos (uni)/LTDIA Hub/`
- **Stack:**
  - **Frontend:** HTML5 semântico, CSS3 moderno (9 temas + cor de destaque livre) e Vanilla JavaScript modular (zero frameworks, zero build step).
  - **Backend (BaaS):** **Supabase** (PostgreSQL + Auth + Row Level Security + Realtime + Storage privado + Edge Function Deno/TypeScript).
  - **Automação:** GitHub Actions (`auto-catalog.yml`, `validate.yml` e `keepalive.yml`) e função Fish local `pub-sim "mensagem"`.

---

## 2. Esquema de Versionamento & Histórico

- **Formato:** `vMAJOR.MINOR` (fonte única de verdade em `assets/js/version.js` → `window.PORTAL_VERSION`).
- **Indicador Visual:** Chip discreto `.version-chip` fixo nas barras superiores (`index.html`, `simulador.html` e `material.html`), sem tapar conteúdo.

### Histórico de Versões
- **`v4.9.3` (12-Dez-2026) — Remoção do Contador de Visitas (`fase19_remover_visitas_v493.sql`):** removidos o cartão KPI "Visitas", a coluna "Visitas" na Moderação, o texto de visitas no detalhe do aluno, `getVisitStats()`, `site_visits_daily` e `profiles.visit_count`; `ping_presence()` simplificada sem `FOR UPDATE`, mantendo intacta toda a presença online em tempo real (`is_online`, `last_seen_at`, `Online Agora` e `Ativos (7 dias)`).
- **`v4.9.2` (12-Dez-2026) — Hotfix Cantos dos Avatares Pequenos (`style.css?v=50`):** removida regra duplicada `.profile-avatar-box { border-radius: var(--radius-lg); }` na secção V3.7 que sobrepunha `.profile-avatar-sm` (`9px`), `.profile-avatar-xs` (`6px`) e `.profile-avatar-podium` (`--radius-md`), restaurando os avatares quadrados com cantos arredondados na Sidebar, Moderação, Novidades e Chat.
- **`v4.9.1` (12-Dez-2026) — Hotfix Trocar Perfil (`sync.js`) & Cascata CSS (`style.css`):**
  - **Logout (`sync.js`, `app.js`):** corrigido `ReferenceError: targetSims is not defined` em `clearUserLocalData()` (regressão da `v4.7` que impedia "Trocar perfil") e movido `PortalCommunity.disconnect()` para antes de `signOut()` em `handleLogout()` para o `leave_presence` levar o JWT válido.
  - **Cascata CSS (`style.css?v=49`):** restaurada a ordem original de `style.css` anterior à `v4.8` (corrigindo avatares `128px` na sidebar/Moderação e modificadores sobrepostos) mantendo intactas as melhorias seguras (`tokens.css` WCAG, `--on-accent`, foco visível, tokens `--z-*`, `presence-pulse` limitado a 3 ciclos e remoção dos 3 blocos redundantes de `prefers-reduced-motion`).
- **`v4.9` (11-Dez-2026) — Presença Precisa em Tempo Real & Dia Civil ("Hoje"):**
  - **Base de Dados (`fase18_presenca_precisa_v49.sql`):** adicionada coluna `is_online` (protegida no trigger) em `public.profiles`, nova RPC `leave_presence()` chamada em `pagehide`/inatividade e janela de fallback reduzida de 3 min para 90 s (`get_recent_presence(1)` exige `is_online = true`).
  - **Presença Real (`supabase-client.js`, `community.js`, `material.html`, `simulador.html`):** Realtime passa a ser fonte autoritativa quando `SUBSCRIBED` (eliminando fantasmas da BD após fecho de separador); `leavePresence()` via `fetch({ keepalive: true })` em `pagehide`, grace de 15 s ao ocultar separador, timeout de inatividade de 5 min e sweep local de expiração a cada 30 s.
  - **Moderação (`app.js`):** estado `Hoje` calculado pelo dia civil (desde as 00:00) em vez de 24h rolantes, `Recente` ajustado para 15 min no dia atual, `Online` ligado a `is_online !== false` (90 s) e `formatRelativeActivityPt()` com distinção `ontem às HH:MM`.
- **`v4.8` (11-Dez-2026) — Reorganização CSS (`@layer`), Contraste WCAG, Camadas & Semântica:**
  - **Tokens & Contraste (`tokens.css?v=4`, `prefs.js`):** contraste página/superfície/bordas reforçado nos 9 temas; novo token `--on-accent` (WCAG AA >= 4.5:1 nos presets Esmeralda, Ciano e Âmbar + cálculo automático de luminância em cores personalizadas); 10 tokens semânticos de camada (`--z-base` .. `--z-splash`) e limpeza de seletores duplicados em `dracula`/`forest`/`espresso`.
  - **Arquitetura CSS (`style.css?v=48`):** reorganização integral com `@layer base, components, responsive, utilities;`, fusão de seletores repetidos com preservação estrita da cascata (zero regressões mobile/split-screen), consolidação de 60 blocos `@media` em 14 blocos limpos, redução de 23 `@keyframes` para 11 keyframes semânticos (com `presence-pulse` limitado a 3 ciclos), remoção de 3 blocos redundantes de `prefers-reduced-motion` e CSS morto de `.sidebar-github-link`, reforço de foco em inputs/selects e mínimo tipográfico de `0.75rem` para texto de leitura.
  - **Semântica (`material.html`, `simulador.html`):** títulos principais promovidos para `<h1>` (`#mat-title` e `#sim-name`) e `.btn-primary` ligado a `var(--on-accent)`.
- **`v4.7` (11-Dez-2026) — Integridade Multi-Dispositivo, Concorrência GitHub & Proteção de Storage:**
  - **Segurança SQL & Edge Function (`fase17_integridade_sync_v47.sql`, `publish-simulator/index.ts`):** `handle_material_before_insert` valida prefixo `<course_id>/<section>/` e dono real em `storage.objects`; `delete_material` confirma `storage_object_owned_by()` antes de apagar ficheiros; `handle_profile_before_update` mantém `id/username/role/created_at` sempre bloqueados mesmo dentro de `ping_presence`; concorrência otimista real no GitHub via `getBranchHeadSha` + `?ref=<sha>` + `expectedHeadSha`; validação estrita de `meta.storageKey`.
  - **Sincronização, Sandbox & Performance (`sync.js`, `simulador.html`, `utils.js`, `community.js`):** tombstones explícitos em `pushSimulatorAttempts()`/`queueOfflineSync()` (impede apagar tentativas de outros dispositivos); lock + merge-on-write em `flushOfflineQueue()`; `hydrateSessionData()` filtrado por `simulatorId` em `simulador.html`; removido `allow-popups-to-escape-sandbox` do sandbox de simuladores; fallback real de `escapeHtml` nos 5 módulos JS; guarda `sessionToken` em `community.js:initSession()`; `loadCatalog()` em `cache: 'no-cache'` (ETag/304); `auto-catalog.yml` ignora `chore(turma):` e `.gitignore` inclui `bundle_*.txt`.
- **`v4.6` (10-Dez-2026) — Hardening SQL/Edge Function, Higiene Ligeira, CI & Limpeza Frontend:**
  - **Segurança SQL (`fase16_hardening_v46.sql`):** `REVOKE PUBLIC/anon` em todas as RPCs autenticadas; `get_recent_presence()` exige sessão autenticada; `get_visit_stats()` restrita a `is_admin()`; `ping_presence()` repõe `app.presence_rpc = '0'`; `rename_material_group()` exige `v_all_mine = true` para não-admins e protege `Geral`; `CHECK` de coerência entre `file_ext = 'link'` e `external_url` + proteção de `filename`.
  - **Edge Function & CI (`publish-simulator/index.ts`, `auto-catalog.yml`, `validate.yml`):** `delete_course` executa commit no GitHub antes de limpar Supabase; `validateCourseFields()` aplicado em novas cadeiras no `publish`; `auto-catalog.yml` ignora commits da Edge Function sem quebrar Pages; `validate.yml` valida `timeline.json` e unicidade global de `storageKey`.
  - **Higiene & Performance (`index.html`, `style.css`, `app.js`, `community.js`, `timeline.json`):** removido link do GitHub da barra lateral (`.sidebar-data-actions` em 2 colunas); `state.reactions` e `attempts` (Por Simulador) pré-indexados em `Map`; removido re-render cego em `window.focus` e código morto (`getEnrichedSimulators`, `groupByTeste`, `state.openAccordions`); timezone `+00:00` explícito em `timeline.json`.
- **`v4.5` (10-Dez-2026) — Presença Híbrida (Realtime + Heartbeat BD) & Contador de Visitas:**
  - **Base de Dados (`fase15_presenca_visitas_v45.sql`):** adicionadas colunas `last_seen_at`, `visit_count`, `last_course_id` e `last_section` em `public.profiles`, tabela `public.site_visits_daily` (timezone `Europe/Lisbon`) e RPCs `ping_presence()` (anti-inflação 30 min com row lock), `get_recent_presence(3)` (fallback BD) e `get_visit_stats()`.
  - **Presença Global & Sem Auto-Contagem (`community.js`, `app.js`, `material.html`, `simulador.html`):** fusão híbrida de Realtime Presence + BD em todas as páginas (incluindo `material.html` para links diretos de resumos), heartbeat 60 s, `untrack()` em `pagehide`, descarte de fantasmas >3 min e exclusão rigorosa do próprio utilizador nas pills do Hub (`#hub-presence-pill`), da Cadeira (com nome e secção reais) e do Chat.
  - **Moderação em Tempo Real (`index.html`, `app.js`, `style.css`):** novos KPIs `Online Agora` e `Visitas` (total, hoje e alunos únicos), coluna `Visitas` na tabela de Alunos, 4 estados reais (`Online` + local atual / `Recente` <30m / `Hoje` <24h / `Offline`), `Ativos (7 dias)` baseado em visitas reais e atualização automática ao vivo.
- **`v4.4` (10-Dez-2026) — Links Externos (Google Docs, Drive, Slides, Notion & Web):**
  - **Base de Dados & Edge Function (`fase14_external_links_v44.sql`, `publish-simulator/index.ts`):** adicionada coluna `external_url` com validação `CHECK (^https?://)` em `public.materials`, suporte a `file_ext = 'link'`, edição de URL permitida ao autor/MOD no trigger `handle_material_before_update` e exclusão segura sem chamadas ao Storage para `storage_path` `link/...`.
  - **Publicação & Gestão (`materials.js`, `app.js`, `index.html`, `style.css`):** botão e formulário inline `+ Adicionar Link` nas 4 secções (`PowerPoint`, `Resumos`, `Testes de Treino` e `Exame Final`), badges automáticos (`DOCS`, `SLIDES`, `SHEETS`, `DRIVE`, `NOTION`, `LINK`), edição do URL em `#edit-mat-modal` e integração total com Pódio, Votos, Visto, Favoritos, Chat e `Ctrl+K`.
  - **Visualizador (`material.html`):** pré-visualização embebida direta (`/preview`) para Google Docs, Google Slides, Google Sheets, Google Forms, Google Drive e YouTube com botão primário para abrir na fonte original, e cartão dedicado para sites externos que bloqueiam iframe.
- **`v4.3` (09-Dez-2026) — Arquitetura, Sandbox de Simuladores, Integridade BD & Desempenho:**
  - **Segurança (`simulador.html`, `publish-simulator/index.ts`, `fase13_seguranca_indices_v43.sql`):** execução de simuladores isolada em `sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"` (origem opaca) via `fetch` + `srcdoc` com shim `localStorage` restrito à `storageKey` do simulador via `postMessage`; CORS stateless por pedido na Edge Function (elimina race condition global); `req.json()` validado com HTTP `400`; ação `delete_material` (BD-primeiro + Storage com `service_role`); validação de caminhos, paralelização `Promise.all` e chunking de 100 em `delete_course`; policy de prefixo `<course_id>/<section>/` no Storage.
  - **Integridade & Desempenho (`podium.js`, `sync.js`, `supabase-client.js`, `materials.js`, `community.js`, `app.js`, `utils.js`):** paridade de pontuação entre Pódio e Moderação (fichas em `testes`/`exame` contabilizadas); fingerprints de tentativas estáveis sem índice posicional e chunking de 200 em `sync.js`; remoção de `raw_attempt` do `SELECT` de Moderação; `chat_reactions` filtrado por `message_id`, RPC atómica `pin_chat_message`, menções O(1) via `Set`; paginação em `fetchMaterialVotes()`; eliminação de `getEnrichedSimulators()` em `renderHub()` e carregamento lazy em `renderCourseView()`; pré-indexação O(N+M) na aba Alunos; `cleanTitle`/`loadCatalog` centralizados em `utils.js` e 5 índices FK adicionados.
- **`v4.2` (09-Dez-2026) — Marcas de Água no 2.º Semestre & Auditoria Mobile:**
  - **Marcas de água do 2.º Semestre (`index.html`, `app.js`, `style.css`, `publish-simulator/index.ts`):** adicionados 5 novos símbolos SVG (`#i-wm-tree` para AED, `#i-wm-integral` para CMA, `#i-wm-bellcurve` para EA, `#i-wm-neural` para IA, `#i-wm-gantt` para PGP), renderizados nos cartões do 2.º Semestre e já disponíveis no formulário de Moderação → Cadeiras e na Edge Function.
  - **Polimento Mobile (`style.css`, `material.html`, `simulador.html`):** contagem `.hub-sec-count` restaurada no Seletor de 4 Secções em telemóvel (`<= 559.98px`); `.sim-row-actions` com `flex-wrap: wrap` (elimina overflow para MOD/autores); `.course-tile-box` com raio proporcional (`--radius-lg`) e `.hub-heading-wrap` mais compacto; `.hub-topbar` limpa em `<= 420px`; barras superiores de `material.html` e `simulador.html` sem overflow em ecrãs de `360px`.
- **`v4.1` (09-Dez-2026) — Auditoria Completa: Segurança, Bugs, Performance & QoL:**
  - **Segurança & SQL (`fase12_seguranca_triggers_v41.sql`, `.gitignore`, `publish-simulator/index.ts`):** trigger `trg_profiles_before_update` protegendo `username`/`role` via API; correção do conflito de triggers de propagação de `author_name` (`pg_trigger_depth() > 1`) em `materials` e `chat_messages`; CORS restrito a `gabri3lazevedo.github.io` + `localhost`; `GH_PAT` adiado para ações GitHub; nova ação `reset_password` (MOD); validação de caminho `simuladores/` em `delete`; colisão global de `storageKey` entre todas as cadeiras; limpeza de `course_notices`/`activity_feed` em `delete_course`; suporte a `corClaro`/`icone` e conflito HTTP `409` em commits concorrentes.
  - **Diálogos Unificados & Moderação (`index.html`, `utils.js`, `app.js`, `materials.js`, `community.js`, `prefs.js`):** substituição dos `window.confirm`/`window.prompt` nativos pelo modal unificado `window.PortalUI` (`#ui-dialog-modal`); opção de mover materiais entre secções (`#edit-mat-section`), botão `Reset Pass` na aba Alunos e detalhe, campos `corClaro`/`icone` no formulário de cadeiras e suporte completo ao gesto Voltar (`popstate`) no Seletor de 4 Secções e `Ctrl+K`.
  - **Performance & Visualizadores (`sync.js`, `materials.js`, `community.js`, `simulador.html`, `material.html`, `sw.js`, `scan_simulators.py`):** paginação (>1000 linhas) em `hydrateSessionData` e `fetchAllMaterials`, remoção de escrita duplicada no `localStorage`, `recomputeUnread()` em `DELETE` Realtime, `maxlength` dinâmico no composer com anexo e `visibilitychange` sem roubar scroll; `simulador.html` com `loadCatalog` resiliente, lock `syncInFlight`, sync de `prefs` e botão Voltar contextual; `material.html` com `allow-popups` em resumos HTML, ponte `postMessage` de atalhos e toast discreto em vez de `alert()`.
- **`v4.0.1` (08-Dez-2026) — Ajuste nos Atalhos `1–4` do Seletor de Secções:**
  - Movidos os chips `<kbd>` (`1`–`4`) do topo (ao lado da contagem de ficheiros) para o canto inferior direito dos cartões `.hub-sec-card` (`.hub-sec-foot`), alinhados com os formatos aceites e com opacidade mais discreta em repouso (`0.46` → `0.95` no `:hover`).
- **`v4.0` (08-Dez-2026) — Update Estético, Escaneabilidade & QoL:**
  - **Leitura & Listas (`style.css`, `app.js`):** ações secundárias das linhas atenuadas em desktop (`opacity: 0.48` → `1` no `:hover`/`:focus-within`) mantendo `Abrir`, `★`, `✓` e `👍` sempre a 100%; materiais vistos (`.mat-row.is-seen`) com filete lateral esquerdo verde e texto a `0.72`; cabeçalhos de acordeões abertos diferenciados; feedback visual `.is-filtered` nos `<select>` ativos; `tabular-nums` em `.admin-table td` e `.nav-count`.
  - **Hierarquia & Navegação (`index.html`, `app.js`, `style.css`):** ações do Hub agrupadas em `[Pesquisa · Novidades · Pódio] | [Tema · Preferências · Instalar · Moderação · Perfil]`; rodapé da Sidebar condensado com `Exportar`, `Importar` e `GitHub` numa fila compacta de 3 ícones; Timeline do Hub com cartões de altura uniforme e filete superior de `2px` na cor da UC; pistas `<kbd>` (`1`–`4`) no Seletor de Secções em desktop; paleta `Ctrl+K` com lupa `#i-search` e chips `<kbd>` no rodapé.
  - **Consistência & Visualizadores (`tokens.css`, `style.css`, `index.html`, `material.html`, `simulador.html`, `materials.js`):** consolidação definitiva de `data-font-family` e `data-radius` em `tokens.css`; últimos chevrons migrados para `<symbol id="i-chevron-right">` (sidebar, semestres, acordeões e `Ant./Próx.`); micro-faixa mobile `#mat-mobile-bar` em `material.html` mantendo o título sempre visível abaixo de `780px`; glassmorphism (`backdrop-filter: blur(8px)`) em `Sair do Foco`.
- **`v3.8` (08-Dez-2026) — Atalhos `1–4` nas Cadeiras, Limpeza Final CSS, Seta SVG & Barra iOS:**
  - **Navegação rápida por teclado (`app.js`, `index.html`):** dentro de qualquer cadeira (e no seletor de 4 secções do Hub), `1` abre `PowerPoint`, `2` abre `Resumos`, `3` abre `Testes de Treino` e `4` abre `Exame Final de Treino` (desativado automaticamente ao escrever ou com modais/`Ctrl+K` abertos), com indicação nos tooltips.
  - **Limpeza & Consistência SVG (`style.css`, `index.html`, `publisher.js`):** removido o bloco redundante da `.sidebar` da `v3.5.1`, adicionado `<symbol id="i-arrow-right">` e substituídas as últimas setas tipográficas visíveis (`Continuar →` e caminho no publicador) por SVG.
  - **Barra de estado iOS (`index.html`, `simulador.html`, `material.html`):** `apple-mobile-web-app-status-bar-style` alterado para `default` com sincronização imediata de `<meta name="theme-color">` no `<head>` para os 9 temas.
- **`v3.7` (08-Dez-2026) — Inter Variable Local, Marca de Água nas UCs, Mini-Mockup de Temas & Color-Mix:**
  - **Tipografia consistente (`assets/fonts/inter-var.woff2`, `tokens.css`, `sw.js`):** fonte variável `Inter Variable` (~48 KB, subset `latin` completo para PT) pré-carregada no `<head>` e em cache offline no Service Worker.
  - **Tokens avançados (`tokens.css`, `prefs.js`, `index.html`, `simulador.html`, `material.html`):** `--accent-hover`, `--accent-text` e `--accent-soft` derivados automaticamente em CSS via `color-mix(in srgb, ...)`, eliminando o cálculo JS duplicado; `--radius-xl` ligado à preferência `Cantos dos cartões`.
  - **Identidade & Polimento (`data/courses.json`, `app.js`, `prefs.js`, `style.css`, `favicon.svg`):** marca de água SVG subtil opcional (`icone`) nos cartões das cadeiras, cor semântica subtil nos ícones do seletor de 4 secções (mantendo `--course-color` no cartão), mini-mockup visual nos cartões de tema das Preferências e contorno subtil no `favicon.svg`.
- **`v3.6` (08-Dez-2026) — Tokens Partilhados, Contraste nos Temas Claros, Sidebar Sépia/Menta & Ícones SVG:**
  - **`assets/css/tokens.css` & limpeza de `style.css`:** centralização dos 9 temas e 5 presets de destaque num ficheiro partilhado (incluído no `CORE_SHELL` do `sw.js`), remoção do `:root` morto, das paletas duplicadas, dos 7 `@keyframes sem-*` repetidos e do bloco obsoleto v3.5 da `.sidebar`.
  - **Visualizadores alinhados (`simulador.html`, `material.html`):** passam a respeitar `data-accent`, cor livre (`customAccent`), cantos e tipografia com sincronização ao vivo via evento `storage`; corrigido o contraste ilegível em temas claros (substituído `#8ab4ff` por `var(--accent-text)`/`var(--accent-soft)`) e uniformizada a `.top-bar` para `48px`.
  - **Cores das cadeiras em temas claros (`data/courses.json`, `app.js`, `style.css`):** suporte a `corClaro` (`TOT #334155`, `F.A.D #7c3aed`, `APTT #0e7490`, `PROG #1d4ed8`, `MAT #b91c1c`) via `--course-dark`/`--course-light` com fallback automático e alternância instantânea.
  - **Sidebar Sépia e Menta restaurada (`tokens.css`, `style.css`):** introdução de `--sidebar-base` preservando o gradiente nativo de cada tema sob o glow radial subtil da cadeira.
  - **Ícones SVG consistentes (`index.html`, `simulador.html`, `material.html`, JS):** migração dos emojis/símbolos de controlo de UI para o sprite SVG (`20` novos `<symbol id="i-...">`), mantendo emojis apenas nas reações do Chat e nos avatares.
- **`v3.5.1` (08-Dez-2026) — Afinação Visual (Tracejado, Timeline → Seletor & Glow Subtil):**
  - **Secções vazias a tracejado (`style.css`):** `.hub-sec-card.is-empty` atualizado para `2px dashed var(--border-strong)`, fundo transparente e ícone/texto neutros até ao `:hover` (alinhado com as cadeiras vazias do Hub).
  - **Timeline → Seletor de Secções (`app.js`):** clicar numa cadeira na Timeline `Próximas avaliações` abre agora o menu de escolher secção da cadeira (`openHubCoursePicker`).
  - **Glow subtil na Sidebar (`style.css`):** removidas as linhas laterais marcadas (`box-shadow` inset e borda direita colorida), deixando apenas um fade radial subtil no topo e no fundo com a cor da cadeira.
- **`v3.5` (08-Dez-2026) — Seletor de Secções (Netflix), Renomear Categorias, Contorno TOT & Glow na Sidebar:**
  - **Seletor de 4 Secções no Hub (`index.html`, `app.js`, `style.css`):** clicar numa cadeira abre 4 caixas mais finas estilo Netflix (`PowerPoint`, `Resumos`, `Testes de Treino`, `Exame Final de Treino`) com formatos aceites e contagem em tempo real, evitando uploads acidentais no separador errado (com regresso via `← Cadeiras` ou `Esc`).
  - **Renomear Categorias / Separadores (`fase11_rename_group_v35.sql`, `materials.js`, `app.js`):** botão discreto `✎` no cabeçalho dos acordeões de `PowerPoint`, `Resumos` e grupos PDF/Word em `Testes`/`Exame` (acessível ao criador da categoria e ao `MOD`), com RPC `rename_material_group()` e fallback automático.
  - **Identidade Visual na Sidebar (`app.js`, `style.css`):** glow ambiente subtil na barra lateral esquerda com `--course-color` + filete lateral de `3px` (e brilho subtil na topbar mobile), além de contorno reforçado no botão `← Trocar cadeira` que fica nítido em `TOT` (`#ffffff`) e nas restantes UCs.
- **`v3.4` (04-Dez-2026) — Suporte a Documentos Word & Semelhantes (Ideia: Stefano +3 pts):**
  - **Novos Formatos (`materials.js`, `app.js`, `fase10_word_docs_v34.sql`):** suporte completo a `.docx`, `.doc`, `.odt` e `.rtf` em Resumos, PowerPoints, Testes de Treino e Exame Final (além de `.odp` em PowerPoints), com MIME types dedicados e badge azul `.badge-ext-doc`.
  - **Pré-visualização Nativa (`material.html`):** documentos Word (`.docx`/`.doc`) abrem diretamente via Microsoft Office Online Embed; documentos `.odt`/`.odp`/`.rtf` abrem via Google Docs Viewer (TTL curto de 300 s), mantendo download direto, `✓ Visto`, `👍 Útil` e Modo Foco.
- **`v3.3` (03-Dez-2026) — Avisos Amarelos nas Cadeiras (MOD) & Fix Dupla Animação no Login:**
  - **Avisos de Ajuda nas Cadeiras (`fase9_course_notices_v33.sql`, `app.js`, `index.html`, `style.css`):** tabela `public.course_notices` (atualização instantânea sem rebuild do Pages), badge amarelo compacto `⚠ Precisa de ajuda` no topo dos cartões do Hub, faixa discreta `#course-help-callout` dentro da cadeira e botão 1-clique + edição rápida de texto (`✎`) em `Moderação → Cadeiras`.
  - **Fix da Dupla Animação no Login (`style.css`, `app.js`):** removida a animação base `rise` de `.gate-card` que re-disparava aos 380 ms quando `.is-view-enter` era removida, `#auth-gate` com fade limpo e `focus({ preventScroll: true })` nos campos de autenticação.
- **`v3.2` (03-Dez-2026) — Fichas & Exames em PDF em "Testes de Treino" e "Exame Final":**
  - **Migração SQL (`fase8_pdf_testes_exames_v32.sql`):** alargada a constraint `CHECK` de `public.materials.section` para aceitar `'powerpoint'`, `'resumos'`, `'testes'` e `'exame'`.
  - **Dropzone Unificada `.html` + `.pdf` (`materials.js`, `app.js`, `index.html`):** a zona de publicação de Testes de Treino e Exame Final aceita agora tanto simuladores `.html` (GitHub) como 1 ou múltiplos PDFs em simultâneo (Supabase Storage, upload instantâneo com fila editável e escolha de Teste/Pasta).
  - **Lista Unificada & Ecossistema Completo (`app.js`, `community.js`, `utils.js`, `material.html`):** PDFs e simuladores HTML partilham os mesmos acordeões por teste/pasta com pesquisa, `★ Fixados`, `✓ Visto`, `👍 Útil`, anexos no Chat (`k: 'mat'` abrindo `material.html`), `Ctrl+K`, Pódio (`+1 pt` em Testes + Exames), Moderação e botão `← Testes` / `← Exame` em `material.html`.
- **`v3.1.1` (03-Dez-2026) — Alinhamento Estável (Zero Layout Shift) & Animações Fluidas:**
  - **Centragem fixa (`style.css`, `index.html`, `app.js`):** `scrollbar-gutter: stable` em desktop (elimina o salto horizontal de 8 px nos títulos/conteúdo e 15 px no sino/chat entre páginas curtas e longas), `padding-top` fixo e altura reservada em `#hub-sem-sub` no Hub (zero salto vertical ao alternar 1.º ↔ 2.º Semestre), `.view-header` fixo ao trocar de secção na cadeira e `#app-shell` sem `transform` para manter a sidebar fixa ancorada.
  - **Fluidez sem vibrações (`style.css`, `app.js`, `community.js`):** curva suave `cubic-bezier(0.25, 1, 0.5, 1)` sem `scale()` subpixel, remoção de animações em classes persistentes (`.is-fav`, `.is-seen`, `.is-voted`, `.is-mine`), acordeões animados apenas no clique manual e Chat animado apenas ao abrir.
- **`v3.1` (03-Dez-2026) — Sistema de Animações Clean & Micro-Interações (60fps):**
  - **Transições GPU-only (`style.css`, `app.js`):** curva unificada `--ease` (`cubic-bezier(0.22, 1, 0.36, 1)`), fade-out suave da Splash Screen sem atrasar interação, transições one-shot ao trocar de ecrã, secção da cadeira, vista de Auth e abas da Moderação, e cascata ultra-rápida na entrada inicial dos Perfis e do Hub.
  - **Overlays & Feedback Táctil (`style.css`, `app.js`, `simulador.html`, `material.html`):** modais com escala+elevação subtil, paleta `Ctrl+K` em drop-in, Novidades e Chat ancorados aos respetivos cantos, saída suave dos toasts (`.is-leaving`), micro-pop em `★`/`✓`/`👍`/reações, hover refinado em linhas/KPIs, rotação subtil do ícone de tema, feedback `:active` global e respeito estrito por `data-motion="reduced"` e `prefers-reduced-motion`.
- **`v3.0` (03-Dez-2026) — Presença em Tempo Real, Modo Foco, Atalhos & 2.º Semestre:**
  - **Presença em Tempo Real (`community.js`, `app.js`, `simulador.html`):** canal volátil `ltdia-presence-live` via Supabase Realtime Presence (zero escritas na BD) mostrando quem está online no topo do Chat (`#chat-presence-strip`) e quantos colegas estão ativos na cadeira (`#course-presence-pill`).
  - **Modo Foco & Atalhos (`simulador.html`, `material.html`):** botão `⤢` para ocultar a barra superior (com botão flutuante `⤡ Sair do Foco`) e atalhos de teclado em `material.html` (`←`/`→` navegar entre aulas, `V` alternar Visto, `F` Modo Foco, `Esc` sair).
  - **Pré-visualização do 2.º Semestre no Hub (`index.html`, `app.js`, `style.css`):** seta discreta a tracejado à direita para alternar para o 2.º semestre com as 5 futuras UCs (`AED`, `CMA`, `EA`, `IA`, `PGP`) em cartões tracejados neutros com hover suave e bloqueados.
- **`v2.9` (03-Dez-2026) — Timeline de Próximas Avaliações no Hub:**
  - **Catálogo estático (`data/timeline.json`):** registo simples das próximas avaliações da turma (MAT Teste 3, MAT/PROG/F.A.D Exame 1.ª Época e TOT Teste), incluído no `CORE_SHELL` do `sw.js` para funcionar offline.
  - **Timeline no Hub (`index.html`, `app.js`, `style.css`):** linha cronológica horizontal alinhada sob as 5 cadeiras em desktop (e vertical compacta em mobile), com contagem decrescente automática (`Hoje`, `Amanhã`, `em Xd`), destaque visual na próxima prova, ocultação automática de provas já realizadas e abertura direta da cadeira/secção ao clicar.
- **`v2.8` (03-Dez-2026) — Fecho da Auditoria Completa (Cold Boot Offline & Edge Cases):**
  - **Arranque Offline a Frio (`sw.js`, `app.js`, `simulador.html`):** `sw.js` passa a fazer cache Stale-While-Revalidate do `supabase.min.js` (jsDelivr) e `app.js` / `simulador.html` incluem fallback offline via `portal_cached_profile` / `portal_owner_uid` quando `!window.PortalDB`.
  - **Isolamento & Sincronização entre Separadores (`sync.js`, `app.js`):** `clearUserLocalData()` limpa `matFavorites`/`matSeen` de `portal_prefs` e invalida a cache de `PortalPrefs`; listener `storage` em `app.js` recarrega `matFavorites`/`matSeen` quando `material.html` atualiza `portal_prefs` noutro separador.
  - **Chat, Links & Robustez (`community.js`, `app.js`, `material.html`):** Realtime `DELETE` limpa `state.pinnedMessage` e re-renderiza a barra de pin; `enterAuthenticatedApp()` dá prioridade a `?course=&section=` mesmo em `freshLogin`; `boot()` de `material.html` protegido com `try/catch` global.
- **`v2.7` (03-Dez-2026) — Pesquisa Visível, Ações em `material.html`, Links Diretos & Chat Pro:**
  - **Pesquisa Global Visível (`index.html`, `app.js`):** botão `🔍` no Hub, na Sidebar Desktop (`Ctrl+K`) e na Mobile Topbar abrindo `#cmdk-modal` com 1 toque; debounce de 140 ms na pesquisa das listas.
  - **Links Diretos & Redirect Pós-Login (`utils.js`, `app.js`, `materials.js`, `simulador.html`, `material.html`):** botão `🔗 Copiar link` em cada simulador e material + gravação de `portal_post_login_redirect` em `sessionStorage` para saltar diretamente para o recurso partilhado após autenticação.
  - **Ações Diretas em `material.html`:** navegação `‹ Anterior` / `Próximo ›` na mesma cadeira/secção, auto-marcação `✓ Visto` sincronizada na nuvem, botão `👍 Útil` com contador em tempo real, copiar link `🔗` e download via signed URL direta.
  - **Chat Pro (`fase7_chat_v27.sql`, `community.js`, `style.css`):** mensagem fixada (`📌 Pin`) pelo `MOD` no topo do Chat, agrupamento de mensagens seguidas do mesmo autor (< 5 min), divisória `Novas mensagens`, formatação `` `código inline` ``, menções `@colega` com autocomplete e destaque na bolha, e edição inline das próprias mensagens (`✎` + `(editada)`) sincronizada via Realtime `UPDATE`.
- **`v2.6` (02-Dez-2026) — Estabilidade Offline, Segurança de Sync & Polimento Final:**
  - **Arranque Offline & Sync Seguro (`app.js`, `sync.js`, `simulador.html`):** `enterAuthenticatedApp` arranca offline via `portal_cached_profile` e `.catch()` em `hydrateSessionData`; `pushSimulatorAttempts` nunca apaga histórico na nuvem a partir de `localStorage` vazio; `hydrateSessionData` faz merge por `fingerprint` (preservando tentativas offline por enviar) e união de arrays em `matFavorites`/`matSeen`; `queueOfflineSync` preserva `allowDeletes` e `prevHadLocal`; pill de `simulador.html` mostra contagem pendente e polling pausa em separadores ocultos (4 s).
  - **Isolamento de Contas & Prefs (`app.js`):** fonte única para `matFavorites`/`matSeen` em `portal_prefs` (limpos no `handleLogout`), `toggleTheme()` sincroniza tema completo na nuvem e `handleImportFile()` bloqueia chaves internas (`portal_cached_profile`, `portal_offline_sync_queue`).
  - **Chat & Materiais (`community.js`, `materials.js`, `material.html`):** fix definitivo em `disconnect()` (`realtimeSubscribed = false` + `clearInterval(timeTickTimer)`), fecho do picker de reações ao clicar fora/Escape, `replyExcerpt` sem quebras de linha, `linkifySafe` sem pontuação final, `readSeenTs` estritamente por utilizador; em Materiais: `setTimeout(0)` no clique em Abrir, preservação de acordeões abertos, estado vazio contextual, ordenação `Mais úteis 👍`, badge `🏆 Mais útil` e TTL de 300 s no signedUrl mobile.
  - **PWA & QoL (`pwa.js`, `sw.js`, `app.js`, `index.html`):** toast clicável de nova versão do Service Worker, banner fino persistente `#offline-banner`, cache de `Ctrl+K` por abertura com bloqueio quando outro modal está aberto, atalho `/` para pesquisar na lista (`Esc` limpa) e `apple-touch-icon.png` no `CORE_SHELL`.
- **`v2.5` (02-Dez-2026) — Consolidação (`utils.js` + CSS), Modo Offline Real & Extras de Estudo:**
  - **Arquitetura limpa (`utils.js` + `style.css`):** utilitários duplicados em 8 ficheiros centralizados em `window.PortalUtils` (incluindo `countContributions`) e limpeza de regras CSS sobrepostas entre fases históricas.
  - **Modo Offline Real (`sw.js`, `sync.js`, `simulador.html`, `app.js`):** app shell completo pré-cacheados no Service Worker, Stale-While-Revalidate para `simuladores/*.html`, fallback `ignoreSearch` para `simulador.html?id=...`, fila persistente `portal_offline_sync_queue` quando sem rede (`Guardado offline ✈`) e auto-sincronização ao voltar online.
  - **Extras de Estudo (`fase6_extras_v25.sql`, `materials.js`, `community.js`, `app.js`):** Favoritos (`★`), Visto (`✓`) com filtros rápidos e sincronização em `user_state.prefs`, botão `Útil 👍` em Materiais (`material_votes`), e Respostas com citação clicável (`↩`) + Reações com 6 emojis (`👍 🔥 😂 ❤️ 👏 🤯`, Realtime) no Chat.
- **`v2.4` (02-Dez-2026) — Segurança, Bugs Reais (Grupo 1) & Performance/QoL (Grupo 2):**
  - **Segurança (`fase5_seguranca_prefs_v24.sql`, `material.html`, cliente, Edge Function):** triggers `BEFORE INSERT` em `chat_messages` e `activity_feed` (autoria real e restrição de avisos/ideias ao MOD), sincronização automática de `author_name` ao editar perfil, validação hex/data-URI de avatares na BD e cliente, isolamento `sandbox="allow-scripts"` + `srcdoc` em Resumos HTML, whitelist de chaves no `handleImportFile()` e validação de metadados no `publish`.
  - **Correção de Bugs Reais (`sync.js`, `app.js`, `materials.js`, `community.js`, `index.html`, `publisher.js`):** `ignoreDuplicates: true` + `parseCompletedAt()` preservando `completed_at` real, `hydrateSessionData` sem apagar progresso local do mesmo dono, acordeões preservados ao fixar estrela/Alt+Tab, botões Apagar com `aria-busy` sem destruir ícones SVG, fila de upload sincronizada em tempo real, recovery do Chat no `visibilitychange` (PWA), chaves `SEEN_*` por utilizador, `textarea` auto-grow com `e.isComposing`, pesquisa da Moderação sem apagar formulários de Cadeiras/Ideias e watchdog 8s + `<noscript>` na splash.
  - **Performance & QoL:** Preferências sincronizadas na nuvem (`user_state.prefs`), cache em memória em `prefs.js`, `Promise.all` no arranque, debounce em favoritos/preferências, polling do Chat apenas quando Realtime não está `SUBSCRIBED`, downloads via signed URL direta, deteção de duplicados no upload, paginação >1000 tentativas na Moderação, paleta global `Ctrl+K`, drop global seguro, fix `popstate` e limpeza de `.version-badge` morto.
- **`v2.3` (02-Dez-2026) — Afinação Mobile (Hub, Títulos Largos & Chat):**
  - **Hub de Cadeiras na escala dos Perfis:** caixas `min(116px, calc((100vw - 3.2rem) / 3))` quadradas com sigla `1.55rem` e nome `0.85rem`.
  - **Títulos dos Testes/Exames a largura total:** corrigido o grid `.sim-row` (`minmax(0, 1fr) auto 30px` com `main main star`), eliminando o espaço morto entre o título e a estrela.
  - **Chat sem teclado automático & anti-autofill:** foco automático desativado em mobile ao abrir o Chat, composer convertido para `<div role="group">` + `<textarea rows="1">` (evitando a barra de passwords/carteira/localização do Chrome) e bolhas ligeiramente mais compactas.
- **`v2.2` (02-Dez-2026) — Mobile UX Redesign & Adaptador Automático de Simuladores:**
  - **Hub de Cadeiras Compacto:** cartões em 3 colunas centradas (`106px`) igualando o equilíbrio do ecrã de Perfis (todas as 5 cadeiras visíveis sem scroll).
  - **Chat Página Inteira + Navegação Mobile:** botão `Cadeiras` movido para a barra superior (à esquerda do pill da cadeira), tab `Chat` adicionada à barra inferior (`Slides | Resumos | Testes | Exame | Chat`) abrindo o Chat em ecrã inteiro sem botão flutuante sobre os testes.
  - **Versão Fixa na Barra (`version.js`):** badge discreto `.version-chip` integrado diretamente nas barras superiores (Auth, Hub, Sidebar, Topbar Mobile, Moderação, `simulador.html` e `material.html`), nunca tapando conteúdo.
  - **Listas Respiráveis em Mobile:** dropzone de 1 linha, unidades do acordeão truncadas, estrela à direita dando largura total ao título e botões `Editar`/`Apagar` por ícone em ecrãs pequenos.
  - **Adaptador Mobile Automático em `simulador.html`:** injeção de CSS responsivo no `<iframe>` de mesma origem corrigindo overflow horizontal, grelhas de modos, tabelas e gráfico Bom Condutor nos 21 simuladores existentes sem alterar os `.html` originais.
- **`v2.1` (02-Dez-2026) — PWA Instalável (Android/iOS/Desktop) & Experiência Mobile Nativa:**
  - **Instalação Nativa PWA:** adicionados `manifest.webmanifest`, `sw.js` (Network-First sem intercetar Supabase), 4 ícones PNG (`192`, `512`, `maskable-512`, `apple-touch-icon`) e `assets/js/pwa.js` com botão `Instalar App` no Hub, Sidebar e Preferências + `<meta name="theme-color">` sincronizado com os 9 temas.
  - **Topbar do Hub Mobile corrigido:** layout em 2 linhas limpas com o nome do perfil visível e todos os ícones (incluindo `MOD`) alinhados no topo.
  - **Chat & Materiais Mobile:** Chat aberto como bottom-sheet full-width adaptado ao teclado virtual (`visualViewport`), botão rápido `💬` em cada PowerPoint/Resumo/Teste/Exame para anexar ao Chat com 1 toque sem Drag & Drop, e posicionamento dinâmico consoante a existência de barra inferior (`body.screen-course`).
  - **PDFs no Chrome Android & Navegação Nativa:** `material.html` usa Google Docs Viewer em mobile + botão `Abrir PDF`, `simulador.html` usa `100dvh` + `safe-area-inset`, links abrem dentro da PWA instalada sem saltar para abas externas e o botão Back do Android navega/fecha overlays via `popstate`.
- **`v2.0` (01-Dez-2026) — Auditoria Completa, Correção de Bugs Críticos & Limpeza Estrutural:**
  - **Fix Crítico no Chat e Novidades (`community.js`):** corrigido `ReferenceError: ptsSuffix is not defined` em `buildRefCardHtml()` ao enviar anexos no Chat e aplicado `${ptsSuffix}` (`+1`/`+N`/`+3`) nos badges das Novidades + acessibilidade de teclado (`Enter`/`Space`) nos cartões anexados.
  - **Botão `"Eliminar o meu perfil"` funcional (`prefs.js`):** adicionado listener em `#pref-delete-account-btn` na aba `"Dados e Sistema"`.
  - **Logout limpo (`app.js`):** movido `PortalCommunity.disconnect()` e `updateNotifBadges(0)` do `catch` de `fetchAllMaterials()` para `handleLogout()`, fechando o canal Realtime e o polling de 5 s ao trocar de perfil.
  - **Preservação de estado em Materiais (`app.js`):** `window.focus` deixa de re-renderizar `"PowerPoint"` / `"Resumos"`, evitando perder a fila de upload ou pesquisa ao fazer Alt+Tab.
  - **HTML, Tema e Preferências (`index.html`, `simulador.html`, `app.js`):** removida tag `</div>` órfã em `index.html`, aplicada cor `"custom"` logo no `<head>` (zero flash), respeitada a preferência `"Mostrar nota 0–20"` em `buildListRowHtml()` e sincronizado `data-theme` em `simulador.html`.
  - **Contagem de perguntas em F.A.D (`scripts/scan_simulators.py`, `publisher.js`, `data/fad.json`):** adicionado fallback `options: [` para detetar automaticamente o número de perguntas dos 7 diagnósticos em `simuladores/fad/teste1/`.
  - **Limpeza de Dead Code (`style.css`, `index.html`, `app.js`, `sync.js`):** removidos 25 seletores CSS obsoletos da v1.3, consolidadas regras duplicadas das Novidades/Chat, removido `#soon-state`, referências DOM inexistentes (`kpiCompleted*`, `editSimAuthorList`, `hubError`) e escrita inútil de `VIEW_MODE_KEY`; adicionada limpeza de chaves `fp_` no logout.
- **`v1.10` (01-Dez-2026):** Avatar do autor real em Ideias (`resolveProfile` prioriza `authorName`) e gravação de `created.user_id` ao atribuir pontos.
- **`v1.9` (01-Dez-2026):** Fix de propagação (`stopPropagation` + `composedPath`) para impedir o fecho das Novidades ao clicar nos filtros internos.
- **`v1.8` (01-Dez-2026):** Anexos clicáveis no Chat (Drag & Drop de PowerPoints, Resumos, Testes e Exames + seletor `📎` com salto direto e destaque visual), clique na barra superior do Chat para recolher/reabrir, e ajustes de texto no Pódio/Ideias.
- **`v1.7` (01-Dez-2026):** Splash screen de arranque (`#app-splash`), Moderação > Alunos renovada (Estado Online/Hoje/Offline, Tentativas, Contribuições, Última Atividade), data de criação da conta e notas `certas/total (pct%)` no Detalhe do Aluno, suporte a split-screen desktop (`>=640px` com rato sem modo mobile), fechar Novidades ao clicar fora, bloqueio de scroll chaining e modal dedicado `"Editar Material"`.
- **`v1.5 – v1.6` (01-Dez-2026):** Filtros das Novidades numa única linha, caixa de texto do Chat em `<input type="text">` de 1 linha e correção de `flex-shrink` no popover de Novidades.
- **`v1.4` (01-Dez-2026):** Popover `"Novidades Recentes"` no topo direito, Mini-Chat flutuante estilo Gmail (`"Chat · LTDIA Hub"`) com Realtime + polling incremental de 5 s, deslocação dinâmica do badge de versão e gerador `supabase/sql/backfill_novidades.sql`.
- **`v1.3` (01-Dez-2026):** Uniformização `"Testes + Exames"`, cor de perfil aplicada como contorno em fotos carregadas (`.has-photo`), migração `"disciplina"` → `"cadeira"` e módulo inicial de Comunidade.
- **`v1.0 – v1.2` (01-Dez-2026):** Lançamento inicial estilo Netflix (Auth, Hub, Cadeiras, Moderação, Storage, Edge Function), preferências avançadas (9 temas + cor livre), colaboração aberta, Pódio de Contribuidores, ocultação do botão `"Voltar"` interno nos simuladores, regresso contextual nos materiais e sistema de versões.

---

## 3. Arquitetura & Estrutura de Ficheiros

| Ficheiro / Pasta | Responsabilidade Principal |
| :--- | :--- |
| **`index.html`** | Portal principal: Splash screen, Auth Gate, Hub de Cadeiras, Página da Cadeira (sidebar recolhível + lista), Painel de Moderação e modais (Editar Perfil, Detalhe do Aluno, Preferências, Pódio, Editar Simulador, Editar Material). |
| **`simulador.html`** | Wrapper `<iframe>` em `sandbox` (origem opaca) com shim `localStorage` via `postMessage`, ocultação de `"Voltar"` interno, sincronização offline/cloud e Modo Foco. |
| **`material.html`** | Visualizador autenticado para ficheiros do bucket privado `materials` (PDF, Office, HTML em `sandbox`) e links externos (Google Docs/Slides/Sheets/Drive `/preview` e Web). |
| **`assets/css/tokens.css`** | Fonte única de tokens, 9 temas, 5 destaques, `--sidebar-base`, tipografia e raios partilhada por `index.html`, `simulador.html` e `material.html`. |
| **`assets/css/style.css`** | Tokens claro/escuro, 9 temas, cor livre, preferências avançadas, Pódio, Novidades Popover, Mini-Chat estilo Gmail, split-screen desktop e barra inferior mobile. |
| **`manifest.webmanifest` / `sw.js` / `assets/js/pwa.js`** | Manifest PWA instalável, Service Worker Network-First, ícones PNG e botão `Instalar App` + `theme-color` dinâmico. |
| **`assets/js/version.js`** | Fonte única de verdade da versão (`window.PORTAL_VERSION`) e chip `.version-chip` nas barras superiores. |
| **`assets/js/utils.js`** | Utilitários partilhados (`PortalUtils` + `PortalUI`): `escapeHtml`, `safeGet/Set/Remove`, `normName`, `cleanTitle`, `loadCatalog`, avatares, `countContributions` e diálogos modais unificados. |
| **`assets/js/prefs.js`** | Preferências (`portal_prefs`), temas, cor livre, densidade, acordeões, export/import, reposição e eliminação de conta própria. |
| **`assets/js/supabase-client.js`** | Cliente Supabase, normalização `@username`, Auth sem email visível, perfis e invocação da Edge Function `publish-simulator`. |
| **`assets/js/sync.js`** | Sincronização bidirecional `localStorage` ↔ Supabase (`attempts`, `user_state`), deduplicação por `fingerprint`, limpeza por utilizador (`moodle_*`, `sim_*`, `fp_*`) e recorte de avatares em canvas (128×128px). |
| **`assets/js/materials.js`** | Upload Drag & Drop multi-ficheiros para Supabase Storage, pesquisa, inversão de ordem, itens arrastáveis para o Chat e delegação de edição ao modal `"Editar Material"`. |
| **`assets/js/publisher.js`** | Publicador Drag & Drop de simuladores `.html` (inline nas cadeiras e na Moderação) com deteção automática de metadados e `numPerguntas`. |
| **`assets/js/podium.js`** | Cálculo do ranking geral e por categoria (`PPT`, `Resumos`, `Testes + Exames`, `Ideias`) e renderização do modal Pódio + Mural de Ideias. |
| **`assets/js/community.js`** | Popover `"Novidades Recentes"` (filtros, pontos `+1`/`+3`, click-outside, scroll lock, avisos `MOD`) e Mini-Chat estilo Gmail (Realtime + polling 5 s, Drag & Drop de anexos `[[REF:...]]`, picker `📎`). |
| **`assets/js/app.js`** | Controlador central: ecrãs, split-screen auto-rail, catálogo, KPIs, filtros, salto para anexos (`focusItemByRef`), Moderação e modais. |
| **`scripts/scan_simulators.py`** | Scanner Python automático de `simuladores/<uc>/<teste>/*.html` para `data/<uc>.json` e `data/courses.json`. |
| **`supabase/functions/publish-simulator/index.ts`** | Edge Function Deno/TypeScript (CORS stateless) com ações `publish`, `update_simulator`, `delete`, `create_course`, `update_course`, `delete_course`, `delete_profile`, `reset_password` e `delete_material`. |
| **`supabase/sql/`** | Migrações idempotentes desde o schema base até `fase14_external_links_v44.sql` (RLS, triggers de autoria, votos, chat, pins atómicos, avisos, índices FK e links externos). |

---

## 4. Base de Dados & Segurança (Supabase)

- **Projeto Supabase:** `iscte-simuladores` (ref `eiglbnlnqchacdmhybwr`, backend do **LTDIA Hub**)
- **Tabelas (todas com Row Level Security ativo):**
  - `public.profiles`: `id`, `username`, `display_name`, `avatar_bg`, `avatar_emoji`, `avatar_img`, `role` (`student` | `admin`), `created_at`.
  - `public.attempts`: tentativas dos simuladores com chave única `(user_id, simulator_id, fingerprint)`.
  - `public.user_state`: `favorites`, `last_opened`, `dark_mode`, `view_mode`, `updated_at`.
  - `public.materials`: catálogo de PowerPoints e Resumos com `author_name` e triggers de proteção de autoria/update.
  - `public.feature_ideas`: ideias de funcionalidades aprovadas pelo `MOD` (+3 pts no Pódio).
  - `public.chat_messages`: mensagens do Mini-Chat (Realtime ativo; `user_id` com `ON DELETE CASCADE`).
  - `public.activity_feed`: histórico de Novidades Recentes (Realtime ativo; `user_id` com `ON DELETE SET NULL`).
- **Storage:** Bucket privado `materials` (limite 50 MB/ficheiro; todos os autenticados lêem/carregam; dono ou `MOD` atualiza/apaga).

---

## 5. Chaves de Persistência Local (`localStorage` & `sessionStorage`)

| Chave | Armazenamento | Finalidade |
| :--- | :--- | :--- |
| `moodle_sim_dark_mode` | `localStorage` | Sincroniza modo escuro/claro entre o portal e os simuladores `.html` autónomos. |
| `portal_prefs` | `localStorage` | Tema visual, cor de destaque (`accent` + `customAccent`), escala, fonte, largura, cantos, densidade, acordeões e comportamento das listas. |
| `portal_favorites` | `localStorage` | IDs dos simuladores fixados com estrela (`★`). |
| `portal_last_opened` | `localStorage` | Último simulador aberto para o banner `"Continuar último simulador"`. |
| `portal_sidebar_collapsed` | `localStorage` | Preferência recolhida/expandida da barra lateral em desktop. |
| `portal_owner_uid` | `localStorage` | UID do dono dos dados locais para isolamento entre contas. |
| `portal_last_seen_feed` / `portal_last_seen_chat` | `localStorage` | Timestamps de leitura para contagem de badges não lidos nas Novidades e no Chat. |
| `portal_chat_dock_state` | `localStorage` | Estado do Mini-Chat (`closed`, `open`, `minimized`, `expanded`). |
| `portal_session_screen` / `_course` / `_section` / `_admin_tab` / `_admin_return` | `sessionStorage` | Restaura exatamente o ecrã/cadeira/secção após `F5` ou regresso de `simulador.html` / `material.html`. |

---

## 6. Fluxo de Desenvolvimento & Publicação (Fish · CachyOS)

```fish
cd "/home/gabriel/OneDrive/!Iscte Sintra/zExtra e Projetos (uni)/LTDIA Hub"
git pull
python -m http.server 8000
# Após validar em http://localhost:8000:
pub-sim "chore(v4.9.3): mensagem do commit"
```
