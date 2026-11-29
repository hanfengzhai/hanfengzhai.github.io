#!/usr/bin/env python3
"""Domain-agnostic QA & Hygiene Auditor for Interactive Educational Slide Decks.

Usage:
    python3 scripts/edu_slides/audit_deck.py [--deck <slug>] [--node <path>]

If --deck is omitted, scans all decks under file/teaching/tools/ excluding _engine.
Exits 0 only when all hard checks pass.
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple


# ---------------------------------------------------------------------------
# Helpers: Comment Stripping (Line-Number Preserving)
# ---------------------------------------------------------------------------


def strip_css_comments_keep_lines(text: str) -> str:
    """Replace CSS /* ... */ comments with spaces while keeping all newlines."""
    def _repl(match: re.Match[str]) -> str:
        return re.sub(r"[^\n]", " ", match.group(0))
    return re.sub(r"/\*.*?\*/", _repl, text, flags=re.S)


def strip_html_comments_keep_lines(text: str) -> str:
    """Replace HTML <!-- ... --> comments with spaces while keeping newlines."""
    def _repl(match: re.Match[str]) -> str:
        return re.sub(r"[^\n]", " ", match.group(0))
    return re.sub(r"<!--.*?-->", _repl, text, flags=re.S)


def strip_js_comments_keep_lines(text: str) -> str:
    """Strip JS // and /* */ comments without touching string/template literals."""
    out: List[str] = []
    i = 0
    n = len(text)
    state = "code"  # code | sq | dq | tpl | line_comment | block_comment
    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if state == "code":
            if ch == "/" and nxt == "/":
                out.append("  ")
                i += 2
                state = "line_comment"
            elif ch == "/" and nxt == "*":
                out.append("  ")
                i += 2
                state = "block_comment"
            elif ch == "'":
                out.append(ch)
                i += 1
                state = "sq"
            elif ch == '"':
                out.append(ch)
                i += 1
                state = "dq"
            elif ch == "`":
                out.append(ch)
                i += 1
                state = "tpl"
            else:
                out.append(ch)
                i += 1
        elif state == "line_comment":
            if ch == "\n":
                out.append("\n")
                state = "code"
            else:
                out.append(" ")
            i += 1
        elif state == "block_comment":
            if ch == "*" and nxt == "/":
                out.append("  ")
                i += 2
                state = "code"
            else:
                out.append("\n" if ch == "\n" else " ")
                i += 1
        elif state == "sq":
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
            else:
                if ch == "'":
                    state = "code"
                i += 1
        elif state == "dq":
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
            else:
                if ch == '"':
                    state = "code"
                i += 1
        elif state == "tpl":
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
            else:
                if ch == "`":
                    state = "code"
                i += 1
    return "".join(out)


def extract_js_string_literals(text: str) -> List[Tuple[int, str]]:
    """Return list of (start_line_1based, raw_literal_body) for JS strings/templates."""
    results: List[Tuple[int, str]] = []
    i = 0
    n = len(text)
    line = 1
    state = "code"
    buf: List[str] = []
    start_line = 1
    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if state == "code":
            if ch == "/" and nxt == "/":
                state = "line_comment"
                i += 2
                continue
            if ch == "/" and nxt == "*":
                state = "block_comment"
                i += 2
                continue
            if ch in ("'", '"', "`"):
                state = ch
                start_line = line
                buf = []
                i += 1
                continue
            if ch == "\n":
                line += 1
            i += 1
        elif state == "line_comment":
            if ch == "\n":
                line += 1
                state = "code"
            i += 1
        elif state == "block_comment":
            if ch == "*" and nxt == "/":
                state = "code"
                i += 2
                continue
            if ch == "\n":
                line += 1
            i += 1
        else:
            quote = state
            if ch == "\\" and i + 1 < n:
                buf.append(ch)
                buf.append(nxt)
                if nxt == "\n":
                    line += 1
                i += 2
                continue
            if ch == quote:
                results.append((start_line, "".join(buf)))
                state = "code"
                i += 1
                continue
            if ch == "\n":
                line += 1
            buf.append(ch)
            i += 1
    return results


def line_number_at(text: str, offset: int) -> int:
    return text.count("\n", 0, offset) + 1


# ---------------------------------------------------------------------------
# Deck Discovery & Data Loading
# ---------------------------------------------------------------------------


def discover_decks(tools_dir: Path, requested_deck: Optional[str]) -> Tuple[List[Path], List[str]]:
    if requested_deck:
        candidate = tools_dir / requested_deck
        if not candidate.is_dir():
            raise FileNotFoundError(f"Deck directory not found: {candidate}")
        return [candidate], []
    decks: List[Path] = []
    skipped_legacy: List[str] = []
    if tools_dir.is_dir():
        for entry in sorted(tools_dir.iterdir()):
            if not entry.is_dir():
                continue
            if entry.name.startswith("_") or entry.name.startswith("."):
                continue
            idx_html = entry / "index.html"
            if not idx_html.is_file():
                continue
            html_text = idx_html.read_text(encoding="utf-8", errors="ignore")
            if "../_engine/" in html_text or "_engine/js/deck-engine.js" in html_text:
                decks.append(entry)
            else:
                skipped_legacy.append(entry.name)
    return decks, skipped_legacy


def find_deck_data_file(deck_dir: Path) -> Optional[Path]:
    candidates = [
        deck_dir / "js" / "data" / "deck-data.js",
        deck_dir / "js" / "deck-data.js",
    ]
    for path in candidates:
        if path.is_file():
            return path
    return None


