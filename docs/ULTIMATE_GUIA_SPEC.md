# Especificação Portátil — Ultimate Guia de Estudo v2 (LTDIA Hub)

> **Para que serve este ficheiro:** envia este documento a qualquer IA (Gemini, Claude, ChatGPT, etc.) juntamente com os materiais de uma cadeira (links de vídeos, lista de PDFs/resumos no Hub, fichas, quizzes, exames anteriores e data da avaliação). A IA deve devolver **exclusivamente** um ficheiro JSON válido para guardar em `data/guides/<guide_id>.json`.

---

## 1. Regras Obrigatórias para a IA

1. **Output puro:** devolve **apenas** o bloco JSON válido (UTF-8, sem comentários `//`, sem vírgulas finais) — **nunca** geres HTML, CSS nem JavaScript. O motor `guia.html` do LTDIA Hub renderiza toda a interface automaticamente.
2. **Regra dos Blocos Inteiros 50-10:**
   - O motor agenda **apenas blocos inteiros de 50 minutos de foco + 10 minutos de pausa** (pausa longa de 20 min a cada 3 blocos).
   - **Dimensionamento:** cada passo normal (`cat` diferente de `"exame"`) deve ter `estMinutes` entre **15 e 50 minutos** (alvo ideal: **40–50 min** para corresponder a 1 passo = 1 bloco, ou pares de ~20–25 min que o motor junta automaticamente num bloco de 50 min).
   - **Vídeos (`cat: "video"`):** máximo **30 a 35 minutos de vídeo puro** por passo, deixando 15–20 min para pausas e apontamentos (totalizando ~45–50 min). Se houver mais vídeo, divide em 2 passos.
   - **Fichas longas (`cat: "ficha"` / `"pratica"`):** nunca cries um único passo de 120 min. Parte em passos atómicos de 45–50 min (ex.: `"Ficha 1 (Parte A: Ex. 1–3)"` e `"Ficha 1 (Parte B: Ex. 4–6)"`).
   - **Exames cronometrados (`cat: "exame"`):** se o exame demorar mais de 50 min, divide preferencialmente em dois passos consecutivos de 45–50 min (`"Resolver Exame X sem consulta"` + `"Corrigir Exame X linha a linha e registar na Folha de Erros"`) ou marca `estMinutes: 90` com `splittable: true`.
3. **Sobras de janela (`quickReviews`):** quando o aluno tem uma janela como `09:30–11:00` (90 min), o motor cria 1 bloco inteiro `09:30–10:20` + 10 min pausa e usa o array `"quickReviews"` para sugerir revisões leves nos 30 min restantes (ex.: reler resumo, rever Folha de Erros). Inclui sempre **4 a 6 sugestões** específicas da cadeira.
4. **Ordem Pedagógica Sequencial:** organiza fases e passos na ordem ótima para dominar aquela cadeira específica (ex.: Intuição/Vídeos → Conceitos/Slides → Prática/Ficha → Quiz/Simulador → Exame → Véspera). Cada passo exige concluir todos os itens de `"subs"` para desbloquear o passo seguinte.
5. **Véspera Obrigatória (`isVespera: true`):** o último passo do guia é sempre reservado ao dia anterior à prova com a regra `"ZERO matéria nova"` (revisão da Folha de Erros, Resumo-Chave e piores quizzes).
6. **Identidade Visual Automática:** basta definir `"courseId"` com o ID exato da cadeira em `data/courses.json` (`"prog"`, `"fad"`, `"mat"`, `"tot"`, `"aptt"`, `"aed"`, `"cma"`, `"ea"`, `"ia"`, `"pgp"`). O motor herda automaticamente as cores (`cor` / `corClaro`), contraste WCAG e brilho de fundo da cadeira.
7. **Ficheiros do LTDIA Hub:** em `pdfs`, `solutions` e `consulta`, usa o nome de ficheiro ou título exato existente no Hub para abrir diretamente no Drawer interno (e no modo lado a lado 50/50 quando houver `pdfs` + `solutions` no mesmo passo).
8. **IDs Estáveis:** usa `"id"` numérico sequencial nos passos (`1, 2, 3...`) e `"<stepId>_<slug>"` nos sub-itens (`"1_v1"`, `"2_s1"`, `"3_ex1"`). Nunca reutilizes nem renumeres IDs ao atualizar um guia já publicado.
9. **Idioma:** Português de Portugal (PT-PT) claro, direto e conciso.

