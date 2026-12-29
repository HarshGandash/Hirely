"""Fast offline lookup index over merged O*NET 31.1 + ESCO v1.1.1 occupations (~3,880 occupations, ~80k+ titles)."""

from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

_BASE_DIR = Path(__file__).resolve().parent
_INDEX_FILE = (
    _BASE_DIR / "global_occupations.json"
    if (_BASE_DIR / "global_occupations.json").exists()
    else _BASE_DIR / "onet_occupations.json"
)
_STOPWORDS = {
    "and", "or", "the", "of", "in", "for", "to", "with", "on", "at", "by",
    "all", "other", "related", "general", "specialist", "worker", "workers",
    "staff", "assistant", "officer", "associate", "senior", "junior", "lead",
}

_OCCUPATIONS: list[dict] = []
_EXACT_TITLE_MAP: dict[str, list[int]] = defaultdict(list)
_TOKEN_INDEX: dict[str, set[int]] = defaultdict(set)
_LOADED = False


def _norm_tokens(text: str) -> list[str]:
    return [
        tok for tok in re.findall(r"[a-z0-9]+", text.lower())
        if len(tok) >= 3 and tok not in _STOPWORDS
    ]


def _ensure_loaded() -> None:
    global _LOADED
    if _LOADED:
        return
    _LOADED = True
    if not _INDEX_FILE.exists():
        return

    payload = json.loads(_INDEX_FILE.read_text(encoding="utf-8"))
    for idx, occ in enumerate(payload.get("occupations", [])):
        _OCCUPATIONS.append(occ)
        titles = [occ["title"], *occ.get("aliases", [])]
        for t in titles:
            key = t.lower().strip()
            if not key:
                continue
            if idx not in _EXACT_TITLE_MAP[key]:
                _EXACT_TITLE_MAP[key].append(idx)
            for tok in _norm_tokens(key):
                _TOKEN_INDEX[tok].add(idx)


def get_onet_stats() -> dict[str, int]:
    """Return loaded occupation and alternate-title counts."""
    _ensure_loaded()
    return {
        "occupations": len(_OCCUPATIONS),
        "indexed_titles": len(_EXACT_TITLE_MAP),
    }


def search_occupations(query: str, curated_profiles: list[dict] | None = None, limit: int = 12) -> list[dict[str, str]]:
    """Return fast autocomplete matches across curated profiles and the global O*NET/ESCO catalog."""
    _ensure_loaded()
    q = re.sub(r"\s+", " ", (query or "").strip().lower())
    results: list[dict[str, str]] = []
    seen_titles: set[str] = set()

    if curated_profiles:
        for p in curated_profiles:
            title = p["title"]
            hay = " ".join([title.lower(), p.get("category", "").lower(), *p.get("aliases", [])])
            if not q or q in hay:
                key = title.lower()
                if key not in seen_titles:
                    seen_titles.add(key)
                    results.append({"title": title, "category": p.get("category", "Core Benchmark"), "source": "curated"})
                if len(results) >= limit:
                    return results

    if not q:
        for occ in _OCCUPATIONS[: limit * 2]:
            key = occ["title"].lower()
            if key not in seen_titles:
                seen_titles.add(key)
                results.append({"title": occ["title"], "category": occ.get("category", "Global"), "source": "global"})
            if len(results) >= limit:
                break
        return results

    tokens = _norm_tokens(q)
    scores: dict[int, int] = defaultdict(int)
    for idx in _EXACT_TITLE_MAP.get(q, []):
        scores[idx] += 300
    for tok in tokens:
        for idx in _TOKEN_INDEX.get(tok, ()):
            scores[idx] += 40
            if tok in _OCCUPATIONS[idx]["title"].lower():
                scores[idx] += 25

    ranked = sorted(scores.items(), key=lambda item: (-item[1], len(_OCCUPATIONS[item[0]]["title"])))
    for idx, _ in ranked:
        occ = _OCCUPATIONS[idx]
        key = occ["title"].lower()
        if key not in seen_titles:
            seen_titles.add(key)
            results.append({"title": occ["title"], "category": occ.get("category", "Global"), "source": "global"})
        if len(results) >= limit:
            break
    return results


