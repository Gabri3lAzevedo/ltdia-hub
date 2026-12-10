# LTDIA Hub · ISCTE-Sintra

Portal académico colaborativo estático alojado em **GitHub Pages** com backend **Supabase** para a turma da Licenciatura em **Tecnologias Digitais e Inteligência Artificial (LTDIA) · ISCTE-Sintra**.

URL de produção: `https://gabri3lazevedo.github.io/ltdia-hub/`

---

## Funcionalidades Principais (`v4.4`)

- **Perfis Estilo Netflix:** registo rápido com nome, palavra-passe e avatar personalizado (cor livre como fundo ou contorno, emoji ou foto 128×128 px) e sincronização de progresso, favoritos e preferências na nuvem.
- **4 Secções por Cadeira (atalhos `1`–`4`):** **PowerPoint**, **Resumos**, **Testes de Treino** e **Exame Final de Treino**, com suporte a ficheiros (`.pdf`, `.pptx`, `.ppt`, `.odp`, `.docx`, `.doc`, `.odt`, `.rtf`, `.html`) e **Links Externos** (Google Docs, Slides, Sheets, Forms, Drive, Notion, YouTube e Web).
- **Visualizadores Isolados & Modo Foco (`F` / `Esc`):**
  - `simulador.html`: executa simuladores `.html` em `sandbox` isolado (origem opaca) com ponte segura `postMessage` para `localStorage` e sincronização offline/cloud automática.
  - `material.html`: pré-visualização embebida para PDFs, Office, Resumos HTML (`sandbox`) e Google Docs/Slides/Sheets/Drive (`/preview`).
- **Novidades Recentes, Mini-Chat & Presença em Tempo Real:** popover de novidades, chat em tempo real (Realtime, menções `@colega`, respostas, reações, pin atómico pelo `MOD` e Drag & Drop de recursos) e indicador de colegas online.
- **Pódio de Contribuidores:** ranking geral e por categoria (`1 pt` por PowerPoint, Resumo, Link, Ficha ou Simulador; `+3 pts` por ideia de funcionalidade aprovada).
- **Personalização & PWA Offline:** fonte `Inter Variable` local, 9 temas (6 escuros e 3 claros), cor de destaque livre via `color-mix()`, diálogos modais unificados e cache offline via Service Worker.
- **Painel de Moderação:** gestão de Alunos (incl. `Reset Pass`), Materiais (mover entre cadeiras/secções, editar URLs e quota Storage), Cadeiras (`cor`, `corClaro`, `icone` e avisos no Hub), Ideias e Publicador de simuladores.

---

## Estrutura do Repositório

```text
LTDIA Hub/
├── index.html                               # Aplicação principal (Auth, Hub, Cadeiras, Moderação e Modais)
├── simulador.html                           # Wrapper sandboxed com sincronização de tentativas e modo offline
├── material.html                            # Visualizador autenticado (PDF, Office, HTML e Links Google Docs/Drive)
├── sw.js                                    # Service Worker PWA (cache offline + Stale-While-Revalidate)
├── manifest.webmanifest                     # Manifesto PWA instalável
├── README.md                                # Documentação rápida
├── ltdia_hub_estado_global_do_projeto.md    # Especificação técnica completa e changelog (v1.0 -> v4.4)
├── assets/
│   ├── css/                                 # tokens.css (temas/destaques partilhados) e style.css
│   ├── fonts/                               # inter-var.woff2 (Inter Variable local)
│   ├── img/                                 # favicon.svg e ícones PWA
│   └── js/                                  # app.js, community.js, materials.js, podium.js, prefs.js,
│                                            # publisher.js, pwa.js, supabase-client.js, sync.js, utils.js, version.js
├── data/                                    # Catálogo JSON por cadeira (courses.json, timeline.json, <uc>.json)
├── simuladores/<uc>/<teste>/                # Simuladores .html autónomos
├── scripts/scan_simulators.py               # Scanner automático do catálogo JSON
├── supabase/
│   ├── functions/publish-simulator/         # Edge Function Deno/TS (simuladores, cadeiras, perfis, materiais)
│   └── sql/                                 # Migrações SQL idempotentes (schema base -> fase14)
└── .github/workflows/                       # auto-catalog.yml, validate.yml e keepalive.yml
```

---

## Como Testar Localmente (Fish · CachyOS)

```fish
git pull
python -m http.server 8000
```

Abrir `http://localhost:8000` no navegador (não abrir via `file://` devido a CORS nos `fetch()`).

## Publicar Alterações Locais

```fish
pub-sim "mensagem do commit"
```
