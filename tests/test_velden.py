"""De entiteitvelden en hun labels."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from custom_components.woning.const import (
    APPARAATKLASSEN,
    CONF_APPARATEN,
    CONF_LAMPEN,
    ENTITEIT_VELDEN,
    STANDAARD_ENTITEITEN,
)

MAP = Path(__file__).resolve().parents[1] / "custom_components" / "woning"
ROLLEN = {rol for rol, _, _ in ENTITEIT_VELDEN}


def test_water_optioneel_en_zonder_standaard() -> None:
    velden = {rol: verplicht for rol, _, verplicht in ENTITEIT_VELDEN}
    for rol in ("water_totaal", "water_doorstroming"):
        assert velden[rol] is False
        assert rol not in STANDAARD_ENTITEITEN
    assert set(APPARAATKLASSEN) <= ROLLEN


@pytest.mark.parametrize("bestand", ["strings.json", "translations/en.json", "translations/nl.json"])
def test_elk_veld_heeft_een_label(bestand: str) -> None:
    tekst = json.loads((MAP / bestand).read_text(encoding="utf-8"))
    velden = ROLLEN | {CONF_LAMPEN, CONF_APPARATEN}
    assert set(tekst["config"]["step"]["user"]["data"]) == velden
    assert set(tekst["options"]["step"]["init"]["data"]) == velden
