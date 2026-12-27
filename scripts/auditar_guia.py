#!/usr/bin/env python3
"""
LTDIA Hub — Auditor Automático de Ultimate Guias v2.2 (Zero Dependências Externas)

Valida antes de publicar:
  1. JSON do Guia (`data/guides/<guide_id>.json`):
     - schemaVersion === 2, campos obrigatórios, zero ocorrências de "passo(s)" nos campos de texto visível,
       categorias `cat` válidas, IDs sequenciais `1..N`, `subs[].id` únicos, `quizKey` únicos,
       `estMinutes` dentro de 15..50, duração de vídeos <= 35m puros, `pdfs`/`solutions`/`consulta` bem formados,
       verificação de existência em disco para `links[].url` relativos, último bloco `isVespera: true` + `showQuizSummary: true`,
       simulação de empacotamento Pomodoro 50-10 e cruzamento com `data/guides/index.json` e `data/courses.json`.
  2. Opcionalmente, os 3 artefactos HTML e `data/<cadeira>.json`:
     - `--resumo`: `<section class="module-section"`, regra CSS real de `scroll-margin-top` associada a `.module-section`,
       deep link `?mod=` e sintaxe JS via `node --check`.
     - `--simulador`: `let totalPerguntas`, `limparEstadoTentativa`, `?mode=`, parser estrutural de objetos JS
       (suporta chaves com/sem aspas, qualquer ordem, PT/EN, opções string ou objeto) para equilíbrio de comprimento MC
       (aviso > 1.6×, erro > 1.9×), equilíbrio V/F (aviso > 65%, erro > 80% com >= 8 perguntas) e sintaxe JS via `node --check`.
     - `--fichas`: definição + invocação real de `stopTimer()` ao mudar de ficha, `data-open-label`, `?ficha=` e sintaxe JS via `node --check`.
     - `--course-json`: `numPerguntas > 0`, `suportaDarkMode: true`, `storageKey` das fichas separado do estado interno
       e integridade de todos os `simId` referenciados no Guia.

Uso:
  python3 scripts/auditar_guia.py data/guides/<guide_id>.json
  python3 scripts/auditar_guia.py data/guides/<guide_id>.json --resumo ... --simulador ... --fichas ... --course-json data/<cadeira>.json
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit

VALID_CATS = {"video", "slides", "ficha", "pratica", "quiz", "exame", "vespera"}
MC_OPT_KEYS = {"opcoes", "options", "opts", "alternativas", "choices", "respostas", "itens"}
MC_ANS_KEYS = {"correta", "correct", "resposta", "answer", "ans", "certa", "correctindex", "indicecorreto", "gabarito", "index"}
TYPE_KEYS = {"tipo", "type", "kind", "formato"}
OBJ_TEXT_KEYS = {"texto", "text", "label", "opcao", "option", "enunciado"}
OBJ_OK_KEYS = {"correta", "correct", "ok", "iscorrect", "certa"}


def parse_dur_minutes(dur_str: str) -> float:
    s = str(dur_str or "").lower()
    m = re.search(r"(\d+)\s*m(?:in)?(?:\s*(\d+)\s*s)?", s)
    if m:
        return int(m.group(1)) + (int(m.group(2) or 0) / 60.0)
    m2 = re.search(r"(\d+):(\d+)", s)
    if m2:
        return int(m2.group(1)) + (int(m2.group(2)) / 60.0)
    return 0.0


def simulate_pomodoro_blocks(steps: list[dict], pomo_cfg: dict) -> int:
    focus = int(pomo_cfg.get("focusMin") or 50)
    max_per = int(pomo_cfg.get("maxStepsPerBlock") or 2)
    blocks = 0
    cur_min = 0
    cur_cnt = 0
    for st in steps:
        est = int(st.get("estMinutes") or focus)
        if st.get("isVespera") or st.get("isExam") or est >= focus:
            if cur_cnt > 0:
                blocks += 1
                cur_min = 0
                cur_cnt = 0
            blocks += max(1, (est + focus - 1) // focus) if st.get("splittable") else 1
            continue
        if cur_cnt > 0 and (cur_cnt >= max_per or cur_min + est > focus):
            blocks += 1
            cur_min = 0
            cur_cnt = 0
        cur_min += est
        cur_cnt += 1
    if cur_cnt > 0:
        blocks += 1
    return blocks


def extract_inline_scripts(raw_html: str) -> list[str]:
    return [
        code for code in re.findall(r"<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>", raw_html, re.I)
        if code.strip()
    ]


def check_inline_js(html_path: Path, raw_html: str, errors: list[str], warnings: list[str]) -> list[str]:
    scripts = extract_inline_scripts(raw_html)
    if not scripts:
        warnings.append(f"[{html_path.name}] Nenhum <script> inline encontrado.")
        return []
    if not shutil.which("node"):
        warnings.append(f"[{html_path.name}] 'node' não encontrado — validação sintática dos <script> ignorada.")
        return scripts
    for idx, code in enumerate(scripts, 1):
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=False) as tf:
            tf.write(code)
            tmp_path = Path(tf.name)
        try:
            res = subprocess.run(["node", "--check", str(tmp_path)], capture_output=True, text=True)
            if res.returncode != 0:
                err_msg = (res.stderr or res.stdout).strip().splitlines()[:3]
                errors.append(f"[{html_path.name}] Erro de sintaxe JS no <script> #{idx}: {' | '.join(err_msg)}")
        finally:
            tmp_path.unlink(missing_ok=True)
    return scripts


def strip_js_comments(src: str) -> str:
    out: list[str] = []
    i, n = 0, len(src)
    in_str: str | None = None
    esc = False
    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""
        if in_str:
            out.append(ch)
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == in_str:
                in_str = None
            i += 1
            continue
        if ch == "/" and nxt == "/":
            i += 2
            while i < n and src[i] != "\n":
                i += 1
            continue
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (src[i] == "*" and src[i + 1] == "/"):
                i += 1
            i += 2
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
        out.append(ch)
        i += 1
    return "".join(out)


def _skip_ws(s: str, i: int) -> int:
    n = len(s)
    while i < n and s[i].isspace():
        i += 1
    return i


def _read_js_string(s: str, i: int) -> tuple[str, int]:
    quote = s[i]
    i += 1
    buf: list[str] = []
    n = len(s)
    while i < n:
        ch = s[i]
        if ch == "\\" and i + 1 < n:
            nxt = s[i + 1]
            escapes = {"n": "\n", "r": "\r", "t": "\t", "\\": "\\", "'": "'", '"': '"', "`": "`"}
            buf.append(escapes.get(nxt, nxt))
            i += 2
            continue
        if ch == quote:
            return "".join(buf), i + 1
        buf.append(ch)
        i += 1
    return "".join(buf), i


def _find_matching(s: str, i: int, open_ch: str, close_ch: str) -> int:
    depth = 0
    n = len(s)
    while i < n:
        ch = s[i]
        if ch in ("'", '"', "`"):
            _, i = _read_js_string(s, i)
            continue
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def _parse_js_value(s: str, i: int) -> tuple[object, int]:
    i = _skip_ws(s, i)
    n = len(s)
    if i >= n:
        return None, i
    ch = s[i]
    if ch in ("'", '"', "`"):
        return _read_js_string(s, i)
    if ch == "[":
        end = _find_matching(s, i, "[", "]")
        if end < 0:
            return None, n
        arr: list[object] = []
        j = _skip_ws(s, i + 1)
        while j < end:
            val, j = _parse_js_value(s, j)
            arr.append(val)
            j = _skip_ws(s, j)
            if j < end and s[j] == ",":
                j = _skip_ws(s, j + 1)
            else:
                break
        return arr, end + 1
    if ch == "{":
        end = _find_matching(s, i, "{", "}")
        if end < 0:
            return None, n
        obj = _parse_js_object(s[i + 1:end])
        return obj, end + 1
    # Primitive token up to comma or closing brace/bracket
    start = i
    depth_p = 0
    while i < n:
        c = s[i]
        if c in ("'", '"', "`"):
            _, i = _read_js_string(s, i)
            continue
        if c == "(":
            depth_p += 1
        elif c == ")":
            depth_p = max(0, depth_p - 1)
        elif depth_p == 0 and c in (",", "}", "]"):
            break
        i += 1
    tok = s[start:i].strip()
    if tok == "true":
        return True, i
    if tok == "false":
        return False, i
    if tok in ("null", "undefined"):
        return None, i
    if re.match(r"^-?\d+$", tok):
        return int(tok), i
    if re.match(r"^-?\d+\.\d+$", tok):
        return float(tok), i
    return tok, i


def _parse_js_object(body: str) -> dict[str, object] | None:
    res: dict[str, object] = {}
    i, n = 0, len(body)
    while i < n:
        i = _skip_ws(body, i)
        if i >= n:
            break
        if body[i] in ("'", '"'):
            key, i = _read_js_string(body, i)
        else:
            m = re.match(r"[A-Za-z_$][A-Za-z0-9_$]*", body[i:])
            if not m:
                return None
            key = m.group(0)
            i += len(key)
        i = _skip_ws(body, i)
        if i >= n or body[i] != ":":
            return None
        val, i = _parse_js_value(body, i + 1)
        res[key.lower()] = val
        i = _skip_ws(body, i)
        if i < n and body[i] == ",":
            i += 1
    return res if res else None


def extract_js_question_objects(scripts: list[str]) -> list[dict[str, object]]:
    """Extrai todos os literais de objeto JS que se pareçam com perguntas (MC ou V/F)."""
    found: list[dict[str, object]] = []
    for raw_code in scripts:
        code = strip_js_comments(raw_code)
        i, n = 0, len(code)
        while i < n:
            ch = code[i]
            if ch in ("'", '"', "`"):
                _, i = _read_js_string(code, i)
                continue
            if ch == "{":
                end = _find_matching(code, i, "{", "}")
                if end > i and (end - i) < 12000:
                    snippet = code[i + 1:end]
                    if re.search(r"""(?:['"]?(?:opcoes|options|opts|alternativas|choices|respostas|correta|correct|resposta|answer|ans|certa|tipo|type)['"]?)\s*:""", snippet, re.I):
                        obj = _parse_js_object(snippet)
                        if isinstance(obj, dict):
                            has_opts = any(k in obj and isinstance(obj[k], list) for k in MC_OPT_KEYS)
                            has_ans = any(k in obj for k in MC_ANS_KEYS)
                            has_type = any(k in obj for k in TYPE_KEYS)
                            if has_opts or (has_ans and has_type):
                                found.append(obj)
                                i = end + 1
                                continue
            i += 1
    return found


def collect_visible_strings_from_guide(data: dict) -> list[str]:
    texts: list[str] = []
    for k in ("title", "subtitle", "referenceSheetTitle"):
        if isinstance(data.get(k), str):
            texts.append(data[k])
    for qr in data.get("quickReviews") or []:
        if isinstance(qr, str):
            texts.append(qr)
    for sec in data.get("referenceSheet") or []:
        if isinstance(sec, dict):
            if isinstance(sec.get("title"), str):
                texts.append(sec["title"])
            for it in sec.get("items") or []:
                if isinstance(it, str):
                    texts.append(it)
    for ph in data.get("phases") or []:
        if isinstance(ph, dict):
            for k in ("title", "shortTitle"):
                if isinstance(ph.get(k), str):
                    texts.append(ph[k])
    for st in data.get("steps") or []:
        if not isinstance(st, dict):
            continue
        for k in ("title", "desc", "alert", "badge", "shortLabel", "quizPlaceholder"):
            if isinstance(st.get(k), str):
                texts.append(st[k])
        for sub in st.get("subs") or []:
            if isinstance(sub, dict) and isinstance(sub.get("text"), str):
                texts.append(sub["text"])
        for vid in st.get("videos") or []:
            if isinstance(vid, dict):
                for k in ("title", "note"):
                    if isinstance(vid.get(k), str):
                        texts.append(vid[k])
        for grp in ("pdfs", "solutions", "consulta", "links"):
            for item in st.get(grp) or []:
                if isinstance(item, dict) and isinstance(item.get("label"), str):
                    texts.append(item["label"])
    return texts


def audit_guide_json(guide_path: Path, repo_root: Path | None, errors: list[str], warnings: list[str], infos: list[str]) -> dict | None:
    try:
        raw_text = guide_path.read_text(encoding="utf-8")
        data = json.loads(raw_text)
    except Exception as exc:
        errors.append(f"[JSON] Falha ao ler/parsear {guide_path}: {exc}")
        return None

    if data.get("schemaVersion") != 2:
        errors.append(f"[JSON] schemaVersion deve ser 2 (atual: {data.get('schemaVersion')!r}).")

    for req_key in ("guideId", "courseId", "section", "title", "examDate", "pomodoroDefaults", "quickReviews", "phases", "steps"):
        if req_key not in data or data[req_key] in (None, "", []):
            errors.append(f"[JSON] Campo obrigatório em falta ou vazio: '{req_key}'.")

    guide_id = str(data.get("guideId") or "")
    course_id = str(data.get("courseId") or "")
    if guide_id in ("template", "_template"):
        warnings.append("[JSON] guideId é 'template' (não atribui +5 pts no Pódio — normal apenas para o modelo).")

    if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(data.get("examDate") or "")):
        errors.append(f"[JSON] examDate inválido (esperado AAAA-MM-DD): {data.get('examDate')!r}.")

    # Verificar zero ocorrências de "passo(s)" apenas nos campos de texto visível ao aluno
    visible_blob = "\n".join(collect_visible_strings_from_guide(data))
    passo_hits = re.findall(r"\bpassos?\b", visible_blob, re.I)
    if passo_hits:
        errors.append(f"[JSON] Encontrada(s) {len(passo_hits)} ocorrência(s) de 'passo(s)' em texto visível — substituir por 'Bloco(s)'.")

    qr = data.get("quickReviews") or []
    if not (4 <= len(qr) <= 8):
        warnings.append(f"[JSON] quickReviews tem {len(qr)} sugestões (recomendado: 4 a 6).")

    phases = data.get("phases") or []
    phase_ids = {p.get("id") for p in phases if isinstance(p, dict) and p.get("id")}
    steps = data.get("steps") or []
    seen_subs: set[str] = set()
    seen_quiz_keys: set[str] = set()

    for idx, st in enumerate(steps, 1):
        sid = st.get("id")
        if sid != idx:
            errors.append(f"[JSON] steps[{idx-1}].id={sid!r} não é sequencial (esperado {idx}).")
        cat = st.get("cat")
        if cat not in VALID_CATS:
            errors.append(f"[JSON] Bloco {sid}: categoria cat={cat!r} inválida.")
        if st.get("phase") not in phase_ids:
            errors.append(f"[JSON] Bloco {sid}: phase={st.get('phase')!r} não existe em phases[].")

        est = st.get("estMinutes")
        if not isinstance(est, (int, float)) or est < 15:
            errors.append(f"[JSON] Bloco {sid}: estMinutes={est!r} inválido (mínimo 15 min).")
        elif est > 50 and not (cat == "exame" and st.get("splittable")):
            errors.append(f"[JSON] Bloco {sid}: estMinutes={est} > 50 min sem ser exame com splittable: true.")

        if cat == "video":
            vids = st.get("videos") or []
            total_v = sum(parse_dur_minutes(v.get("dur", "")) for v in vids)
            if total_v > 35.5:
                warnings.append(f"[JSON] Bloco {sid}: soma dos vídeos = {total_v:.1f} min (> 35 min recomendados num bloco 50-10).")

        for grp in ("pdfs", "solutions", "consulta"):
            for ref in st.get(grp) or []:
                if not isinstance(ref, dict) or not str(ref.get("file") or "").strip() or not str(ref.get("label") or "").strip():
                    errors.append(f"[JSON] Bloco {sid}: entrada incompleta em '{grp}' (exige 'file' e 'label').")

        for lk in st.get("links") or []:
            if not isinstance(lk, dict) or not str(lk.get("url") or "").strip() or not str(lk.get("label") or "").strip():
                errors.append(f"[JSON] Bloco {sid}: entrada incompleta em 'links' (exige 'label' e 'url').")
                continue
            url = str(lk["url"]).strip()
            if repo_root and not re.match(r"^(?:https?:|mailto:|#)", url, re.I):
                rel_clean = urlsplit(url).path.lstrip("/")
                if rel_clean and not (repo_root / rel_clean).is_file():
                    errors.append(f"[JSON] Bloco {sid}: link relativo aponta para ficheiro inexistente no repo: '{rel_clean}'.")

        qk = st.get("quizKey")
        if qk:
            if qk in seen_quiz_keys:
                errors.append(f"[JSON] quizKey duplicada: '{qk}' (Bloco {sid}).")
            seen_quiz_keys.add(qk)

        subs = st.get("subs") or []
        if not subs:
            errors.append(f"[JSON] Bloco {sid}: subs[] vazio.")
        for sub in subs:
            sub_id = str(sub.get("id") or "")
            if not sub_id:
                errors.append(f"[JSON] Bloco {sid}: sub-item sem id.")
            elif sub_id in seen_subs:
                errors.append(f"[JSON] subs[].id duplicado: '{sub_id}'.")
            else:
                seen_subs.add(sub_id)

    if steps:
        last = steps[-1]
        if last.get("cat") != "vespera" or not last.get("isVespera"):
            errors.append("[JSON] Último bloco deve ter cat='vespera' e isVespera=true.")
        if not last.get("showQuizSummary"):
            warnings.append("[JSON] Último bloco (véspera) não tem showQuizSummary: true.")

    pomo_blocks = simulate_pomodoro_blocks(steps, data.get("pomodoroDefaults") or {})
    total_min = sum(int(s.get("estMinutes") or 0) for s in steps)
    infos.append(
        f"[JSON] {guide_id} ({course_id.upper()}): {len(phases)} fases, {len(steps)} atividades, "
        f"{pomo_blocks} blocos Pomodoro 50-10 estimados ({total_min / 60:.1f}h líquidas), {len(seen_quiz_keys)} quizKey(s)."
    )

    if repo_root:
        courses_p = repo_root / "data/courses.json"
        if courses_p.is_file():
            try:
                courses = json.loads(courses_p.read_text(encoding="utf-8"))
                cids = {c.get("id") for c in courses if isinstance(c, dict)}
                if cids and course_id not in cids:
                    errors.append(f"[JSON] courseId='{course_id}' não existe em data/courses.json.")
            except Exception:
                pass

        idx_p = repo_root / "data/guides/index.json"
        if idx_p.is_file():
            try:
                idx_list = json.loads(idx_p.read_text(encoding="utf-8"))
                entry = next((x for x in idx_list if isinstance(x, dict) and x.get("guideId") == guide_id), None)
                if not entry:
                    warnings.append(f"[index.json] guideId='{guide_id}' ainda não está registado em data/guides/index.json.")
                elif entry.get("totalBlocks") and int(entry["totalBlocks"]) != pomo_blocks:
                    warnings.append(
                        f"[index.json] totalBlocks={entry['totalBlocks']} difere do empacotamento simulado ({pomo_blocks})."
                    )
            except Exception as exc:
                errors.append(f"[index.json] JSON inválido: {exc}")

    return data


