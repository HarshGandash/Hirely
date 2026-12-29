import re

from .onet_index import match_onet_occupation
from .taxonomy import JOB_PROFILES, SKILL_DOMAIN, SKILL_GROUPS, SKILLS

SECTIONS = {
    "summary": [
        "summary",
        "professional summary",
        "profile",
        "objective",
        "career objective",
        "about",
        "about me",
    ],
    "skills": [
        "skills",
        "technical skills",
        "clinical skills",
        "core competencies",
        "key skills",
        "technologies",
        "tech stack",
        "tools & technologies",
        "skills & tools",
    ],
    "education": [
        "education",
        "academic background",
        "academic qualifications",
        "qualifications",
        "education & training",
        "medical education",
    ],
    "experience": [
        "experience",
        "work experience",
        "clinical experience",
        "professional experience",
        "work history",
        "employment",
        "internship",
        "internships",
        "residency",
    ],
    "projects": [
        "projects",
        "academic projects",
        "personal projects",
        "key projects",
        "projects & achievements",
        "publications & research",
    ],
    "certifications": [
        "certifications",
        "certificates",
        "licenses",
        "medical licenses",
        "board certifications",
        "awards & certifications",
    ],
}

_ALL_HEADINGS = {alias for aliases in SECTIONS.values() for alias in aliases}
_IGNORED_NAMES = _ALL_HEADINGS | {"resume", "curriculum vitae", "cv"}
_NON_NAME_WORDS = {
    "engineer",
    "developer",
    "intern",
    "analyst",
    "manager",
    "architect",
    "designer",
    "tester",
    "consultant",
    "specialist",
    "medical",
    "physician",
    "doctor",
    "nurse",
    "hospital",
    "clinic",
    "healthcare",
    "mbbs",
    "md",
    "surgeon",
    "dentist",
    "pharmacist",
    "lawyer",
    "advocate",
    "accountant",
    "auditor",
    "teacher",
    "professor",
    "lecturer",
    "chef",
    "recruiter",
    "student",
    "graduate",
    "university",
    "college",
    "institute",
    "bachelor",
    "master",
    "science",
    "technology",
    "software",
    "backend",
    "frontend",
    "fullstack",
    "full",
    "stack",
    "data",
    "india",
    "usa",
    "remote",
    "linkedin",
    "github",
    "portfolio",
    "email",
    "phone",
}

_ACTION_VERBS = {
    "built",
    "developed",
    "designed",
    "implemented",
    "led",
    "architected",
    "optimized",
    "automated",
    "deployed",
    "tested",
    "created",
    "managed",
    "analyzed",
    "improved",
    "reduced",
    "increased",
    "engineered",
    "maintained",
    "integrated",
    "launched",
    "diagnosed",
    "treated",
    "prescribed",
    "assessed",
    "consulted",
    "coordinated",
    "audited",
    "supervised",
}

_DEGREE_PATTERN = re.compile(
    r"\b(b\.?tech|b\.?e\.?|b\.?sc|b\.?s\.?|m\.?tech|m\.?sc|m\.?s\.?|mba|bca|mca|phd|mbbs|md|ms|bds|bams|bhms|bsn|msn|pharm\.?d|bachelor|master|diploma)\b",
    re.IGNORECASE,
)
_METRIC_PATTERN = re.compile(
    r"(\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?[xX]\b|\b\d{2,}\+?\s*(?:users|patients|cases|consultations|requests|req|ms|hours|days|projects|clients|records|tests|bugs|pages)\b)",
    re.IGNORECASE,
)

_COMPILED_TERMS: dict[str, re.Pattern[str]] = {}


def _term_pattern(term: str) -> re.Pattern[str]:
    key = term.lower()
    compiled = _COMPILED_TERMS.get(key)
    if compiled is None:
        compiled = re.compile(r"(?<![a-z0-9])" + re.escape(key) + r"(?![a-z0-9])", re.IGNORECASE)
        _COMPILED_TERMS[key] = compiled
    return compiled