def find_lab_files(deck_dir: Path) -> List[Path]:
    labs_dir = deck_dir / "js" / "labs"
    if labs_dir.is_dir():
        return sorted(labs_dir.glob("*.js"))
    js_dir = deck_dir / "js"
    if js_dir.is_dir():
        return sorted(
            p for p in js_dir.glob("*.js") if p.name != "deck-data.js"
        )
    return []


def load_deck_data_via_node(deck_data_path: Path, node_bin: str) -> Dict[str, Any]:
    """Safely evaluate deck-data.js in an isolated Node vm context and return JSON."""
    loader = (
        "const fs = require('fs');"
        "const vm = require('vm');"
        "const code = fs.readFileSync(process.argv[1], 'utf8');"
        "const win = {};"
        "const ctx = { window: win, globalThis: win, console };"
        "vm.runInNewContext(code, ctx, { filename: process.argv[1] });"
        "const data = (win.EduDeck && win.EduDeck.DECK_DATA)"
        "  || (win.EDU_DECK && win.EDU_DECK.DECK_DATA)"
        "  || win.EDU_DECK_DATA;"
        "if (!data) { console.error('No DECK_DATA exported'); process.exit(2); }"
        "process.stdout.write(JSON.stringify(data));"
    )
    proc = subprocess.run(
        [node_bin, "-e", loader, str(deck_data_path)],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError(
            f"Failed to load {deck_data_path} via {node_bin}: "
            f"{proc.stderr.strip() or proc.stdout.strip()}"
        )
    return json.loads(proc.stdout)


# ---------------------------------------------------------------------------
# Audit Checks
# ---------------------------------------------------------------------------


class AuditReport:
    def __init__(self) -> None:
        self.checks: List[Tuple[str, bool, str]] = []
        self.errors: List[str] = []
        self.warnings: List[str] = []

    def record(self, name: str, passed: bool, summary: str) -> None:
        self.checks.append((name, passed, summary))

    def error(self, msg: str) -> None:
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)


