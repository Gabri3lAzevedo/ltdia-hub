# Especificação Portátil — Ultimate Guia de Estudo v2.2 (LTDIA Hub)

> **Para que serve este ficheiro:** envia este documento a qualquer IA (Gemini, Claude, ChatGPT, etc.) juntamente com os materiais de uma cadeira para produzir o pacote completo de estudo (**3 HTMLs autónomos + 1 JSON mestre**) ou diretamente o ficheiro JSON em `data/guides/<guide_id>.json`.

---

## 1. Arquitetura Oficial (3 HTMLs Autónomos + 1 JSON Mestre)

Para evitar dezenas de ficheiros soltos no LTDIA Hub, cada Ultimate Guia completo assenta em **até 3 HTMLs autónomos** ligados a **1 ficheiro JSON** renderizado automaticamente por `guia.html`:

| Artefacto | Onde vive no Hub | Convenções Obrigatórias |
| :--- | :--- | :--- |
| **Resumo Completo** | `Resumos` (`<CADEIRA>_Resumo_Completo.html`) | Secções `<section class="module-section" data-module="mX" id="mX">`, barra sticky de pills por módulo, `scroll-margin-top` em `.module-section`, deep link `?mod=mX` (para acesso direto; nota: no Drawer `consulta[]` de `guia.html` o iframe abre `material.html?id=<id>&embed=1` sem propagar `?mod=`, usando o módulo ativo em `localStorage`), `Apêndice` transversal e `.note-box` transparente caso falte algum dado nos slides |
| **Simulador Moodle/SEB** | `Testes de Treino` (`simuladores/<cadeira>/<prova>/<CADEIRA>_Simulador_Moodle.html`) | `let totalPerguntas` (nunca `const`), `limparEstadoTentativa()` sem reload destrutivo, suporte a `mc`/`vf`/`match`, Global estratificado, Treino de Erros, deep link `?mode=mX\|global\|erros`, botão `"Copiar resumo para o Guia"`, opções MC equilibradas (rácio `<= 1.6×` face aos distratores) e equilíbrio V/F |
| **Fichas de Treino** | `Testes de Treino` (`simuladores/<cadeira>/<prova>/<CADEIRA>_Fichas_Treino.html`) | Consolidação ativa sem repetir o Simulador (tabelas, V/F justificados, mini-casos/código, desenvolvimento com rubrica interativa), `stopTimer()` chamado ao mudar de ficha, `data-open-label` nos botões anti-spoiler, deep link `?ficha=mX\|global\|desenv` |
| **Guia v2 JSON** | `data/guides/<guide_id>.json` + `data/guides/index.json` | Schema v2 puro (UTF-8, sem comentários `//`, sem vírgulas finais) |

### Workflow Híbrido em 2 Fases (Poupança de 60–70% de Tokens)

1. **Preparação:** converter qualquer `.pptx` para `.pdf` (evita falhas de extração e abre direto no Drawer do Hub) e confirmar data real (`AAAA-MM-DD`), duração, pesos e formato da prova (Moodle/SEB vs. papel).
2. **Fase 1 (Produção dos HTMLs):**
   - Correr um script Python (`pypdf`/`pdfplumber`) para extrair texto limpo de todos os PDFs para `_extracted/*.txt` uma única vez.
   - Gerar primeiro o **Resumo Completo HTML** cruzando os `.txt` por lotes.
   - Gerar **Simulador** e **Fichas** a partir do Resumo HTML consolidado. **Exceção obrigatória:** em cadeiras quantitativas ou de programação (`MAT`, `PROG`, `F.A.D`, `AED`, `CMA`, `EA`, `IA`), ler também os `.txt` de exercícios resolvidos e exames anteriores em `_extracted/` para não perder *edge cases* nem cálculos intermédios.
3. **Auditoria Automática (`scripts/auditar_guia.py`):** validar os HTMLs + JSON antes de publicar.
4. **Fase 2 (JSON Mestre + Deploy):** gerar `data/guides/<guide_id>.json` e registar em `data/guides/index.json` com os títulos/IDs exatos já carregados no Hub.

---

## 2. Adaptação por Perfil de Cadeira

| Perfil | Cadeiras | O Que Manter | O Que Adaptar |
| :--- | :--- | :--- | :--- |
| **Teórica / Analítica** | `TOT`, `PGP` | 0 vídeos, Resumo sem KaTeX (0 dependências externas), Simulador (`mc` + `vf` + `match`), Fichas com mini-casos e desenvolvimento | Ajustar número de módulos e peso objetiva vs. pergunta aberta ao teste real |
| **Matemática / Estatística** | `MAT`, `CMA`, `EA`, `F.A.D` | Estrutura modular, auditoria automática, script de deploy | Manter KaTeX no Resumo; usar `cat: "video"` (`<= 35 min` puros/bloco); usar `pdfs` + `solutions` para vista 50/50 anti-spoiler no Hub |
| **Programação / Algoritmos** | `PROG`, `AED`, `IA` | Simulador com blocos `<pre class="code-block">`, Resumo modular | Incluir blocos `cat: "pratica"` (código e *edge cases*, `45–50 min`) e provas anteriores com `cat: "exame"` (`isExam: true`) |