def has(text: str, term: str) -> bool:
    """Return True when `term` appears as an isolated token in `text`."""
    return _term_pattern(term).search(text) is not None


def detect(text: str) -> list[str]:
    """Detect recognised skills present in `text`."""
    return [name for name, terms in SKILLS.items() if any(has(text, term) for term in terms)]


def _extract_skill_evidence(text: str, terms: list[str]) -> str:
    """Return a concise excerpt from `text` showing where a skill was mentioned."""
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if line.strip()]
    for line in lines:
        for term in terms:
            match = _term_pattern(term).search(line)
            if not match:
                continue
            cleaned = re.sub(r"^[\s•*\-–—]+", "", line).strip()
            if len(cleaned) <= 140:
                return cleaned
            start = max(0, match.start() - 50)
            end = min(len(cleaned), match.end() + 70)
            prefix = "…" if start > 0 else ""
            suffix = "…" if end < len(cleaned) else ""
            return f"{prefix}{cleaned[start:end].strip()}{suffix}"
    return terms[0]


def _normalize_heading(line: str) -> tuple[str, str]:
    """Return `(heading_text, inline_remainder)` for a line, stripping bullets/numbers."""
    stripped = re.sub(r"^[\s•*\-–—\d.)]+", "", line).strip()
    if ":" in stripped:
        head_part, rest = stripped.split(":", 1)
        head_norm = head_part.strip().lower().strip("# :•|-_")
        if head_norm in _ALL_HEADINGS:
            return head_norm, rest.strip()
    norm = stripped.lower().strip("# :•|-_")
    return norm, ""


def section(text: str, key: str) -> str:
    """Extract lines belonging to a resume section, supporting inline colon headers."""
    lines = text.splitlines()
    aliases = set(SECTIONS[key])
    collected: list[str] = []
    start = None

    for i, line in enumerate(lines):
        if len(line.strip()) > 120 and ":" not in line:
            continue
        norm, remainder = _normalize_heading(line)
        if norm in aliases:
            if remainder:
                collected.append(remainder)
            start = i + 1
            break

    if start is None:
        return ""

    for i in range(start, len(lines)):
        raw = lines[i].strip()
        if len(raw) <= 60 or ":" in raw:
            norm, _ = _normalize_heading(lines[i])
            if norm in _ALL_HEADINGS and norm not in aliases:
                break
        collected.append(lines[i])

    return "\n".join(collected).strip()


def items(txt: str) -> list[str]:
    """Normalize non-trivial lines from a section into clean bullet items."""
    out: list[str] = []
    for raw in txt.splitlines():
        cleaned = re.sub(r"^[\s•*\-–—\d.)]+", "", raw).strip()
        if len(cleaned) >= 8 and re.search(r"[A-Za-z]", cleaned):
            out.append(cleaned[:350])
        if len(out) >= 8:
            break
    return out


def suggest_jobs(skills: list[str], limit: int = 5, target_domain: str | None = None) -> list[dict]:
    """Recommend realistic job roles ranked by weighted skill alignment."""
    skill_set = set(skills)
    if not skill_set:
        return []

    candidates = []
    for profile in JOB_PROFILES:
        matched_core = [s for s in profile["core"] if s in skill_set]
        matched_plus = [s for s in profile["plus"] if s in skill_set]
        total_matched = len(matched_core) + len(matched_plus)
        if total_matched == 0:
            continue

        plus_cap = min(len(profile["plus"]), 3)
        total_weight = len(profile["core"]) * 2 + plus_cap
        earned_weight = len(matched_core) * 2 + min(len(matched_plus), plus_cap)
        score = round(100 * earned_weight / total_weight)

        missing_core = [s for s in profile["core"] if s not in skill_set]
        missing_plus = [s for s in profile["plus"] if s not in skill_set]
        missing = (missing_core + missing_plus)[:5]

        fit = "Strong fit" if score >= 65 else ("Good fit" if score >= 40 else "Emerging fit")
        if matched_core:
            core_summary = ", ".join(matched_core[:3])
            reason = f"Matches {len(matched_core)}/{len(profile['core'])} core skills ({core_summary})."
        else:
            plus_summary = ", ".join(matched_plus[:3])
            reason = (
                f"Matches {len(matched_plus)} supporting skill(s) ({plus_summary}); "
                f"add core skills like {', '.join(missing_core[:2])}."
            )

        domain_boost = 1 if target_domain and profile.get("domain") == target_domain else 0
        candidates.append(
            {
                "title": profile["title"],
                "category": profile["category"],
                "match_score": score,
                "fit_level": fit,
                "summary": profile["summary"],
                "reason": reason,
                "matched_skills": matched_core + matched_plus,
                "missing_skills": missing,
                "_sort": (domain_boost, total_matched >= 2, score, len(matched_core), len(matched_plus)),
            }
        )

    candidates.sort(key=lambda item: item["_sort"], reverse=True)
    multi = [c for c in candidates if c["_sort"][1]]
    chosen = multi[:limit] if multi else candidates[:limit]
    for item in chosen:
        item.pop("_sort", None)
    return chosen