def check_js_syntax(
    repo_root: Path, engine_dir: Path, deck_dir: Path, node_bin: str, report: AuditReport
) -> None:
    js_files: List[Path] = []
    engine_js = engine_dir / "js"
    if engine_js.is_dir():
        js_files.extend(sorted(engine_js.glob("*.js")))
    deck_js = deck_dir / "js"
    if deck_js.is_dir():
        js_files.extend(sorted(deck_js.rglob("*.js")))

    failures = 0
    for jf in js_files:
        proc = subprocess.run(
            [node_bin, "--check", str(jf)],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            failures += 1
            rel = jf.relative_to(repo_root)
            err_msg = (proc.stderr or proc.stdout).strip().splitlines()[0] if (proc.stderr or proc.stdout).strip() else "syntax error"
            report.error(f"[js-syntax] {rel}: {err_msg}")

    passed = failures == 0 and len(js_files) > 0
    report.record(
        "a. JS syntax (node --check)",
        passed,
        f"{len(js_files) - failures}/{len(js_files)} files valid",
    )


def check_json_files(repo_root: Path, slug: str, report: AuditReport) -> None:
    targets = [
        repo_root / "scripts" / "edu_slides" / "templates" / "deck_template.json",
        repo_root / "scripts" / "edu_slides" / "blueprints" / f"{slug}.json",
    ]
    valid = 0
    failures = 0
    for path in targets:
        rel = path.relative_to(repo_root)
        if not path.is_file():
            failures += 1
            report.error(f"[json] Missing required JSON file: {rel}")
            continue
        try:
            json.loads(path.read_text(encoding="utf-8"))
            valid += 1
        except json.JSONDecodeError as exc:
            failures += 1
            report.error(f"[json] {rel}:{exc.lineno}: invalid JSON ({exc.msg})")
    report.record(
        "b. JSON validity",
        failures == 0,
        f"{valid}/{len(targets)} files valid",
    )


def check_lab_parity(
    repo_root: Path, deck_dir: Path, deck_data: Dict[str, Any], report: AuditReport
) -> None:
    slides = deck_data.get("slides") or []
    referenced: List[Tuple[int, str, str]] = []
    referenced_set = set()
    for idx, slide in enumerate(slides, start=1):
        lab_id = slide.get("labId")
        if lab_id is not None and str(lab_id).strip() != "":
            lid = str(lab_id).strip()
            referenced.append((idx, str(slide.get("id", f"slide-{idx}")), lid))
            referenced_set.add(lid)

    registered: Dict[str, List[str]] = {}
    reg_re = re.compile(r"\bregisterLab\s*\(\s*(['\"])([^'\"]+)\1")
    for lf in find_lab_files(deck_dir):
        raw = strip_js_comments_keep_lines(lf.read_text(encoding="utf-8"))
        rel = str(lf.relative_to(repo_root))
        for m in reg_re.finditer(raw):
            lid = m.group(2)
            ln = line_number_at(raw, m.start())
            registered.setdefault(lid, []).append(f"{rel}:{ln}")

    missing = []
    for idx, sid, lid in referenced:
        if lid not in registered:
            missing.append((idx, sid, lid))
            report.error(
                f"[lab-parity] Slide {idx:02d} ({sid}) references unregistered labId '{lid}'"
            )

    unused = sorted(set(registered.keys()) - referenced_set)
    for lid in unused:
        locs = ", ".join(registered[lid])
        report.warn(f"[lab-parity] Registered lab '{lid}' ({locs}) is unused in deck-data.js")

    for lid, locs in sorted(registered.items()):
        if len(locs) > 1:
            report.warn(f"[lab-parity] Lab '{lid}' registered multiple times: {', '.join(locs)}")

    report.record(
        "c. Lab parity",
        len(missing) == 0,
        f"{len(referenced_set) - len(set(x[2] for x in missing))}/{len(referenced_set)} "
        f"referenced labs registered ({len(registered)} total registered, {len(unused)} unused)",
    )


def check_target_parity(deck_data: Dict[str, Any], report: AuditReport) -> None:
    slides = deck_data.get("slides") or []
    slide_ids = {str(s.get("id")) for s in slides if s.get("id")}
    checked = 0
    bad = 0

    def _verify(target: Any, source_desc: str) -> None:
        nonlocal checked, bad
        if target is None or str(target).strip() == "":
            return
        checked += 1
        tid = str(target).strip()
        if tid not in slide_ids:
            bad += 1
            report.error(f"[target-parity] {source_desc} points to unknown slide id '{tid}'")

    meta = deck_data.get("meta") or {}
    if isinstance(meta.get("heroSecondaryCta"), dict):
        _verify(meta["heroSecondaryCta"].get("targetId"), "meta.heroSecondaryCta")

    for idx, slide in enumerate(slides, start=1):
        sid = slide.get("id", f"slide-{idx}")
        if isinstance(slide.get("secondaryCta"), dict):
            _verify(slide["secondaryCta"].get("targetId"), f"slide[{idx}:{sid}].secondaryCta")
        for k, item in enumerate(slide.get("outlineItems") or []):
            if isinstance(item, dict):
                _verify(item.get("targetId"), f"slide[{idx}:{sid}].outlineItems[{k}]")
        for g_idx, grp in enumerate(slide.get("atlasGroups") or []):
            if isinstance(grp, dict):
                items = grp.get("items") or grp.get("lectures") or []
                for it_idx, item in enumerate(items):
                    if isinstance(item, dict):
                        _verify(
                            item.get("targetId"),
                            f"slide[{idx}:{sid}].atlasGroups[{g_idx}].items[{it_idx}]",
                        )

    top_groups = deck_data.get("atlasGroups") or deck_data.get("lectureMap") or []
    for g_idx, grp in enumerate(top_groups):
        if isinstance(grp, dict):
            items = grp.get("items") or grp.get("lectures") or []
            for it_idx, item in enumerate(items):
                if isinstance(item, dict):
                    _verify(
                        item.get("targetId"),
                        f"deck.atlasGroups[{g_idx}].items[{it_idx}]",
                    )

    report.record(
        "d. Target parity",
        bad == 0,
        f"{checked - bad}/{checked} targetIds resolve to slide ids ({len(slide_ids)} slides)",
    )


def check_dom_id_parity(
    repo_root: Path, engine_dir: Path, deck_dir: Path, report: AuditReport
) -> None:
    engine_js = engine_dir / "js" / "deck-engine.js"
    index_html = deck_dir / "index.html"
    if not engine_js.is_file() or not index_html.is_file():
        report.error(
            f"[dom-id] Missing engine ({engine_js.relative_to(repo_root)}) "
            f"or index.html ({index_html.relative_to(repo_root)})"
        )
        report.record("e. DOM ID parity", False, "missing required file")
        return

    engine_src = strip_js_comments_keep_lines(engine_js.read_text(encoding="utf-8"))
    html_src = strip_html_comments_keep_lines(index_html.read_text(encoding="utf-8"))

    # Collect literal IDs referenced via document.getElementById('...') and bind('...', ...)
    needed: Dict[str, List[int]] = {}
    for pat in (
        re.compile(r"document\.getElementById\s*\(\s*(['\"])([^'\"]+)\1\s*\)"),
        re.compile(r"\bbind\s*\(\s*(['\"])([^'\"]+)\1\s*,"),
    ):
        for m in pat.finditer(engine_src):
            dom_id = m.group(2)
            ln = line_number_at(engine_src, m.start())
            needed.setdefault(dom_id, []).append(ln)

    present_ids = {
        m.group(2)
        for m in re.finditer(r"\bid\s*=\s*(['\"])([^'\"]+)\1", html_src)
    }

    missing = sorted(set(needed.keys()) - present_ids)
    rel_engine = engine_js.relative_to(repo_root)
    rel_html = index_html.relative_to(repo_root)
    for dom_id in missing:
        lines = ",".join(str(x) for x in needed[dom_id])
        report.error(
            f"[dom-id] {rel_html}: missing id=\"{dom_id}\" required by {rel_engine}:{lines}"
        )

    report.record(
        "e. DOM ID parity",
        len(missing) == 0,
        f"{len(needed) - len(missing)}/{len(needed)} engine DOM IDs present in index.html",
    )


def count_visible_prose_words(html_fragment: str) -> int:
    """Compute visible prose word count after stripping drawers, flags, math, tags, entities."""
    s = html_fragment or ""
    # Strip collapsed math drawers
    s = re.sub(
        r"<details\b[^>]*class\s*=\s*['\"][^'\"]*\bmath-drawer\b[^'\"]*['\"][^>]*>.*?</details>",
        " ",
        s,
        flags=re.S | re.I,
    )
    # Strip CLI flag-strip blocks
    s = re.sub(
        r"<div\b[^>]*class\s*=\s*['\"][^'\"]*\bflag-strip\b[^'\"]*['\"][^>]*>.*?</div>",
        " ",
        s,
        flags=re.S | re.I,
    )
    # Strip display math $$...$$ first, then inline math $...$
    s = re.sub(r"\$\$.*?\$\$", " ", s, flags=re.S)
    s = re.sub(r"(?<!\\)\$(?!\{)[^$\n]+(?<!\\)\$", " ", s)
    # Strip HTML tags and HTML entities
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"&[A-Za-z0-9#]+;", " ", s)
    words = re.findall(r"[A-Za-z0-9\u00C0-\u024F]+(?:[-'][A-Za-z0-9\u00C0-\u024F]+)*", s)
    return len(words)