def _score_candidate(
    occ: dict,
    role_lower: str,
    role_tokens: set[str],
    industry_tokens: set[str],
    resp_tokens: set[str],
) -> int:
    title_lower = occ["title"].lower()
    title_words = set(_norm_tokens(title_lower))
    cat_words = set(_norm_tokens(occ.get("category", "") + " " + occ.get("summary", "")))
    alias_set = {a.lower() for a in occ.get("aliases", [])}

    score = 0
    if role_lower and (
        role_lower == title_lower
        or role_lower + "s" == title_lower
        or role_lower.rstrip("s") == title_lower.rstrip("s")
    ):
        score += 320
    elif role_lower and (
        role_lower in alias_set
        or role_lower + "s" in alias_set
        or role_lower.rstrip("s") in alias_set
    ):
        score += 240

    # Reward high token coverage against primary occupation title
    if role_tokens and title_words:
        overlap = role_tokens & title_words
        if overlap:
            coverage = len(overlap) / max(len(role_tokens), 1)
            score += int(120 * coverage) + 18 * len(overlap)

    # Check partial or token-subset alias matches among indexed candidate aliases
    if role_lower and score < 200:
        for alias in alias_set:
            if role_lower in alias:
                score += 110 if len(role_lower) >= 6 else 55
                break
            if alias in role_lower and (len(alias.split()) >= 2 or len(alias) >= len(role_lower) * 0.6):
                score += 110
                break
            alias_tokens = set(_norm_tokens(alias))
            if role_tokens and role_tokens <= alias_tokens:
                score += 120
                break

    # Disambiguate using industry and responsibility context
    if industry_tokens:
        ind_hits = len(industry_tokens & (title_words | cat_words))
        score += 24 * ind_hits
    if resp_tokens:
        skill_words = set(_norm_tokens(" ".join(occ.get("core", []) + occ.get("plus", []))))
        resp_hits = len(resp_tokens & (cat_words | skill_words | title_words))
        score += 12 * resp_hits

    return score


def match_onet_occupation(
    role: str,
    industry: str = "",
    responsibilities: str = "",
) -> tuple[dict | None, int]:
    """Return `(best_onet_profile, match_score)` across all indexed O*NET occupations."""
    _ensure_loaded()
    if not _OCCUPATIONS:
        return None, 0

    role_lower = re.sub(r"\s+", " ", role.strip().lower())
    role_tokens = set(_norm_tokens(role_lower))
    industry_tokens = set(_norm_tokens(industry))
    resp_tokens = set(_norm_tokens(responsibilities))

    if not role_tokens and not industry_tokens and not resp_tokens:
        return None, 0

    candidate_indices: set[int] = set()
    # 1. Exact & plural-normalized title lookup (O(1))
    if role_lower:
        variants = {role_lower, role_lower + "s", role_lower + "es"}
        if role_lower.endswith("s"):
            variants.add(role_lower.rstrip("s"))
        for v in variants:
            candidate_indices.update(_EXACT_TITLE_MAP.get(v, []))

    # 2. Inverted token lookup ranked by frequency match
    token_hits: dict[int, int] = defaultdict(int)
    for tok in role_tokens:
        for idx in _TOKEN_INDEX.get(tok, ()):
            token_hits[idx] += 3
    for tok in industry_tokens:
        for idx in _TOKEN_INDEX.get(tok, ()):
            token_hits[idx] += 1

    top_token_candidates = sorted(token_hits.items(), key=lambda x: x[1], reverse=True)[:45]
    for idx, _ in top_token_candidates:
        candidate_indices.add(idx)

    best_occ = None
    best_score = 0
    for idx in candidate_indices:
        occ = _OCCUPATIONS[idx]
        score = _score_candidate(occ, role_lower, role_tokens, industry_tokens, resp_tokens)
        if score > best_score:
            best_score = score
            best_occ = occ

    if best_occ is not None and best_score >= 85:
        return best_occ, best_score
    return None, 0
