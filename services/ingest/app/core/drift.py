from __future__ import annotations

import hashlib
import re
from collections import Counter


SPACE_RE = re.compile(r"\s+")
PUNCT_RE = re.compile(r"[^a-zA-Z0-9\s]")


def normalize_prompt(text: str) -> str:
    text = text.lower().strip()
    text = PUNCT_RE.sub(" ", text)
    return SPACE_RE.sub(" ", text).strip()


def fingerprint_prompt(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def drift_score_against_context(prompt: str, prior_prompts: list[str]) -> float:
    if not prior_prompts:
        return 0.0

    current = Counter(prompt.split())
    aggregate = Counter()
    for prior in prior_prompts:
        aggregate.update(prior.split())

    overlap = sum(min(current[token], aggregate[token]) for token in current)
    total = max(sum(current.values()), 1)
    return round(1 - (overlap / total), 4)