---

## 3. Regras Obrigatórias para o JSON (`schemaVersion: 2`)

1. **Output puro:** devolver **apenas** JSON válido (UTF-8, sem comentários `//`, sem vírgulas finais) — nunca gerar HTML/CSS/JS dentro do JSON.
2. **Terminologia limpa:** usar sempre **"Bloco"** no texto visível ao aluno (nunca escrever `"passo"`).
3. **Regra dos Blocos Inteiros 50-10 (`pomodoroDefaults`):**
   - O motor agenda blocos inteiros de **50 min foco + 10 min pausa** (pausa longa de 20 min a cada 3 blocos) com `maxStepsPerBlock: 2`.
   - **Padrão modular comprovado (2 blocos Pomodoro por módulo):**
     - **1.º Bloco (50 min = 2 atividades agrupadas automaticamente):** `cat: "slides"` (`25 min`, Slides T/TP + secção do Resumo em `consulta`) + `cat: "quiz"` (`25 min`, `simId` + `quizKey` + deep link `?mode=mX`).
     - **2.º Bloco (45–50 min = 1 atividade):** `cat: "ficha"` ou `cat: "pratica"` (`45–50 min`, ficha interativa `?ficha=mX` ou enunciado + solução 50/50).
   - **Limites de duração (`estMinutes`):** atividades normais entre **15 e 50 min** (`<= 35 min` de vídeo puro em `cat: "video"`). Provas longas (`cat: "exame"`) devem ser divididas em dois blocos de `45–50 min` (resolver + corrigir) ou usar `splittable: true`.
4. **Sobras de janela (`quickReviews`):** incluir **4 a 6 sugestões** concretas da cadeira para sobras de 15–30 min.
5. **Véspera Obrigatória (`isVespera: true`):** o último bloco tem sempre `cat: "vespera"`, `isVespera: true`, `showQuizSummary: true` e a regra `"ZERO matéria nova"`.
6. **Identidade Visual & Recompensas (`LTDIA Hub v5.5.8+`):**
   - Definir `"courseId"` com o ID exato em `data/courses.json` (`"prog"`, `"fad"`, `"mat"`, `"tot"`, `"aptt"`, `"aed"`, `"cma"`, `"ea"`, `"ia"`, `"pgp"`).
   - Nunca usar `"template"` ou `"_template"` num guia real — a RPC `get_completed_study_guides_summary` atribui **+5 pontos no Pódio** apenas a guias oficiais concluídos a 100%.
   - Em `data/<cadeira>.json`, garantir `"suportaDarkMode": true`, `"numPerguntas"` real (> 0 no Simulador) e **`storageKey` separado** para Fichas de Treino (nunca apontar `storageKey` das fichas para um objeto de rascunhos, pois o Hub espera um array de tentativas).
   - Garantir contraste legível (`>= 4.5:1`) em Modo Escuro, Modo Claro e tema `"Papel Sebenta"`, bem como layout sem overflow horizontal em `390×844`.
7. **Ficheiros do Hub e IDs Estáveis:** em `pdfs`, `solutions` e `consulta`, usar o título ou nome de ficheiro exato existente no Hub. Usar `"id"` sequencial (`1, 2, 3...`) em `steps[]`, `"<id>_<slug>"` único em `subs[]` e `quizKey` únicos. Nunca renumerar IDs após publicação.
8. **Idioma:** Português de Portugal (PT-PT) direto e rigoroso.

---

## 4. Categorias de Bloco Suportadas (`cat`)

| `cat` | Uso recomendado | Campos específicos |
| :--- | :--- | :--- |
| `"video"` | Vídeos do YouTube vistos 1 a 1 com notas de foco (`<= 35m` puros) | `videos[]` (`id` YouTube 11 chars, `subId`, `title`, `channel`, `dur`, `note`) |
| `"slides"` | Leitura de slides, sebentas ou resumos HTML (`25m` em par com quiz, ou `40–45m` sozinho) | `pdfs[]`, `consulta[]` (opcional, colapsável) |
| `"ficha"` | Fichas interativas (`?ficha=mX`) ou PDFs com solução anti-spoiler + vista 50/50 | `pdfs[]`, `solutions[]`, `links[]`, `simId`, `alert` |
| `"pratica"` | Código, laboratórios, algoritmos (`AED`, `IA`, `PROG`, `F.A.D`) | `pdfs[]`, `links[]`, `solutions[]` (opcional) |
| `"quiz"` | Simulador Moodle do Hub (`?mode=mX`) ou quiz externo | `links[]`, `simId`, `quizKey`, `quizPlaceholder` |
| `"exame"` | Simulação cronometrada fiel à prova + correção | `isExam: true`, `pdfs[]`, `solutions[]`, `links[]`, `simId`, `alert` |
| `"vespera"` | Revisão final no dia anterior à prova (`ZERO matéria nova`) | `isVespera: true`, `showQuizSummary: true` |

---

## 5. Schema JSON de Referência