def count_visible_eq_cards(html_fragment: str) -> int:
    """Count visible .eq-card elements outside collapsed .math-drawer blocks."""
    s = html_fragment or ""
    s = re.sub(
        r"<details\b[^>]*class\s*=\s*['\"][^'\"]*\bmath-drawer\b[^'\"]*['\"][^>]*>.*?</details>",
        " ",
        s,
        flags=re.S | re.I,
    )
    return len(re.findall(r"class\s*=\s*['\"][^'\"]*\beq-card\b[^'\"]*['\"]", s, flags=re.I))


def check_word_counts(
    deck_data: Dict[str, Any],
    max_split_words: int,
    max_split_eq_cards: int,
    report: AuditReport,
) -> List[Tuple[int, str, str, str, int, str]]:
    slides = deck_data.get("slides") or []
    rows: List[Tuple[int, str, str, str, int, str]] = []
    split_total = 0
    split_failed = 0
    eq_failed = 0

    for idx, slide in enumerate(slides, start=1):
        sid = str(slide.get("id", f"slide-{idx}"))
        layout = str(slide.get("layout") or "split")
        lab_id = str(slide.get("labId") or "-")

        parts: List[str] = []
        if slide.get("lead"):
            parts.append(str(slide["lead"]))
        if layout == "hero" and slide.get("subtitle"):
            parts.append(str(slide["subtitle"]))
        if layout == "index" and isinstance(slide.get("outlineItems"), list):
            for item in slide["outlineItems"]:
                if isinstance(item, dict):
                    if item.get("title"):
                        parts.append(str(item["title"]))
                    if item.get("summary"):
                        parts.append(str(item["summary"]))
        if slide.get("contentHtml"):
            parts.append(str(slide["contentHtml"]))

        words = count_visible_prose_words(" ".join(parts))
        eq_cards = count_visible_eq_cards(str(slide.get("contentHtml") or ""))

        if layout == "split":
            split_total += 1
            fail_reasons: List[str] = []
            if words > max_split_words:
                split_failed += 1
                fail_reasons.append(f">{max_split_words}w")
                report.error(
                    f"[word-count] Slide {idx:02d} ({sid}, split) has {words} visible prose words (limit <= {max_split_words})"
                )
            if eq_cards > max_split_eq_cards:
                eq_failed += 1
                fail_reasons.append(f"{eq_cards} eq-cards>{max_split_eq_cards}")
                report.error(
                    f"[eq-density] Slide {idx:02d} ({sid}, split) has {eq_cards} visible .eq-card blocks (limit <= {max_split_eq_cards})"
                )
            status = f"FAIL ({', '.join(fail_reasons)})" if fail_reasons else "PASS"
        else:
            status = "INFO"

        rows.append((idx, sid, layout, lab_id, words, status))

    max_split_seen = max((r[4] for r in rows if r[2] == "split"), default=0)
    report.record(
        "f. Minimal-text & density budget",
        split_failed == 0 and eq_failed == 0,
        f"{split_total - split_failed}/{split_total} split slides <= {max_split_words} words "
        f"(max = {max_split_seen}), {split_total - eq_failed}/{split_total} <= {max_split_eq_cards} eq-card",
    )
    return rows


def _to_px(value: float, unit: str) -> Optional[float]:
    u = unit.lower()
    if u == "px":
        return value
    if u == "rem":
        return value * 16.0
    if u == "pt":
        return value * (96.0 / 72.0)
    return None


