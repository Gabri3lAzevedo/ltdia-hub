#!/usr/bin/env python3
"""
LTDIA Hub — Auditor Automático de Ultimate Guias v2.1 (Zero Dependências Externas)

Valida antes de publicar:
  1. JSON do Guia (`data/guides/<guide_id>.json`):
     - schemaVersion === 2, campos obrigatórios, zero ocorrências de "passo", categorias `cat` válidas,
       IDs sequenciais `1..N`, `subs[].id` únicos, `quizKey` únicos, `estMinutes` dentro de 15..50,
       duração de vídeos <= 35m puros, último bloco `isVespera: true` + `showQuizSummary: true`,
       simulação de empacotamento Pomodoro 50-10 e verificação opcional contra `data/guides/index.json` e `data/courses.json`.
  2. Opcionalmente, os 3 artefactos HTML e `data/<cadeira>.json`:
     - `--resumo`: `<section class="module-section"`, `scroll-margin-top`, `?mod=` e sintaxe JS via `node --check`.
     - `--simulador`: `let totalPerguntas`, `limparEstadoTentativa`, `?mode=`, equilíbrio de comprimento nas opções MC
       (aviso > 1.6x, erro > 1.9x), equilíbrio V/F e sintaxe JS via `node --check`.
     - `--fichas`: `stopTimer()` ao trocar de ficha, `data-open-label`, `?ficha=` e sintaxe JS via `node --check`.
     - `--course-json`: `numPerguntas > 0`, `suportaDarkMode: true` e `storageKey` das fichas separado do array de tentativas.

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

VALID_CATS = {"video", "slides", "ficha", "pratica", "quiz", "exame", "vespera"}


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


def check_inline_js(html_path: Path, errors: list[str], warnings: list[str]) -> None:
    if not shutil.which("node"):
        warnings.append(f"[{html_path.name}] 'node' não encontrado — validação sintática dos <script> ignorada.")
        return
    raw = html_path.read_text(encoding="utf-8")
    scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>", raw, re.I)
    if not scripts:
        warnings.append(f"[{html_path.name}] Nenhum <script> inline encontrado.")
        return
    for idx, code in enumerate(scripts, 1):
        if not code.strip():
            continue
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

    # Verificar zero ocorrências de "passo" no texto visível
    passo_hits = re.findall(r"\bpassos?\b", raw_text, re.I)
    if passo_hits:
        errors.append(f"[JSON] Encontrada(s) {len(passo_hits)} ocorrência(s) da palavra 'passo(s)' — substituir por 'Bloco(s)'.")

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
    check_inline_js(path, errors, warnings)
    sections = re.findall(r'<section[^>]+class="[^"]*\bmodule-section\b[^"]*"', raw, re.I)
    if not sections:
        errors.append(f"[{path.name}] Faltam secções `<section class=\"module-section\" data-module=\"mX\">`.")
    if not re.search(r"\.module-section[^{]*\{[^}]*scroll-margin-top|scroll-margin-top[^{]*\.module-section", raw, re.S):
        if "scroll-margin-top" not in raw or ".module-section" not in raw:
            errors.append(f"[{path.name}] Falta `scroll-margin-top` aplicado a `.module-section` (barra sticky tapa âncoras).")
    if "mod" not in raw or "URLSearchParams" not in raw:
        warnings.append(f"[{path.name}] Deep link `?mod=mX` não detetado via URLSearchParams.")
    infos.append(f"[Resumo] {path.name}: {len(raw)/1024:.1f} KB, {len(sections)} secções `.module-section`.")


def audit_simulador_html(path: Path, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    raw = path.read_text(encoding="utf-8")
    check_inline_js(path, errors, warnings)
    if re.search(r"\bconst\s+totalPerguntas\b", raw):
        errors.append(f"[{path.name}] `const totalPerguntas` detetado — deve ser `let totalPerguntas` para permitir reiniciar sem reload.")
    if "limparEstadoTentativa" not in raw:
        warnings.append(f"[{path.name}] Função `limparEstadoTentativa()` não detetada.")
    if "URLSearchParams" not in raw or "mode" not in raw:
        warnings.append(f"[{path.name}] Deep link `?mode=mX|global|erros` não detetado.")

    # Heurística de viés de comprimento em perguntas MC declaradas como objetos JS
    mc_blocks = re.findall(
        r"opcoes\s*:\s*\[([\s\S]*?)\]\s*,\s*(?:correta|resposta)\s*:\s*(\d+)",
        raw,
    )
    warn_bias = 0
    err_bias = 0
    for opts_raw, corr_str in mc_blocks:
        opts = [m.group(2) for m in re.finditer(r"""(['"])((?:\\.|(?!\1).)*)\1""", opts_raw)]
        corr_idx = int(corr_str)
        if len(opts) >= 3 and 0 <= corr_idx < len(opts):
            c_len = len(opts[corr_idx].strip())
            others = [len(o.strip()) for i, o in enumerate(opts) if i != corr_idx]
            avg_other = sum(others) / max(1, len(others))
            if avg_other > 0:
                ratio = c_len / avg_other
                if ratio > 1.9:
                    err_bias += 1
                elif ratio > 1.6:
                    warn_bias += 1
    if err_bias:
        errors.append(f"[{path.name}] Viés grave de comprimento em {err_bias} pergunta(s) MC (opção correta > 1.9× distratores).")
    elif warn_bias:
        warnings.append(f"[{path.name}] Viés moderado de comprimento em {warn_bias} pergunta(s) MC (opção correta > 1.6× distratores).")

    infos.append(f"[Simulador] {path.name}: {len(raw)/1024:.1f} KB, {len(mc_blocks)} perguntas MC analisadas p/ equilíbrio.")


def audit_fichas_html(path: Path, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    raw = path.read_text(encoding="utf-8")
    check_inline_js(path, errors, warnings)
    if "stopTimer" not in raw:
        errors.append(f"[{path.name}] `stopTimer()` não encontrado — risco de temporizador órfão ao mudar de ficha.")
    if "data-open-label" not in raw:
        warnings.append(f"[{path.name}] `data-open-label` não encontrado nos toggles anti-spoiler (risco de apagar rótulos específicos).")
    if "URLSearchParams" not in raw or "ficha" not in raw:
        warnings.append(f"[{path.name}] Deep link `?ficha=mX|global|desenv` não detetado.")
    infos.append(f"[Fichas] {path.name}: {len(raw)/1024:.1f} KB validado.")


def audit_course_json(path: Path, guide_data: dict | None, errors: list[str], warnings: list[str], infos: list[str]) -> None:
    try:
        items = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"[{path.name}] JSON inválido: {exc}")
        return
    if not isinstance(items, list):
        errors.append(f"[{path.name}] Esperada uma lista JSON de simuladores.")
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
    ap = argparse.ArgumentParser(description="Auditor automático de Ultimate Guias v2.1 do LTDIA Hub.")
    ap.add_argument("guide_json", type=Path, help="Caminho para data/guides/<guide_id>.json")
    ap.add_argument("--resumo", type=Path, default=None, help="HTML do Resumo Completo (opcional)")
    ap.add_argument("--simulador", type=Path, default=None, help="HTML do Simulador Moodle (opcional)")
    ap.add_argument("--fichas", type=Path, default=None, help="HTML das Fichas de Treino (opcional)")
    ap.add_argument("--course-json", type=Path, default=None, help="Caminho para data/<cadeira>.json (opcional)")
    args = ap.parse_args()

    errors: list[str] = []
    warnings: list[str] = []
    infos: list[str] = []

    repo_root = args.guide_json.resolve().parent.parent.parent if args.guide_json.resolve().parent.name == "guides" else Path.cwd()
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