def _extract_candidate_name(text: str) -> str:
    """Heuristically extract the candidate name from the top lines of the resume."""
    for line in [x.strip() for x in text.splitlines()[:12] if x.strip()]:
        norm = line.lower().strip("# :•|-_")
        if norm in _IGNORED_NAMES or "@" in line or "http" in norm:
            continue
        words = line.split()
        if not (2 <= len(words) <= 4):
            continue
        if any(w.lower().strip(".,") in _NON_NAME_WORDS for w in words):
            continue
        if all(re.fullmatch(r"[A-Za-z][A-Za-z.'-]*", w) for w in words):
            return line.title() if line.isupper() else line
    return "Not identified"


def _jd_skill_importance(jd: str, skill: str) -> tuple[str, int]:
    """Classify a JD skill's importance (`high`/`medium`/`low`) and weight."""
    terms = SKILLS[skill]
    lower_jd = jd.lower()
    preferred_idx = min(
        [
            idx
            for marker in ("nice to have", "preferred", "bonus", "good to have", "optional")
            if (idx := lower_jd.find(marker)) != -1
        ],
        default=-1,
    )
    required_section = lower_jd[:preferred_idx] if preferred_idx != -1 else lower_jd
    in_required = any(has(required_section, t) for t in terms)
    mentions = sum(len(_term_pattern(t).findall(jd)) for t in terms)

    if preferred_idx != -1 and not in_required:
        return "low", 1
    if mentions >= 2 or preferred_idx != -1:
        return "high", 2
    return "medium", 2