def check_font_floor(
    repo_root: Path, engine_dir: Path, deck_dir: Path, min_px: float, report: AuditReport
) -> None:
    violations = 0
    checked_decls = 0

    # 1. CSS files under _engine/css and optional <deck>/css
    css_files: List[Path] = []
    if (engine_dir / "css").is_dir():
        css_files.extend(sorted((engine_dir / "css").glob("*.css")))
    if (deck_dir / "css").is_dir():
        css_files.extend(sorted((deck_dir / "css").glob("*.css")))

    css_decl_re = re.compile(
        r"(?<![a-zA-Z0-9_-])(font-size|--fs-[a-zA-Z0-9_-]+)\s*:\s*([^;}\n]+)",
        flags=re.I,
    )
    unit_re = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*(px|rem|pt|em|%)\b", flags=re.I)

    for cf in css_files:
        raw = strip_css_comments_keep_lines(cf.read_text(encoding="utf-8"))
        rel = cf.relative_to(repo_root)
        for m in css_decl_re.finditer(raw):
            prop = m.group(1)
            val = m.group(2).strip()
            ln = line_number_at(raw, m.start())

            if val.lower().startswith("var(") or val.lower() in ("inherit", "initial", "unset", "revert"):
                continue

            # For clamp(MIN, PREF, MAX), audit the MIN argument
            target_expr = val
            clamp_m = re.match(r"clamp\s*\(([^,]+),", val, flags=re.I)
            if clamp_m:
                target_expr = clamp_m.group(1).strip()

            um = unit_re.search(target_expr)
            if not um:
                continue
            num = float(um.group(1))
            unit = um.group(2).lower()
            checked_decls += 1

            px = _to_px(num, unit)
            if px is not None:
                if px < min_px - 1e-6:
                    violations += 1
                    report.error(
                        f"[font-floor] {rel}:{ln}: {prop}: {val} ({px:.2f}px < {min_px:.0f}px)"
                    )
            elif unit == "em":
                # Relative em scaling below 0.9375em could dip under 15px on 16px base
                if num < (min_px / 16.0) - 1e-6:
                    violations += 1
                    report.error(
                        f"[font-floor] {rel}:{ln}: {prop}: {val} ({num}em < {min_px / 16.0:.4f}em floor)"
                    )
            elif unit == "%":
                if num < (min_px / 16.0) * 100.0 - 1e-6:
                    violations += 1
                    report.error(
                        f"[font-floor] {rel}:{ln}: {prop}: {val} (< 15px equivalent)"
                    )

    # 2. JS files (_engine/js/*.js and <deck>/js/labs/*.js)
    js_files: List[Path] = []
    if (engine_dir / "js").is_dir():
        js_files.extend(sorted((engine_dir / "js").glob("*.js")))
    js_files.extend(find_lab_files(deck_dir))

    font_shorthand_re = re.compile(
        r"(?:(?:italic|oblique|normal|bold|bolder|lighter|\d{3})\s+)+([0-9]+(?:\.[0-9]+)?)\s*(px|rem|pt)\b",
        flags=re.I,
    )
    font_prop_re = re.compile(
        r"(?:\.font\b|\bfontSize\b|font-size|\bFONTS\b)", flags=re.I
    )
    js_px_re = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*(px|rem|pt)\b", flags=re.I)
    math_max_re = re.compile(r"Math\.max\s*\(\s*([0-9]+(?:\.[0-9]+)?)\s*,")

    for jf in js_files:
        raw = strip_js_comments_keep_lines(jf.read_text(encoding="utf-8"))
        rel = jf.relative_to(repo_root)
        in_fonts_obj = False
        brace_depth = 0
        for ln, line in enumerate(raw.splitlines(), start=1):
            if re.search(r"\b(?:const|let|var)\s+FONTS\s*=\s*\{", line):
                in_fonts_obj = True
                brace_depth = line.count("{") - line.count("}")
            elif in_fonts_obj:
                brace_depth += line.count("{") - line.count("}")

            found_on_line = False
            for sm in font_shorthand_re.finditer(line):
                found_on_line = True
                num = float(sm.group(1))
                unit = sm.group(2)
                px = _to_px(num, unit)
                checked_decls += 1
                if px is not None and px < min_px - 1e-6:
                    violations += 1
                    report.error(
                        f"[font-floor] {rel}:{ln}: JS font shorthand '{sm.group(0)}' ({px:.2f}px < {min_px:.0f}px)"
                    )

            if not found_on_line and (in_fonts_obj or font_prop_re.search(line)):
                for pm in js_px_re.finditer(line):
                    num = float(pm.group(1))
                    unit = pm.group(2)
                    px = _to_px(num, unit)
                    checked_decls += 1
                    if px is not None and px < min_px - 1e-6:
                        violations += 1
                        report.error(
                            f"[font-floor] {rel}:{ln}: JS font declaration '{pm.group(0)}' ({px:.2f}px < {min_px:.0f}px)"
                        )
                for mm in math_max_re.finditer(line):
                    num = float(mm.group(1))
                    if num < min_px - 1e-6:
                        checked_decls += 1
                        violations += 1
                        report.error(
                            f"[font-floor] {rel}:{ln}: JS dynamic font floor Math.max({num}, ...) < {min_px:.0f}px"
                        )

            if in_fonts_obj and brace_depth <= 0:
                in_fonts_obj = False

    report.record(
        f"g. Strict >= {min_px:.0f}px font floor",
        violations == 0,
        f"{checked_decls} CSS/JS font declarations checked, {violations} violations",
    )


def _scan_katex_raw_angles(text: str, rel: Path, line_offset: int, report: AuditReport) -> int:
    """Check for raw < or > inside $$...$$ or $...$ math expressions."""
    issues = 0
    consumed: List[Tuple[int, int]] = []

    # Display math $$...$$
    for m in re.finditer(r"\$\$(.*?)\$\$", text, flags=re.S):
        consumed.append((m.start(), m.end()))
        body = m.group(1)
        if "<" in body or ">" in body:
            ln = line_offset + line_number_at(text, m.start()) - 1
            snippet = body.strip().replace("\n", " ")[:90]
            issues += 1
            report.error(f"[katex-angles] {rel}:{ln}: raw '<' or '>' inside display math: $${snippet}$$")

    # Inline math $...$ (exclude $$, \$, and JS template ${...})
    def _inside_display(pos: int) -> bool:
        for a, b in consumed:
            if a <= pos < b:
                return True
        return False

    for m in re.finditer(r"(?<!\\)(?<!\$)\$(?!\$)(?!\{)([^\n$]+?)(?<!\\)\$(?!\$)", text):
        if _inside_display(m.start()):
            continue
        body = m.group(1)
        if "<" in body or ">" in body:
            ln = line_offset + line_number_at(text, m.start()) - 1
            snippet = body.strip()[:90]
            issues += 1
            report.error(f"[katex-angles] {rel}:{ln}: raw '<' or '>' inside inline math: ${snippet}$")

    return issues