def audit_resumo_html(path: Path, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    raw = path.read_text(encoding="utf-8")
    check_inline_js(path, raw, errors, warnings)
    sections = re.findall(r'<section[^>]+class="[^"]*\bmodule-section\b[^"]*"', raw, re.I)
    if not sections:
        errors.append(f"[{path.name}] Faltam secções `<section class=\"module-section\" data-module=\"mX\">`.")

    # Verificar rigorosamente nos blocos <style> se uma regra que inclua `.module-section` declara `scroll-margin-top`
    style_blocks = re.findall(r"<style[^>]*>([\s\S]*?)</style>", raw, re.I)
    has_module_scroll_margin = False
    for css in style_blocks:
        css_clean = re.sub(r"/\*[\s\S]*?\*/", "", css)
        for sel, decl in re.findall(r"([^{}@]+)\{([^{}]+)\}", css_clean):
            if re.search(r"\.module-section\b", sel) and re.search(r"\bscroll-margin-top\s*:", decl, re.I):
                has_module_scroll_margin = True
                break
        if has_module_scroll_margin:
            break
    if not has_module_scroll_margin:
        errors.append(f"[{path.name}] Falta `scroll-margin-top` numa regra CSS aplicada a `.module-section` (barra sticky tapa âncoras).")

    if "mod" not in raw or "URLSearchParams" not in raw:
        warnings.append(f"[{path.name}] Deep link `?mod=mX` não detetado via URLSearchParams.")
    infos.append(f"[Resumo] {path.name}: {len(raw)/1024:.1f} KB, {len(sections)} secções `.module-section`.")


def _extract_mc_options_and_correct(obj: dict[str, object]) -> tuple[list[str], int] | None:
    opts_raw = None
    for k in MC_OPT_KEYS:
        if k in obj and isinstance(obj[k], list):
            opts_raw = obj[k]
            break
    if not opts_raw or len(opts_raw) < 3:
        return None

    # Caso 1: lista de objetos { texto/text: "...", correta/correct: true }
    if all(isinstance(x, dict) for x in opts_raw):
        texts: list[str] = []
        corr_idx = -1
        for idx, item in enumerate(opts_raw):
            txt = ""
            for tk in OBJ_TEXT_KEYS:
                if tk in item and isinstance(item[tk], str):
                    txt = item[tk].strip()
                    break
            texts.append(txt)
            for ok in OBJ_OK_KEYS:
                if item.get(ok) is True:
                    corr_idx = idx
        if corr_idx >= 0 and all(texts):
            return texts, corr_idx
        return None

    # Caso 2: lista de strings + campo resposta/correta
    if not all(isinstance(x, str) for x in opts_raw):
        return None
    texts = [str(x).strip() for x in opts_raw]
    ans_val = None
    for ak in MC_ANS_KEYS:
        if ak in obj and obj[ak] is not None:
            ans_val = obj[ak]
            break
    if ans_val is None or isinstance(ans_val, bool):
        return None

    if isinstance(ans_val, int):
        if 0 <= ans_val < len(texts):
            return texts, ans_val
        return None
    if isinstance(ans_val, str):
        a = ans_val.strip()
        if len(a) == 1 and a.upper() in "ABCDE":
            idx = ord(a.upper()) - ord("A")
            if 0 <= idx < len(texts):
                return texts, idx
        if a.isdigit():
            idx = int(a)
            if 0 <= idx < len(texts):
                return texts, idx
        for idx, t in enumerate(texts):
            if t == a:
                return texts, idx
    return None


def _extract_vf_answer(obj: dict[str, object]) -> bool | None:
    qtype = ""
    for tk in TYPE_KEYS:
        if tk in obj and isinstance(obj[tk], str):
            qtype = obj[tk].strip().lower()
            break
    is_vf_type = qtype in ("vf", "v/f", "tf", "t/f", "bool", "boolean", "verdadeiro_falso")

    ans_val = None
    for ak in MC_ANS_KEYS:
        if ak in obj and obj[ak] is not None:
            ans_val = obj[ak]
            break

    if isinstance(ans_val, bool):
        return ans_val
    if is_vf_type and isinstance(ans_val, str):
        low = ans_val.strip().lower()
        if low in ("v", "true", "verdadeiro", "t"):
            return True
        if low in ("f", "false", "falso"):
            return False
    if is_vf_type and isinstance(ans_val, int) and ans_val in (0, 1):
        return ans_val == 0
    return None


def audit_simulador_html(path: Path, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    raw = path.read_text(encoding="utf-8")
    scripts = check_inline_js(path, raw, errors, warnings)
    if re.search(r"\bconst\s+totalPerguntas\b", raw):
        errors.append(f"[{path.name}] `const totalPerguntas` detetado — deve ser `let totalPerguntas` para permitir reiniciar sem reload.")
    if "limparEstadoTentativa" not in raw:
        warnings.append(f"[{path.name}] Função `limparEstadoTentativa()` não detetada.")
    if "URLSearchParams" not in raw or "mode" not in raw:
        warnings.append(f"[{path.name}] Deep link `?mode=mX|global|erros` não detetado.")

    objs = extract_js_question_objects(scripts)
    mc_count = 0
    warn_bias = 0
    err_bias = 0
    vf_true = 0
    vf_false = 0

    for obj in objs:
        mc = _extract_mc_options_and_correct(obj)
        if mc is not None:
            mc_count += 1
            opts, corr_idx = mc
            c_len = len(opts[corr_idx])
            others = [len(o) for i, o in enumerate(opts) if i != corr_idx]
            avg_other = sum(others) / max(1, len(others))
            if avg_other > 0:
                ratio = c_len / avg_other
                if ratio > 1.9:
                    err_bias += 1
                elif ratio > 1.6:
                    warn_bias += 1
            continue

        vf = _extract_vf_answer(obj)
        if vf is True:
            vf_true += 1
        elif vf is False:
            vf_false += 1

    if mc_count == 0:
        warnings.append(f"[{path.name}] Nenhuma pergunta MC reconhecida pelo parser estrutural — verificar esquema do banco de perguntas.")
    if err_bias:
        errors.append(f"[{path.name}] Viés grave de comprimento em {err_bias} pergunta(s) MC (opção correta > 1.9× distratores).")
    elif warn_bias:
        warnings.append(f"[{path.name}] Viés moderado de comprimento em {warn_bias} pergunta(s) MC (opção correta > 1.6× distratores).")

    vf_total = vf_true + vf_false
    if vf_total >= 8:
        max_share = max(vf_true, vf_false) / vf_total
        if max_share > 0.80:
            errors.append(f"[{path.name}] Desequilíbrio grave V/F ({vf_true} V vs. {vf_false} F · {max_share*100:.0f}%).")
        elif max_share > 0.65:
            warnings.append(f"[{path.name}] Desequilíbrio moderado V/F ({vf_true} V vs. {vf_false} F · {max_share*100:.0f}%).")

    infos.append(
        f"[Simulador] {path.name}: {len(raw)/1024:.1f} KB, {mc_count} MC analisadas "
        f"(>1.6×: {warn_bias}, >1.9×: {err_bias}), {vf_total} V/F ({vf_true}V/{vf_false}F)."
    )


def audit_fichas_html(path: Path, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    raw = path.read_text(encoding="utf-8")
    scripts = check_inline_js(path, raw, errors, warnings)
    js_blob = strip_js_comments("\n".join(scripts))

    stop_calls = re.findall(r"\bstopTimer\s*\(", js_blob)
    if len(stop_calls) < 2:
        errors.append(f"[{path.name}] `stopTimer()` não definido ou não invocado — risco de temporizador órfão ao mudar de ficha.")
    else:
        # Confirmar chamada de stopTimer dentro da rotina de troca de ficha se existir showFicha/selectFicha/switchFicha
        m_fn = re.search(r"function\s+(?:show|select|switch|open)Ficha\s*\([^)]*\)\s*\{", js_blob)
        if m_fn:
            open_idx = js_blob.find("{", m_fn.start())
            close_idx = _find_matching(js_blob, open_idx, "{", "}")
            if close_idx > open_idx and "stopTimer(" not in js_blob[open_idx:close_idx]:
                errors.append(f"[{path.name}] Rotina de troca de ficha detetada sem chamada a `stopTimer()` (risco de alerta em fundo).")

    if "data-open-label" not in raw:
        warnings.append(f"[{path.name}] `data-open-label` não encontrado nos toggles anti-spoiler (risco de apagar rótulos específicos).")
    if "URLSearchParams" not in raw or "ficha" not in raw:
        warnings.append(f"[{path.name}] Deep link `?ficha=mX|global|desenv` não detetado.")
    infos.append(f"[Fichas] {path.name}: {len(raw)/1024:.1f} KB validado.")


def audit_course_json(path: Path, guide_data: dict | None, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    try:
        parsed = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"[{path.name}] JSON inválido: {exc}")
        return

    if isinstance(parsed, list):
        items = parsed
    elif isinstance(parsed, dict) and isinstance(parsed.get("simuladores"), list):
        items = parsed["simuladores"]
    else:
        errors.append(f"[{path.name}] Esperada lista JSON (ou objeto com 'simuladores[]').")
        return

    sim_ids = {it.get("id") for it in items if isinstance(it, dict) and it.get("id")}
    for it in items:
        if not isinstance(it, dict):
            continue
        sid = str(it.get("id") or "")
        cam = str(it.get("caminho") or "")
        if "ficha" in sid.lower() or "ficha" in cam.lower():
            sk = str(it.get("storageKey") or "")
            if sk.endswith("_state"):
                errors.append(f"[{path.name}] Ficha '{sid}' usa storageKey='{sk}' — deve ficar separado do estado interno de rascunhos.")
        elif "simulador" in sid.lower() or "moodle" in sid.lower():
            if not isinstance(it.get("numPerguntas"), int) or it.get("numPerguntas", 0) <= 0:
                warnings.append(f"[{path.name}] Simulador '{sid}' tem numPerguntas={it.get('numPerguntas')!r} (mostrará 'N.º N/D').")
        if it.get("suportaDarkMode") is False:
            warnings.append(f"[{path.name}] Item '{sid}' tem suportaDarkMode=false.")

    if guide_data:
        for st in guide_data.get("steps") or []:
            gsid = st.get("simId")
            if gsid and gsid not in sim_ids:
                errors.append(f"[{path.name}] Bloco {st.get('id')} referencia simId='{gsid}' que não existe em {path.name}.")

    infos.append(f"[Course JSON] {path.name}: {len(items)} registo(s) verificado(s).")


def main() -> int:
    ap = argparse.ArgumentParser(description="Auditor automático de Ultimate Guias v2.2 do LTDIA Hub.")
    ap.add_argument("guide_json", type=Path, help="Caminho para data/guides/<guide_id>.json")
    ap.add_argument("--resumo", type=Path, default=None, help="HTML do Resumo Completo (opcional)")
    ap.add_argument("--simulador", type=Path, default=None, help="HTML do Simulador Moodle (opcional)")
    ap.add_argument("--fichas", type=Path, default=None, help="HTML das Fichas de Treino (opcional)")
    ap.add_argument("--course-json", type=Path, default=None, help="Caminho para data/<cadeira>.json (opcional)")
    args = ap.parse_args()

    errors: list[str] = []
    warnings: list[str] = []
    infos: list[str] = []

    gp_res = args.guide_json.resolve()
    repo_root = gp_res.parent.parent.parent if gp_res.parent.name == "guides" and gp_res.parent.parent.name == "data" else Path.cwd()
    guide_data = audit_guide_json(args.guide_json, repo_root, errors, warnings, infos)

    if args.resumo:
        audit_resumo_html(args.resumo, errors, warnings, infos)
    if args.simulador:
        audit_simulador_html(args.simulador, errors, warnings, infos)
    if args.fichas:
        audit_fichas_html(args.fichas, errors, warnings, infos)
    if args.course_json:
        audit_course_json(args.course_json, guide_data, errors, warnings, infos)

    print("=== RESUMO DA AUDITORIA ===")
    for line in infos:
        print("  [INFO]", line)
    for line in warnings:
        print("  [AVISO]", line)
    for line in errors:
        print("  [ERRO]", line)

    if errors:
        print(f"\nFALHOU: {len(errors)} erro(s), {len(warnings)} aviso(s).")
        return 1
    print(f"\nAPROVADO: 0 erros, {len(warnings)} aviso(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