def _match_role_profile(
    role: str,
    industry: str = "",
    responsibilities: str = "",
) -> dict | None:
    """Select the best matching JOB_PROFILES benchmark using job title, industry, and responsibilities."""
    title_text = role.strip().lower()
    industry_text = industry.strip().lower()
    resp_text = responsibilities.strip().lower()
    combined = " ".join(part for part in (title_text, industry_text, resp_text) if part)
    if not combined:
        return None

    title_tokens = set(re.findall(r"[a-z0-9+#.-]+", title_text))
    combined_tokens = set(re.findall(r"[a-z0-9+#.-]+", combined))
    explicit_skills = set(detect(combined))

    best_profile = None
    best_score = 0
    best_exact_tier1 = False

    for profile in JOB_PROFILES:
        score = 0
        has_title_or_industry_signal = False
        exact_tier1 = False
        if profile["title"].lower() == title_text and title_text:
            score += 240
            has_title_or_industry_signal = True
            exact_tier1 = True

        for alias in profile.get("aliases", []):
            if title_text and _term_pattern(alias).search(title_text):
                score += 60 + len(alias) * 2
                has_title_or_industry_signal = True
                if len(alias) >= max(4, int(len(title_text) * 0.65)):
                    exact_tier1 = True
            elif _term_pattern(alias).search(combined):
                score += 28 + len(alias)

        for kw in profile.get("industry_keywords", []):
            if industry_text and _term_pattern(kw).search(industry_text):
                score += 48 + len(kw)
                has_title_or_industry_signal = True
            elif _term_pattern(kw).search(combined):
                score += 20 + len(kw)

        for kw in profile.get("responsibility_keywords", []):
            if resp_text and _term_pattern(kw).search(resp_text):
                score += 30 + len(kw)
            elif _term_pattern(kw).search(combined):
                score += 14 + len(kw)

        profile_title_tokens = set(re.findall(r"[a-z0-9]+", profile["title"].lower()))
        title_overlap = profile_title_tokens & title_tokens
        if title_overlap:
            has_title_or_industry_signal = True
        score += 14 * len(title_overlap)
        score += 6 * len(profile_title_tokens & combined_tokens)

        if explicit_skills:
            score += 16 * len(explicit_skills & set(profile["core"]))
            score += 8 * len(explicit_skills & set(profile["plus"]))

        if title_text and not has_title_or_industry_signal:
            continue

        if score > best_score:
            best_score = score
            best_profile = profile
            best_exact_tier1 = exact_tier1

    # Check Tier 2 (compiled O*NET 31.1 global occupations) for roles not explicitly
    # covered by a high-confidence curated benchmark in JOB_PROFILES.
    onet_profile, onet_score = match_onet_occupation(role, industry, responsibilities)
    if onet_profile is not None:
        if best_profile is None or best_score < 25:
            return onet_profile
        if not best_exact_tier1 and best_score < 140 and onet_score >= 120:
            return onet_profile
        if not best_exact_tier1 and onet_score >= 280 and onet_score > best_score + 120:
            return onet_profile

    # Require a meaningful match instead of forcing an unrelated software profile
    if best_profile is not None and best_score >= 25:
        return best_profile
    return None


_CUSTOM_STOPWORDS = {
    "work", "role", "job", "skills", "skill", "ability", "experience", "knowledge",
    "responsibilities", "responsibility", "duties", "team", "tasks", "general",
}


def _extract_custom_phrases(responsibilities: str) -> dict[str, list[str]]:
    """Extract clean role-specific competency phrases for unlisted jobs."""
    if not responsibilities.strip():
        return {}
    custom: dict[str, list[str]] = {}
    chunks = re.split(r"[,;\n•|/]+|\band\b", responsibilities, flags=re.IGNORECASE)
    for raw_chunk in chunks:
        cleaned = re.sub(
            r"^(?:responsible for|experience (?:in|with)|knowledge of|ability to|manage|managing|perform|performing)\s+",
            "",
            re.sub(r"\s+", " ", raw_chunk).strip(" .:-–—"),
            flags=re.IGNORECASE,
        ).strip()
        if not cleaned or len(cleaned) < 4:
            continue
        words = cleaned.split()
        if not (1 <= len(words) <= 5):
            continue
        lower = cleaned.lower()
        if lower in _CUSTOM_STOPWORDS or all(w.lower() in _CUSTOM_STOPWORDS for w in words):
            continue
        if any(has(cleaned, term) for terms in SKILLS.values() for term in terms):
            continue
        label = " ".join(
            w if (w.isupper() and len(w) <= 4) else w.capitalize()
            for w in words
        )
        if label not in custom:
            custom[label] = [lower]
        if len(custom) >= 8:
            break
    return custom


def _build_custom_role_profile(role: str, industry: str, responsibilities: str) -> dict:
    """Create a domain-safe fallback benchmark when no built-in profile matches."""
    context = " ".join(part for part in (role, industry, responsibilities) if part.strip())
    extracted_from_context = detect(context)
    custom_terms = _extract_custom_phrases(responsibilities)

    combined_skills = extracted_from_context + [k for k in custom_terms if k not in extracted_from_context]
    core = combined_skills[:5]
    plus = combined_skills[5:10]
    industry_label = industry.strip() or "General Domain"
    summary = (
        responsibilities.strip()[:220]
        or f"Performs specialized responsibilities aligned with {role.strip() or 'the target role'}."
    )
    return {
        "title": role.strip() or "Custom Target Role",
        "category": industry_label,
        "domain": "custom",
        "core": core,
        "plus": plus,
        "custom_terms": custom_terms,
        "summary": summary,
    }