def check_writing_and_katex_hygiene(
    repo_root: Path, deck_dir: Path, deck_data_path: Path, report: AuditReport
) -> None:
    issues = 0

    # Deck content files: deck-data.js, index.html, labs/*.js
    content_files: List[Path] = [deck_data_path]
    index_html = deck_dir / "index.html"
    if index_html.is_file():
        content_files.append(index_html)
    content_files.extend(find_lab_files(deck_dir))

    em_dash_re = re.compile(r"\u2014|&mdash;", flags=re.I)
    corpus_re = re.compile(r"\bcorpora\b|\bcorpus\b", flags=re.I)
    cluster_re = re.compile(r"\b(?:mc3|slurmd)\b", flags=re.I)

    for path in content_files:
        raw = path.read_text(encoding="utf-8")
        rel = path.relative_to(repo_root)

        # 1. KaTeX raw < / > inside math
        if path == deck_data_path:
            # Inspect string/template literals in deck-data.js so JS code operators are never misread
            for start_ln, body in extract_js_string_literals(raw):
                issues += _scan_katex_raw_angles(body, rel, start_ln, report)
        elif path.suffix == ".html":
            cleaned_html = strip_html_comments_keep_lines(raw)
            issues += _scan_katex_raw_angles(cleaned_html, rel, 1, report)
        elif path.suffix == ".js":
            for start_ln, body in extract_js_string_literals(raw):
                if "$" in body:
                    issues += _scan_katex_raw_angles(body, rel, start_ln, report)

        # 2. Em dashes, banned words, internal cluster names (across raw lines)
        for ln, line in enumerate(raw.splitlines(), start=1):
            if em_dash_re.search(line):
                issues += 1
                report.error(f"[hygiene] {rel}:{ln}: em dash found")
            m_c = corpus_re.search(line)
            if m_c:
                issues += 1
                report.error(f"[hygiene] {rel}:{ln}: banned word '{m_c.group(0)}'")
            m_cl = cluster_re.search(line)
            if m_cl:
                issues += 1
                report.error(f"[hygiene] {rel}:{ln}: internal cluster term '{m_cl.group(0)}'")

    # Check Markdown files under scripts/edu_slides/ and <deck>/ for stray inline $...$ LaTeX
    md_files: List[Path] = []
    edu_scripts_dir = repo_root / "scripts" / "edu_slides"
    if edu_scripts_dir.is_dir():
        md_files.extend(sorted(edu_scripts_dir.rglob("*.md")))
    md_files.extend(sorted(deck_dir.rglob("*.md")))

    # Inline or display $...$ outside code fences and backtick spans
    md_dollar_math_re = re.compile(
        r"\$\$[^$]+\$\$|(?<!\\)(?<!\$)\$(?!\$)(?!\s)(?!\d+(?:[.,]\d+)?\b)([^\n$`]+?)(?<!\s)(?<!\\)\$(?!\$)"
    )

    for mf in md_files:
        rel = mf.relative_to(repo_root)
        in_fence = False
        for ln, line in enumerate(mf.read_text(encoding="utf-8").splitlines(), start=1):
            stripped = line.lstrip()
            if stripped.startswith("```") or stripped.startswith("~~~"):
                in_fence = not in_fence
                continue
            if in_fence:
                continue
            # Remove inline backtick code spans before scanning for stray LaTeX
            no_code = re.sub(r"`[^`]*`", "", line)
            for m in md_dollar_math_re.finditer(no_code):
                issues += 1
                report.error(
                    f"[md-latex] {rel}:{ln}: stray inline/display LaTeX '{m.group(0)}' (use Unicode + <sub>/<sup>)"
                )

    report.record(
        "h. Writing & KaTeX hygiene",
        issues == 0,
        f"{len(content_files)} deck files + {len(md_files)} markdown files checked, {issues} violations",
    )


def _strip_json_key_keep_lines(raw_text: str, key_name: str) -> str:
    """Blank out every `"key_name": <json-value>` property while keeping all newlines."""
    decoder = json.JSONDecoder()
    pat = re.compile(r'(?<!\\)"' + re.escape(key_name) + r'"\s*:\s*')
    spans: List[Tuple[int, int]] = []
    for m in pat.finditer(raw_text):
        try:
            _, val_end = decoder.raw_decode(raw_text, m.end())
            spans.append((m.start(), val_end))
        except json.JSONDecodeError:
            continue
    out = raw_text
    for start, end in reversed(spans):
        masked = re.sub(r"[^\n]", " ", out[start:end])
        out = out[:start] + masked + out[end:]
    return out


def _compile_concept_pattern(term: str) -> re.Pattern[str]:
    """Build a case-insensitive word-boundary regex for a concept term or phrase."""
    tokens = [re.escape(tok) for tok in term.strip().split()]
    core = r"\s+".join(tokens)
    prefix = r"\b" if re.match(r"\w", term.strip()[0], flags=re.UNICODE) else ""
    suffix = r"\b" if re.match(r"\w", term.strip()[-1], flags=re.UNICODE) else ""
    return re.compile(prefix + core + suffix, flags=re.IGNORECASE | re.UNICODE)


