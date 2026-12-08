"""Unit-tests voor de afvalmelding: lediging van morgen, teksten en instellingen."""

from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from custom_components.woning.afval import (
    STANDAARD_TIJD,
    AfvalInstellingen,
    bericht,
    datum_tekst,
    ledigingen_op,
    morgen,
    proefbericht,
)

AMS = ZoneInfo("Europe/Amsterdam")

# Zoals calendar.get_events ze voor de Omrin-kalender teruggeeft.
ITEMS = [
    {"start": "2026-12-18", "end": "2026-12-19", "summary": "GFT"},
    {"start": "2026-12-23", "end": "2026-12-24", "summary": "Papier"},
    {"start": "2026-12-21", "end": "2026-12-22", "summary": "Restafval"},
]


def test_ledigingen_op_alleen_die_dag():
    assert ledigingen_op(ITEMS, date(2026, 12, 18)) == ["GFT"]
    assert ledigingen_op(ITEMS, date(2026, 12, 19)) == []


def test_ledigingen_op_meerdere_en_dubbel():
    items = [*ITEMS, {"start": "2026-12-18", "summary": "Papier"}, {"start": "2026-12-18", "summary": "GFT"}]
    assert ledigingen_op(items, date(2026, 12, 18)) == ["GFT", "Papier"]


def test_ledigingen_op_met_tijdstip():
    items = [{"start": "2026-12-18T07:00:00+01:00", "summary": "GFT"}]
    assert ledigingen_op(items, date(2026, 12, 18)) == ["GFT"]


def test_bericht():
    assert bericht(["GFT"]) == "Morgen wordt GFT opgehaald."
    assert bericht(["GFT", "Papier"]) == "Morgen worden GFT en Papier opgehaald."
    assert bericht(["GFT", "Papier", "PMD"]) == "Morgen worden GFT, Papier en PMD opgehaald."


def test_testbericht_eerstvolgende():
    assert proefbericht(ITEMS, date(2026, 12, 8)) == "Testmelding: op vrijdag 18 december wordt GFT opgehaald."
    # Vandaag telt niet mee.
    assert "maandag 21 december" in proefbericht(ITEMS, date(2026, 12, 18))
    assert "geen lediging" in proefbericht([], date(2026, 12, 8))


def test_datum_tekst():
    assert datum_tekst(date(2026, 12, 23)) == "woensdag 23 december"


def test_morgen_rond_zomertijd():
    dag, begin, eind = morgen(datetime(2026, 3, 28, 19, 0, tzinfo=AMS))
    assert dag == date(2026, 3, 29)
    assert begin == datetime(2026, 3, 29, tzinfo=AMS)
    assert eind == datetime(2026, 3, 30, tzinfo=AMS)


def test_instellingen_uit_dict():
    standaard = AfvalInstellingen.uit_dict(None)
    assert (standaard.aan, standaard.tijd, standaard.apparaten) == (False, STANDAARD_TIJD, [])
    ingesteld = AfvalInstellingen.uit_dict({"aan": True, "tijd": "20:15", "apparaten": ["mobile_app_x", "", 3]})
    assert ingesteld.als_dict() == {"aan": True, "tijd": "20:15", "apparaten": ["mobile_app_x"]}
    assert ingesteld.uur_minuut == (20, 15)
    assert AfvalInstellingen.uit_dict({"tijd": "25:00"}).tijd == STANDAARD_TIJD