---

## 2. Tipos de Passo Suportados (`cat`)

| `cat` | Uso recomendado | Campos específicos |
| :--- | :--- | :--- |
| `"video"` | Vídeos do YouTube vistos 1 a 1 com notas de foco | `videos[]` (`id` YouTube 11 chars, `subId`, `title`, `channel`, `dur`, `note`) |
| `"slides"` | Leitura de slides, sebentas, notebooks ou resumos HTML | `pdfs[]`, `consulta[]` (opcional, colapsável) |
| `"ficha"` | Resolução de fichas à mão com solução anti-spoiler + vista 50/50 | `pdfs[]`, `solutions[]`, `alert` (armadilhas/gralhas) |
| `"pratica"` | Código, laboratórios, algoritmos (`AED`, `IA`, `PROG`, `F.A.D`) | `pdfs[]`, `links[]`, `solutions[]` (opcional) |
| `"quiz"` | Quizzes externos (Moodle, portal do professor) ou simuladores do Hub | `links[]`, `simId` (opcional, ID do simulador no Hub), `quizKey`, `quizPlaceholder` |
| `"exame"` | Simulação de exame anterior sem consulta + correção | `isExam: true`, `pdfs[]`, `solutions[]`, `alert` |
| `"vespera"` | Revisão final no dia anterior à prova (sem matéria nova) | `isVespera: true`, `showQuizSummary: true` (opcional) |

---

## 3. Schema JSON Completo (Exemplo Mínimo Válido)

