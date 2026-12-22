"""The engine and the finance model must use the same value per rescued and stopped order."""
import json
from pathlib import Path

from engine.config import VALUE_RESCUED_TK, VALUE_STOPPED_TK

FACTS = json.loads((Path(__file__).parents[2] / "finance/out/model.json").read_text())["facts"]


def test_order_values_match_the_finance_model():
    assert (VALUE_RESCUED_TK, VALUE_STOPPED_TK) == (FACTS["rescued_tk"], FACTS["stopped_tk"])