Usa `data/guides/template.json` como modelo vivo de demonstração 1:1 das **7 categorias `cat`** (mantém links seguros em produção para nunca dar 404). Em guias reais com simulador local no Hub, usa o padrão de pares `25m + 25m` (`slides` + `quiz`) com `simId` e deep link (`"url": "simuladores/<cadeira>/<prova>/<CADEIRA>_Simulador_Moodle.html?mode=m1"`).

Estrutura de topo obrigatória:

```json
{
  "schemaVersion": 2,
  "guideId": "<cadeira>_<prova>_2027_v1",
  "courseId": "<cadeira>",
  "section": "testes | exame",
  "title": "Ultimate Guia de Estudo — <SIGLA> (<N> Blocos)",
  "subtitle": "Resumo dos temas cobertos",
  "examDate": "AAAA-MM-DD",
  "vesperaRule": "review_only",
  "pomodoroDefaults": {
    "focusMin": 50,
    "shortBreakMin": 10,
    "longBreakMin": 20,
    "blocksBeforeLongBreak": 3,
    "maxStepsPerBlock": 2
  },
  "quickReviews": ["4 a 6 sugestões para sobras de 15-30 min"],
  "referenceSheetTitle": "Resumo-Chave",
  "referenceSheet": [{ "title": "Secção", "items": ["Regra / Fórmula"] }],
  "phases": [{ "id": "f1", "num": 1, "shortTitle": "Curto", "title": "Título da Fase" }],
  "steps": []
}
```

---

## 6. Prompt Pronto a Colar Noutra IA (Fase 2 — JSON do Guia)

```text
Anexo "docs/ULTIMATE_GUIA_SPEC.md" e "data/guides/template.json" com as regras exatas do Ultimate Guia v2.2 do LTDIA Hub.
Quero gerar o guia JSON para a cadeira [SIGLA / courseId], avaliação "[NOME DA PROVA]" marcada para [AAAA-MM-DD].

Materiais já carregados no LTDIA Hub (usa exatamente estes nomes, IDs e links):
- Slides / PowerPoints (PDF): [...]
- Resumo Completo HTML (consulta): [...]
- Simulador Moodle (simId + caminho HTML): [...]
- Fichas de Treino (simId + caminho HTML / PDFs + soluções): [...]
- Vídeos YouTube (opcional; omitir se a cadeira for sem vídeos): [...]
- Armadilhas / critérios do professor: [...]

Regras críticas:
1. Devolve APENAS o JSON válido para data/guides/<guide_id>.json (ou um script Python gerador descarregável se o ficheiro for longo).
2. Usa sempre "Bloco" (zero ocorrências da palavra "passo").
3. Empacota em blocos Pomodoro 50-10 (maxStepsPerBlock: 2): pares slides (25m) + quiz (25m com simId, quizKey e deep link ?mode=mX), seguidos de ficha/pratica (45-50m).
4. Inclui quickReviews (4-6 sugestões), referenceSheet e último bloco com cat: "vespera", isVespera: true, showQuizSummary: true ("ZERO matéria nova").
```

---

## 7. Validação e Deploy Blindado (Fish)

1. Registar o guia no topo de `data/guides/index.json` (com `status: "ativo"` e `totalBlocks`).
2. *(Opcional)* Ligar `"guideId": "<guide_id>"` ao evento respetivo em `data/timeline.json` para ativar o popup automático no Hub.
3. **Quando o guia vem num script Python gerador em `~/Downloads`** (só apaga o script temporário **depois** de o auditor e o `pub-sim` passarem com código `0`):

```fish
set GUIDE_ID "<guide_id>"
set f (find ~/Downloads -maxdepth 1 -type f -name "*.py" -printf '%T@ %p\n' | sort -nr | head -n 1 | cut -d' ' -f2-)
if test -n "$f"; and grep -q "$GUIDE_ID" "$f"
    cd "/home/gabriel/OneDrive/!Iscte Sintra/zExtra e Projetos (uni)/LTDIA Hub"
    and python3 "$f"
    and python3 scripts/auditar_guia.py "data/guides/$GUIDE_ID.json"
    and python3 -m json.tool data/guides/index.json >/dev/null
    and pub-sim "feat(guia): adicionar Ultimate Guia ($GUIDE_ID)"
    and rm "$f"
else
    echo "ERRO: ficheiro mais recente em ~/Downloads não corresponde ao guia $GUIDE_ID!"
end
```

4. **Auditoria completa (JSON + 3 HTMLs + `data/<cadeira>.json`) antes do deploy:**

```fish
cd "/home/gabriel/OneDrive/!Iscte Sintra/zExtra e Projetos (uni)/LTDIA Hub"
python3 scripts/auditar_guia.py "data/guides/$GUIDE_ID.json" \
  --resumo "caminho/Resumo_Completo.html" \
  --simulador "simuladores/<cadeira>/<prova>/Simulador_Moodle.html" \
  --fichas "simuladores/<cadeira>/<prova>/Fichas_Treino.html" \
  --course-json "data/<cadeira>.json"
```