```json
{
  "schemaVersion": 2,
  "guideId": "aed_teste1_2027_v1",
  "courseId": "aed",
  "section": "testes",
  "title": "Ultimate Guia — Teste 1 de AED",
  "subtitle": "Complexidade, Recursividade, Pilhas, Filas e Listas Ligadas",
  "examDate": "2027-04-12",
  "vesperaRule": "review_only",
  "pomodoroDefaults": {
    "focusMin": 50,
    "shortBreakMin": 10,
    "longBreakMin": 20,
    "blocksBeforeLongBreak": 3,
    "maxStepsPerBlock": 2
  },
  "quickReviews": [
    "Reler o resumo completo da fase atual (revisão leve)",
    "Rever os itens pendentes na Folha de Erros",
    "Refazer 10 perguntas rápidas de Big-O no simulador",
    "Escrever de memória as complexidades de Array vs. Lista Ligada"
  ],
  "referenceSheetTitle": "Resumo-Chave",
  "referenceSheet": [
    {
      "title": "Ordens de Complexidade (Big-O)",
      "items": [
        "O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n)",
        "Pesquisa binária em array ordenado: O(log n) tempo, O(1) espaço iterativo",
        "list.pop(0) em Python é O(n) — usar collections.deque.popleft() para O(1)"
      ]
    },
    {
      "title": "Checklist de Edge Cases em AED",
      "items": [
        "Estrutura vazia (n = 0) e unitária (n = 1)",
        "Elementos duplicados e remoção da cabeça/cauda em listas ligadas",
        "Caso base e convergência em funções recursivas"
      ]
    }
  ],
  "phases": [
    {
      "id": "f1",
      "num": 1,
      "shortTitle": "Complexidade",
      "title": "Análise Assintótica e Recursividade"
    },
    {
      "id": "f2",
      "num": 2,
      "shortTitle": "Estruturas Lineares",
      "title": "Pilhas, Filas e Listas Ligadas"
    },
    {
      "id": "f3",
      "num": 3,
      "shortTitle": "Simulação & Véspera",
      "title": "Exame Anterior e Consolidação Final"
    }
  ],
  "steps": [
    {
      "id": 1,
      "phase": "f1",
      "cat": "video",
      "badge": "Vídeos · 28 min",
      "shortLabel": "Vídeos Big-O (28m)",
      "title": "Ver os 2 vídeos base de Notação Big-O",
      "desc": "Assiste por ordem e tira notas rápidas dos casos de ciclos aninhados e divisão por 2.",
      "alert": "Atenção: despreza constantes multiplicativas e termos de menor ordem.",
      "estMinutes": 45,
      "splittable": false,
      "videos": [
        {
          "id": "c9wynYH2-qI",
          "subId": "1_v1",
          "title": "Introdução prática a Big-O",
          "channel": "Canal Exemplo",
          "dur": "14m10s",
          "note": "Diferença entre melhor caso, caso médio e pior caso."
        },
        {
          "id": "_wVyExgeVcU",
          "subId": "1_v2",
          "title": "Recorrências e Complexidade de Recursão",
          "channel": "Canal Exemplo",
          "dur": "13m50s",
          "note": "Árvore de recursão e custo da call stack."
        }
      ],
      "subs": [
        { "id": "1_v1", "text": "Vídeo 1: Introdução prática a Big-O (14m10s)" },
        { "id": "1_v2", "text": "Vídeo 2: Recorrências e Recursão (13m50s)" }
      ]
    },
    {
      "id": 2,
      "phase": "f1",
      "cat": "slides",
      "badge": "Slides · 40 min",
      "shortLabel": "Slides 1 e 2",
      "title": "Rever Slides 1 e 2 de Complexidade",
      "desc": "Focar nas definições formais de O, Omega e Theta e nas tabelas de operações.",
      "estMinutes": 40,
      "splittable": false,
      "pdfs": [
        { "file": "AED_Slides_01_Complexidade.pdf", "label": "Slides 1 — Complexidade", "hint": "AED → PowerPoint" },
        { "file": "AED_Slides_02_Recursividade.pdf", "label": "Slides 2 — Recursividade", "hint": "AED → PowerPoint" }
      ],
      "consulta": [
        { "file": "AED_Resumo_BigO.html", "label": "Resumo HTML — Tabela Big-O (consulta)", "hint": "AED → Resumos" }
      ],
      "subs": [
        { "id": "2_s1", "text": "Rever Slides 1 e anotar regras de somatório" },
        { "id": "2_s2", "text": "Rever Slides 2 (traço de pilha recursiva)" }
      ]
    },
    {
      "id": 3,
      "phase": "f2",
      "cat": "ficha",
      "badge": "Ficha · 50 min",
      "shortLabel": "Ficha 1 (Ex. 1–4)",
      "title": "Resolver Ex. 1 a 4 da Ficha de Listas Ligadas",
      "desc": "Desenhar os ponteiros em papel antes de abrir a solução.",
      "alert": "Não saltar o caso de remoção do primeiro nó (atualizar head).",
      "estMinutes": 50,
      "splittable": false,
      "pdfs": [
        { "file": "AED_Ficha_Listas.pdf", "label": "Ficha: Listas Ligadas (Ex. 1–4)", "hint": "AED → Testes de Treino" }
      ],
      "solutions": [
        { "file": "AED_Ficha_Listas_Solucao.pdf", "label": "Solução: Listas Ligadas", "hint": "AED → Testes de Treino" }
      ],
      "subs": [
        { "id": "3_ex12", "text": "Resolver Ex. 1 e 2 à mão" },
        { "id": "3_ex34", "text": "Resolver Ex. 3 e 4 e comparar com a solução" }
      ]
    },
    {
      "id": 4,
      "phase": "f2",
      "cat": "pratica",
      "badge": "Código · 50 min",
      "shortLabel": "Implementar Pilha/Fila",
      "title": "Implementar Pilha e Fila em Python com testes de edge cases",
      "desc": "Garantir O(1) em push/pop/enqueue/dequeue e testar estrutura vazia e unitária.",
      "estMinutes": 50,
      "splittable": false,
      "links": [
        { "label": "Abrir enunciado no Moodle", "url": "https://moodle26.iscte-iul.pt/" }
      ],
      "subs": [
        { "id": "4_stack", "text": "Implementar Stack e validar parênteses balanceados" },
        { "id": "4_queue", "text": "Implementar Queue O(1) sem list.pop(0)" }
      ]
    },
    {
      "id": 5,
      "phase": "f2",
      "cat": "quiz",
      "badge": "Quiz · 30 min",
      "shortLabel": "Simulador AED",
      "title": "Fazer simulador de Complexidade e Estruturas Lineares",
      "desc": "Apontar abaixo a pontuação e os tópicos onde hesitaste.",
      "estMinutes": 30,
      "splittable": false,
      "quizKey": "q_aed_t1",
      "quizPlaceholder": "Ex.: 8/10 — confundi complexidade de inserção no meio",
      "links": [
        { "label": "Abrir Quiz de Revisão", "url": "https://moodle26.iscte-iul.pt/" }
      ],
      "subs": [
        { "id": "5_q1", "text": "Completar tentativa cronometrada e registar nota" }
      ]
    },
    {
      "id": 6,
      "phase": "f3",
      "cat": "exame",
      "badge": "Exame · 50 min",
      "shortLabel": "Teste 2025/26 (Resolver)",
      "title": "Resolver Teste 1 de 2025/26 sem consulta",
      "desc": "Cronometrar 50 minutos sem abrir apontamentos. No bloco seguinte fazes a correção.",
      "estMinutes": 50,
      "splittable": false,
      "isExam": true,
      "pdfs": [
        { "file": "AED_2025_26_Teste1.pdf", "label": "Teste 1 2025/26 (Enunciado)", "hint": "AED → Exame Final" }
      ],
      "solutions": [
        { "file": "AED_2025_26_Teste1_Solucao.pdf", "label": "Resolução Oficial Teste 1 2025/26", "hint": "AED → Exame Final" }
      ],
      "subs": [
        { "id": "6_solve", "text": "Resolver o teste completo sem consulta" },
        { "id": "6_err", "text": "Corrigir pela resolução e registar falhas na Folha de Erros" }
      ]
    },
    {
      "id": 7,
      "phase": "f3",
      "cat": "vespera",
      "badge": "Véspera · 45 min",
      "shortLabel": "Revisão Véspera",
      "title": "Véspera: rever apenas Folha de Erros e Resumo-Chave",
      "desc": "Consolidação leve antes da avaliação. Nada de matéria nova.",
      "alert": "Regra de ouro na véspera: ZERO matéria nova.",
      "estMinutes": 45,
      "splittable": false,
      "isVespera": true,
      "showQuizSummary": true,
      "subs": [
        { "id": "7_err", "text": "Rever todos os itens pendentes na Folha de Erros" },
        { "id": "7_ref", "text": "Reler o Resumo-Chave e os pontos fracos dos quizzes" }
      ]
    }
  ]
}
```

