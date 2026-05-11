from app.core.drift import drift_score_against_context, normalize_prompt


def test_prompt_normalization():
    assert normalize_prompt("Hello,\nWorld!") == "hello world"


def test_drift_score_changes():
    score = drift_score_against_context("hello policy agent", ["hello support agent"])
    assert score > 0