def _build_role_jd(profile: dict, role: str, industry: str = "", responsibilities: str = "") -> str:
    """Generate a structured benchmark job description from title, industry, and responsibilities."""
    role_label = role.strip() or profile["title"]
    ind_label = industry.strip() or profile["category"]
    lines = [
        f"Target Role: {role_label}",
        f"Industry / Benchmark: {ind_label} ({profile['title']})",
        f"Role Overview: {profile['summary']}",
    ]
    if responsibilities.strip():
        lines.append(f"Key Responsibilities: {responsibilities.strip()[:450]}")
    if profile["core"]:
        lines.append(f"Required Core Skills: {', '.join(profile['core'])}.")
    if profile["plus"]:
        lines.append(f"Supporting / Preferred Skills: {', '.join(profile['plus'])}.")
    return "\n".join(lines)


def _prediction_label(score: int) -> str:
    if score >= 70:
        return "Strong fit"
    if score >= 45:
        return "Good fit"
    if score >= 25:
        return "Emerging fit"
    return "Early stage"


def _prioritize_skills_for_profile(
    skills: list[str],
    profile: dict | None,
    jd_skills: list[str] | None = None,
) -> tuple[list[str], list[str]]:
    """Order detected skills by target-role relevance and return `(ordered_skills, role_relevant_skills)`."""
    if not skills:
        return [], []
    target_set: set[str] = set(jd_skills or [])
    target_domain = profile.get("domain") if profile else None
    if profile:
        target_set.update(profile.get("core", []))
        target_set.update(profile.get("plus", []))

    if not target_set and not target_domain:
        return skills, skills

    relevant = [
        s for s in skills
        if s in target_set or (target_domain and SKILL_DOMAIN.get(s) == target_domain)
    ]
    other = [s for s in skills if s not in relevant]
    return relevant + other, relevant