---

## 4. Prompt Pronto a Colar Noutra IA

```text
Anexo "ULTIMATE_GUIA_SPEC.md" com as regras exatas do motor Ultimate Guia v2 do LTDIA Hub.
Quero criar o guia JSON para a cadeira [SIGLA / courseId], avaliação "[NOME DA PROVA]" marcada para [YYYY-MM-DD].

Materiais disponíveis (usa exatamente estes nomes/links):
- Vídeos YouTube: [...]
- Slides / Resumos no Hub: [...]
- Fichas e Soluções no Hub: [...]
- Quizzes / Simuladores: [...]
- Exames anteriores: [...]
- Armadilhas / notas do professor: [...]

Regras críticas:
1. Devolve APENAS o JSON válido pronto a guardar em data/guides/<guide_id>.json.
2. Organiza as fases e passos na ordem pedagógica mais eficaz para aprender esta matéria.
3. Mantém todos os passos <= 50 min (vídeos <= 35 min puros; parte fichas longas em passos de 45-50 min) para encaixar em blocos inteiros 50-10.
4. Preenche "quickReviews" (4-6 sugestões para sobras de 15-30 min) e "referenceSheet" (resumo/fórmulas essenciais).
5. Inclui sempre o último passo como véspera ("isVespera": true, zero matéria nova).
```

---

## 5. Como Publicar um Novo Guia no LTDIA Hub (Fish)

1. Guardar o JSON em `data/guides/<guide_id>.json`.
2. Registar o guia em `data/guides/index.json` (aparece logo no painel de Moderação → Guias).
3. *(Opcional)* Adicionar `"guideId": "<guide_id>"` ao evento respetivo em `data/timeline.json` para ativar o popup automático no Hub e na cadeira.
4. Validar e publicar:

```fish
cd "/home/gabriel/OneDrive/!Iscte Sintra/zExtra e Projetos (uni)/LTDIA Hub"
python3 -m json.tool data/guides/<guide_id>.json >/dev/null && pub-sim "feat(guia): adicionar Ultimate Guia <guide_id>"
```
