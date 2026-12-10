# LTDIA Hub · ISCTE-Sintra

Portal académico colaborativo alojado em **GitHub Pages** para a turma da Licenciatura em **Tecnologias Digitais e Inteligência Artificial (LTDIA) · ISCTE-Sintra**.

URL: `https://gabri3lazevedo.github.io/ltdia-hub/`

---

## Funcionalidades

- **Perfis Personalizados:** criação rápida de perfil com nome, palavra-passe e avatar (cor, emoji ou foto) com sincronização do progresso e favoritos na nuvem.
- **4 Secções por Cadeira (atalhos `1`–`4`):** **PowerPoint**, **Resumos**, **Testes de Treino** e **Exame Final de Treino**, com suporte a ficheiros (`.pdf`, `.pptx`, `.ppt`, `.odp`, `.docx`, `.doc`, `.odt`, `.rtf`, `.html`) e **Links Externos** (Google Docs, Slides, Sheets, Drive, Notion, YouTube e Web).
- **Visualizadores & Modo Foco (`F` / `Esc`):**
  - `simulador.html`: execução isolada de simuladores `.html` com sincronização automática de tentativas e suporte offline.
  - `material.html`: pré-visualização integrada para PDFs, apresentações, documentos Office, resumos HTML e links Google Docs/Drive.
- **Novidades & Chat da Turma:** feed de novos materiais adicionados, chat em tempo real (menções `@colega`, respostas, reações e anexos clicáveis) e pesquisa rápida (`Ctrl + K`).
- **Pódio de Contribuidores:** classificação geral e por categoria (`1 pt` por PowerPoint, Resumo, Link, Ficha ou Simulador; `+3 pts` por ideia implementada).
- **Personalização & PWA Offline:** 9 temas (6 escuros e 3 claros), cor de destaque livre, ajuste de tipografia/densidade e modo offline via Service Worker.

---

## Estrutura do Repositório

```text
LTDIA Hub/
├── index.html                   # Aplicação principal (Auth, Hub e Cadeiras)
├── simulador.html               # Visualizador de simuladores com sincronização
├── material.html                # Visualizador de materiais e links externos
├── sw.js                        # Service Worker PWA (cache offline)
├── manifest.webmanifest         # Manifesto PWA
├── assets/                      # Estilos (tokens.css, style.css), fontes, ícones e scripts JS
├── data/                        # Catálogo JSON por cadeira (courses.json, timeline.json, <uc>.json)
├── simuladores/<uc>/<teste>/    # Simuladores .html autónomos
├── scripts/scan_simulators.py   # Atualização automática do catálogo JSON
└── .github/workflows/           # Validação e atualização automática do catálogo
```

---

## Testar Localmente

```fish
git pull
python -m http.server 8000
```

Abrir `http://localhost:8000` no navegador (não abrir via `file://` devido às restrições de `fetch()`).
