from __future__ import annotations

import json
from pathlib import Path


class CostCatalog:
    def __init__(self, items: list[dict]):
        self.items = items

    @classmethod
    def load(cls, path: str) -> "CostCatalog":
        items = json.loads(Path(path).read_text())
        return cls(items)

    def estimate(self, provider: str, model: str, input_tokens: int, output_tokens: int, explicit_cost: float | None) -> float:
        if explicit_cost is not None and explicit_cost > 0:
            return explicit_cost

        match = next(
            (item for item in self.items if item["provider"] == provider and item["model"] == model),
            None,
        )

        if not match:
            return 0.0

        return round(
            (input_tokens / 1000 * match["inputCostPer1k"]) + (output_tokens / 1000 * match["outputCostPer1k"]),
            6,
        )