def check_concept_purity_and_focus(
    repo_root: Path,
    deck_dir: Path,
    slug: str,
    deck_data_path: Optional[Path],
    report: AuditReport,
) -> None:
    """Check i: Blueprint-driven concept purity and per-slide single-focus audit."""
    blueprint_path = repo_root / "scripts" / "edu_slides" / "blueprints" / f"{slug}.json"
    rel_bp = blueprint_path.relative_to(repo_root)
    if not blueprint_path.is_file():
        report.error(f"[concept-purity] Missing blueprint file: {rel_bp}")
        report.record("i. Concept purity & single-focus", False, "blueprint missing")
        return

    bp_raw = blueprint_path.read_text(encoding="utf-8")
    try:
        bp_data = json.loads(bp_raw)
    except json.JSONDecodeError as exc:
        report.error(f"[concept-purity] {rel_bp}:{exc.lineno}: invalid JSON ({exc.msg})")
        report.record("i. Concept purity & single-focus", False, "invalid blueprint JSON")
        return

    # 1. Verify every slide in the blueprint has a non-empty "focus" string
    slides = bp_data.get("slides")
    focus_failures = 0
    slide_count = 0
    if not isinstance(slides, list) or len(slides) == 0:
        focus_failures += 1
        report.error(f"[concept-purity] {rel_bp}: blueprint has no 'slides' entries")
    else:
        slide_count = len(slides)
        for idx, slide in enumerate(slides, start=1):
            sid = str(slide.get("id", f"slide-{idx}")) if isinstance(slide, dict) else f"slide-{idx}"
            focus = slide.get("focus") if isinstance(slide, dict) else None
            if not isinstance(focus, str) or not focus.strip():
                focus_failures += 1
                report.error(
                    f"[concept-purity] {rel_bp}: slide {idx:02d} ({sid}) missing non-empty 'focus' string"
                )

    # 2. Read "forbiddenConcepts" list from blueprint
    raw_forbidden = bp_data.get("forbiddenConcepts", [])
    terms: List[str] = []
    term_violations = 0
    if not isinstance(raw_forbidden, list):
        term_violations += 1
        report.error(f"[concept-purity] {rel_bp}: 'forbiddenConcepts' must be a JSON list")
    else:
        for item in raw_forbidden:
            if isinstance(item, str) and item.strip():
                terms.append(item.strip())

    compiled_terms: List[Tuple[str, re.Pattern[str]]] = [
        (term, _compile_concept_pattern(term)) for term in terms
    ]

    # 3. Collect target files to scan
    scan_targets: List[Tuple[Path, str]] = []
    index_html = deck_dir / "index.html"
    if index_html.is_file():
        scan_targets.append((index_html, index_html.read_text(encoding="utf-8")))
    readme_md = deck_dir / "README.md"
    if readme_md.is_file():
        scan_targets.append((readme_md, readme_md.read_text(encoding="utf-8")))
    if deck_data_path is not None and deck_data_path.is_file():
        scan_targets.append((deck_data_path, deck_data_path.read_text(encoding="utf-8")))
    for lf in find_lab_files(deck_dir):
        # Skip pure kernel libraries (*kernels*.js) which may carry legacy compatibility aliases
        if fnmatch.fnmatch(lf.name.lower(), "*kernels*.js"):
            continue
        scan_targets.append((lf, lf.read_text(encoding="utf-8")))
    # Also scan blueprint itself excluding the "forbiddenConcepts" key
    scan_targets.append((blueprint_path, _strip_json_key_keep_lines(bp_raw, "forbiddenConcepts")))

    for path, text in scan_targets:
        rel = path.relative_to(repo_root)
        lines = text.splitlines()
        for term, pat in compiled_terms:
            for m in pat.finditer(text):
                ln = line_number_at(text, m.start())
                snippet = lines[ln - 1].strip() if 1 <= ln <= len(lines) else ""
                if len(snippet) > 100:
                    snippet = snippet[:97] + "..."
                term_violations += 1
                report.error(
                    f"[concept-purity] {rel}:{ln}: forbidden concept '{term}' matched '{m.group(0)}' | {snippet}"
                )

    passed = slide_count > 0 and focus_failures == 0 and term_violations == 0
    report.record(
        "i. Concept purity & single-focus",
        passed,
        f"{slide_count - focus_failures}/{slide_count} slides focused; "
        f"{len(scan_targets)} files x {len(terms)} forbidden terms, {term_violations} violations",
    )


# ---------------------------------------------------------------------------
# Main Runner
# ---------------------------------------------------------------------------