def analyse(
    text: str,
    jd: str = "",
    role: str = "",
    industry: str = "",
    responsibilities: str = "",
) -> dict:
    """Run deterministic rule-based analysis on extracted resume text."""
    raw_skills = detect(text)

    email = re.search(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", text, re.IGNORECASE)
    phone = next(
        (
            m.group().strip()
            for m in re.finditer(r"(?<!\w)\+?\d[\d\s().-]{7,}\d", text)
            if 10 <= len(re.sub(r"\D", "", m.group())) <= 13
        ),
        "Not identified",
    )
    has_profile_link = bool(
        re.search(r"(linkedin\.com/in/|github\.com/)", text, re.IGNORECASE)
    )
    has_contact = bool(email or phone != "Not identified" or has_profile_link)

    name = _extract_candidate_name(text)
    parts = {k: section(text, k) for k in SECTIONS}

    impact_corpus = "\n".join(filter(None, [parts["experience"], parts["projects"]])) or text
    has_metrics = bool(_METRIC_PATTERN.search(impact_corpus))
    words_lower = set(re.findall(r"[a-z]+", impact_corpus.lower()))
    has_action_verbs = len(words_lower & _ACTION_VERBS) >= 2
    word_count = len(text.split())
    has_education = bool(parts["education"] or _DEGREE_PATTERN.search(text))

    matched, missing, skill_matches = [], [], []
    match, coverage = None, None
    match_source = "none"
    matched_role_profile = ""
    generated_jd = ""
    role_prediction = None
    active_profile = None
    jd_skills: list[str] = []

    if jd.strip():
        match_source = "job_description"
        jd_skills = detect(jd)
        if role.strip() or industry.strip() or responsibilities.strip():
            active_profile = _match_role_profile(role, industry, responsibilities)
        if jd_skills:
            total_w = 0
            earned_w = 0
            for s in jd_skills:
                importance, weight = _jd_skill_importance(jd, s)
                total_w += weight
                is_hit = s in raw_skills
                if is_hit:
                    matched.append(s)
                    earned_w += weight
                else:
                    missing.append(s)
                skill_matches.append(
                    {
                        "name": s,
                        "status": "matched" if is_hit else "missing",
                        "importance": importance,
                    }
                )
            match = round(100 * earned_w / total_w) if total_w else 0
            coverage = round(100 * len(matched) / len(jd_skills))
            role_prediction = _prediction_label(match)
        else:
            coverage = 0
    elif role.strip() or industry.strip() or responsibilities.strip():
        match_source = "target_role"
        active_profile = _match_role_profile(role, industry, responsibilities)
        if active_profile is None:
            active_profile = _build_custom_role_profile(role, industry, responsibilities)
        matched_role_profile = active_profile["title"]
        generated_jd = _build_role_jd(active_profile, role, industry, responsibilities)
        custom_terms: dict[str, list[str]] = active_profile.get("custom_terms", {})

        plus_cap = min(len(active_profile["plus"]), 3)
        total_w = len(active_profile["core"]) * 2 + plus_cap
        earned_core = 0
        earned_plus = 0

        for s in active_profile["core"]:
            if s in custom_terms:
                is_hit = any(has(text, term) for term in custom_terms[s])
                if is_hit and s not in raw_skills:
                    raw_skills.append(s)
            else:
                is_hit = s in raw_skills
            if is_hit:
                matched.append(s)
                earned_core += 2
            else:
                missing.append(s)
            skill_matches.append(
                {
                    "name": s,
                    "status": "matched" if is_hit else "missing",
                    "importance": "high",
                }
            )
        for s in active_profile["plus"]:
            if s in custom_terms:
                is_hit = any(has(text, term) for term in custom_terms[s])
                if is_hit and s not in raw_skills:
                    raw_skills.append(s)
            else:
                is_hit = s in raw_skills
            if is_hit:
                matched.append(s)
                earned_plus += 1
            else:
                missing.append(s)
            skill_matches.append(
                {
                    "name": s,
                    "status": "matched" if is_hit else "missing",
                    "importance": "low",
                }
            )

        if total_w > 0:
            earned_w = earned_core + min(earned_plus, plus_cap)
            match = round(100 * earned_w / total_w)
            total_req = len(active_profile["core"]) + len(active_profile["plus"])
            coverage = round(100 * len(matched) / total_req) if total_req else 0
            role_prediction = _prediction_label(match)
        else:
            coverage = 0

    skills, role_relevant_skills = _prioritize_skills_for_profile(
        raw_skills,
        active_profile,
        jd_skills,
    )
    active_custom_terms: dict[str, list[str]] = active_profile.get("custom_terms", {}) if active_profile else {}
    skill_evidence = {
        skill: _extract_skill_evidence(text, SKILLS.get(skill) or active_custom_terms.get(skill, [skill.lower()]))
        for skill in skills
    }

    checks = {
        "Contact information": has_contact,
        "Professional summary": bool(parts["summary"]),
        "Role & domain skills": len(skills) >= 3 or bool(parts["skills"]),
        "Education": has_education,
        "Experience or projects": bool(parts["experience"] or parts["projects"]),
        "Measurable impact": has_metrics,
        "Action verbs": has_action_verbs,
        "Readable length": 120 <= word_count <= 1400 and len(text) >= 400,
    }
    quality = round(100 * sum(checks.values()) / len(checks))

    strengths = [
        label
        for label, ok in [
            ("Contact details detected", has_contact),
            (f"{len(skills)} relevant skills detected", len(skills) >= 3),
            ("Experience or projects section detected", bool(parts["experience"] or parts["projects"])),
            ("Measurable outcomes or metrics found", has_metrics),
            ("Strong action verbs used", has_action_verbs),
            ("Education background detected", has_education),
        ]
        if ok
    ] or ["Resume text was extracted and processed."]

    improvement_hints = {
        "Contact information": "Include an email address, phone number, or contact link.",
        "Professional summary": "Add a 2–4 line summary tailored to your target role.",
        "Role & domain skills": "Add a clear Skills / Competencies section listing your core domain skills.",
        "Education": "Include your degree, institution, and graduation or expected year.",
        "Experience or projects": "Add an Experience or Projects section detailing your work and outcomes.",
        "Measurable impact": "Quantify outcomes with numbers (e.g., patients/users served, latency, or % gains).",
        "Action verbs": "Start bullets with strong action verbs (led, diagnosed, built, managed, improved).",
        "Readable length": "Aim for concise, selectable text (roughly 150–1,200 words).",
    }
    improvements = [improvement_hints[k] for k, ok in checks.items() if not ok]
    if not improvements:
        improvements = ["Tailor bullet order and top skills closely to each target role."]

    suggestions = []
    for key, label, advice in [
        ("summary", "Professional summary", "Add a concise 2–4 line summary focused on your target role."),
        ("projects", "Projects", "Describe relevant work, projects, or clinical/domain initiatives and outcomes."),
        ("skills", "Skills & competencies", "Add a clearly labelled skills section aligned with your target role."),
        ("experience", "Experience", "Include clinical rotations, internships, or work experience where relevant."),
        ("education", "Education", "Include qualification, institution, and completion or expected year."),
    ]:
        if not parts[key] and not (key == "projects" and parts["experience"]):
            suggestions.append(
                {
                    "area": label,
                    "issue": f"No clear {label.lower()} section detected.",
                    "recommendation": advice,
                }
            )
    if not has_metrics:
        suggestions.append(
            {
                "area": "Measurable impact",
                "issue": "Few quantified results or scale indicators were detected.",
                "recommendation": "Where truthful, add numbers such as case volume, throughput, users, or percentage improvements.",
            }
        )
    if not suggestions:
        suggestions = [
            {
                "area": "Role tailoring",
                "issue": "Core sections and impact metrics were detected.",
                "recommendation": "Keep prioritizing the skills and outcomes most relevant to your target role.",
            }
        ]

    if match_source == "target_role":
        if match is not None:
            score_explanation = (
                f"Predicted fit for '{role.strip() or matched_role_profile}' "
                f"(benchmarked against {matched_role_profile}): "
                f"{len(matched)} of {len(matched) + len(missing)} role skills matched ({role_prediction})."
            )
        else:
            score_explanation = (
                f"Generated custom benchmark for '{matched_role_profile}', but no recognised "
                "domain skills were specified in the role context or job description."
            )
    elif match is not None:
        score_explanation = (
            f"Weighted skill match: {len(matched)} of {len(matched) + len(missing)} "
            f"recognised JD skills matched ({role_prediction})."
        )
    elif jd.strip():
        score_explanation = "No recognised domain skills found in the job description."
    else:
        score_explanation = (
            "Add a target role or job description to predict role fit. Resume quality is scored separately."
        )

    target_domain = active_profile.get("domain") if active_profile else None
    return {
        "candidate_name": name,
        "contact_email": email.group() if email else "Not identified",
        "contact_phone": phone,
        "professional_summary": parts["summary"][:700],
        "detected_skills": skills,
        "role_relevant_skills": role_relevant_skills,
        "skill_evidence": skill_evidence,
        "education": items(parts["education"]),
        "experience_summary": items(parts["experience"] or parts["projects"]),
        "strengths": strengths,
        "improvements": improvements,
        "job_match_score": match,
        "match_source": match_source,
        "matched_role_profile": matched_role_profile,
        "generated_job_description": generated_jd,
        "role_prediction": role_prediction,
        "score_explanation": score_explanation,
        "matched_skills": matched,
        "missing_skills": missing,
        "skill_matches": skill_matches,
        "suggestions": suggestions,
        "suggested_jobs": suggest_jobs(skills, target_domain=target_domain),
        "keyword_coverage": coverage,
        "formatting_feedback": [
            "Text extraction cannot fully assess visual layout, font consistency or columns.",
            "Use consistent section headings and concise bullet points.",
            "Avoid placing essential information only in images or complex graphics.",
        ],
        "quality_score": quality,
        "quality_checks": checks,
        "disclaimer": "Rule-based informational feedback only. Scores are heuristic indicators, not official ATS scores or hiring predictions.",
    }