def audit_single_deck(
    repo_root: Path,
    engine_dir: Path,
    deck_dir: Path,
    node_bin: str,
    max_split_words: int,
    max_split_eq_cards: int,
    min_font_px: float,
) -> bool:
    slug = deck_dir.name
    report = AuditReport()
    print("=" * 78)
    print(f"EDU SLIDES DECK AUDIT :: {slug}")
    print("=" * 78)

    # a. JS syntax
    check_js_syntax(repo_root, engine_dir, deck_dir, node_bin, report)

    # b. JSON validity
    check_json_files(repo_root, slug, report)

    # Load deck-data.js
    deck_data_path = find_deck_data_file(deck_dir)
    if deck_data_path is None:
        report.error(f"[deck-data] Could not locate deck-data.js under {deck_dir.relative_to(repo_root)}")
        report.record("c. Lab parity", False, "deck-data.js missing")
        report.record("d. Target parity", False, "deck-data.js missing")
        report.record("e. DOM ID parity", False, "skipped")
        report.record("f. Minimal-text & density budget", False, "deck-data.js missing")
        report.record(f"g. Strict >= {min_font_px:.0f}px font floor", False, "skipped")
        report.record("h. Writing & KaTeX hygiene", False, "deck-data.js missing")
        check_concept_purity_and_focus(repo_root, deck_dir, slug, None, report)
        word_rows: List[Tuple[int, str, str, str, int, str]] = []
    else:
        try:
            deck_data = load_deck_data_via_node(deck_data_path, node_bin)
        except Exception as exc:
            report.error(f"[deck-data] {exc}")
            deck_data = None

        if deck_data is not None:
            check_lab_parity(repo_root, deck_dir, deck_data, report)
            check_target_parity(deck_data, report)
            check_dom_id_parity(repo_root, engine_dir, deck_dir, report)
            word_rows = check_word_counts(deck_data, max_split_words, max_split_eq_cards, report)
        else:
            report.record("c. Lab parity", False, "failed to load deck-data.js")
            report.record("d. Target parity", False, "failed to load deck-data.js")
            check_dom_id_parity(repo_root, engine_dir, deck_dir, report)
            report.record("f. Minimal-text & density budget", False, "failed to load deck-data.js")
            word_rows = []

        check_font_floor(repo_root, engine_dir, deck_dir, min_font_px, report)
        check_writing_and_katex_hygiene(repo_root, deck_dir, deck_data_path, report)
        check_concept_purity_and_focus(repo_root, deck_dir, slug, deck_data_path, report)

    # Print per-slide word-count table
    if word_rows:
        print("\nPer-Slide Visible Prose Word Count:")
        print(f"  {'#':>2}  {'Slide ID':<24} {'Layout':<10} {'Lab ID':<26} {'Words':>5}  Status")
        print("  " + "-" * 74)
        for idx, sid, layout, lab_id, words, status in word_rows:
            print(f"  {idx:02d}  {sid:<24} {layout:<10} {lab_id:<26} {words:>5}  {status}")

    # Print check summary
    print("\nCheck Summary:")
    passed_count = 0
    for name, ok, summary in report.checks:
        tag = "PASS" if ok else "FAIL"
        if ok:
            passed_count += 1
        print(f"  [{tag}] {name:<35} {summary}")

    if report.warnings:
        print(f"\nWarnings ({len(report.warnings)}):")
        for w in report.warnings:
            print(f"  WARN: {w}")

    if report.errors:
        print(f"\nErrors ({len(report.errors)}):")
        for e in report.errors:
            print(f"  ERROR: {e}")

    all_ok = len(report.errors) == 0 and passed_count == len(report.checks)
    print(f"\nResult for '{slug}': {'PASS' if all_ok else 'FAIL'} ({passed_count}/{len(report.checks)} checks passed)")
    return all_ok


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Automated static, parity, prose-budget, font-floor, and hygiene auditor for interactive educational slide decks."
    )
    parser.add_argument(
        "--deck",
        "--slug",
        dest="deck",
        default=None,
        help="Deck slug under file/teaching/tools/ (default: scan all decks except _engine).",
    )
    parser.add_argument(
        "--repo-root",
        default=None,
        help="Repository root directory (default: auto-detected from script location).",
    )
    parser.add_argument(
        "--node",
        dest="node_bin",
        default=None,
        help="Path to Node.js binary (default: auto-detected from PATH).",
    )
    parser.add_argument(
        "--max-split-words",
        type=int,
        default=25,
        help="Maximum visible prose words allowed on a split slide (default: 25).",
    )
    parser.add_argument(
        "--max-split-eq-cards",
        type=int,
        default=1,
        help="Maximum visible .eq-card blocks allowed on a split slide (default: 1).",
    )
    parser.add_argument(
        "--min-font-px",
        type=float,
        default=15.0,
        help="Minimum allowed font size in CSS pixels (default: 15.0).",
    )
    args = parser.parse_args(argv)

    repo_root = (
        Path(args.repo_root).resolve()
        if args.repo_root
        else Path(__file__).resolve().parents[2]
    )
    node_bin = args.node_bin or shutil.which("node")
    if not node_bin or not (Path(node_bin).is_file() or shutil.which(node_bin)):
        print("ERROR: Could not locate a working 'node' executable. Pass --node <path>.", file=sys.stderr)
        return 2

    tools_dir = repo_root / "file" / "teaching" / "tools"
    engine_dir = tools_dir / "_engine"

    try:
        decks, skipped_legacy = discover_decks(tools_dir, args.deck)
    except FileNotFoundError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    if skipped_legacy:
        print(
            f"Note: skipping standalone legacy tool(s) not linked to _engine: {', '.join(skipped_legacy)}"
        )

    if not decks:
        print(f"ERROR: No _engine decks discovered under {tools_dir}", file=sys.stderr)
        return 2

    overall_ok = True
    for deck_dir in decks:
        ok = audit_single_deck(
            repo_root=repo_root,
            engine_dir=engine_dir,
            deck_dir=deck_dir,
            node_bin=node_bin,
            max_split_words=args.max_split_words,
            max_split_eq_cards=args.max_split_eq_cards,
            min_font_px=args.min_font_px,
        )
        if not ok:
            overall_ok = False

    return 0 if overall_ok else 1


if __name__ == "__main__":
    sys.exit(main())
