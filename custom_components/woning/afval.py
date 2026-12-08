"""Afvalmelding: welke lediging er morgen is en de tekst van de melding.

Zonder Home Assistant: los te testen. De planning en het versturen staan in
`afvalmelding.py`.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
import re
from typing import Any

STANDAARD_TIJD = "19:00"
TIJD_PATROON = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


@dataclass
class AfvalInstellingen:
    """Opgeslagen in .storage; `apparaten` zijn notify-diensten (mobile_app_…)."""

    aan: bool = False
    tijd: str = STANDAARD_TIJD
    apparaten: list[str] = field(default_factory=list)

    @classmethod
    def uit_dict(cls, data: dict[str, Any] | None) -> AfvalInstellingen:
        data = data or {}
        tijd = data.get("tijd")
        return cls(
            aan=bool(data.get("aan", False)),
            tijd=tijd if isinstance(tijd, str) and TIJD_PATROON.match(tijd) else STANDAARD_TIJD,
            apparaten=[a for a in data.get("apparaten") or [] if isinstance(a, str) and a],
        )

    def als_dict(self) -> dict[str, Any]:
        return {"aan": self.aan, "tijd": self.tijd, "apparaten": list(self.apparaten)}

    @property
    def uur_minuut(self) -> tuple[int, int]:
        uur, minuut = self.tijd.split(":")
        return int(uur), int(minuut)


def _begindatum(waarde: Any) -> date | None:
    """Begin van een agenda-item: "2026-12-18" (hele dag) of een tijdstip."""
    if isinstance(waarde, datetime):
        return waarde.date()
    if isinstance(waarde, date):
        return waarde
    if isinstance(waarde, str):
        try:
            return date.fromisoformat(waarde[:10])
        except ValueError:
            return None
    return None


def ledigingen_op(items: list[dict[str, Any]], dag: date) -> list[str]:
    """Soorten afval die op `dag` opgehaald worden, in volgorde, zonder dubbelen."""
    soorten: list[str] = []
    for item in items:
        soort = str(item.get("summary") or "").strip()
        if soort and _begindatum(item.get("start")) == dag and soort not in soorten:
            soorten.append(soort)
    return soorten


def opsomming(soorten: list[str]) -> str:
    if len(soorten) <= 1:
        return "".join(soorten)
    return f"{', '.join(soorten[:-1])} en {soorten[-1]}"


def bericht(soorten: list[str]) -> str:
    """"Morgen wordt GFT opgehaald." of "Morgen worden GFT en Papier opgehaald."."""
    werkwoord = "wordt" if len(soorten) == 1 else "worden"
    return f"Morgen {werkwoord} {opsomming(soorten)} opgehaald."


DAGEN = ("maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag")
MAANDEN = ("januari", "februari", "maart", "april", "mei", "juni", "juli",
           "augustus", "september", "oktober", "november", "december")


def datum_tekst(dag: date) -> str:
    """"vrijdag 18 december"."""
    return f"{DAGEN[dag.weekday()]} {dag.day} {MAANDEN[dag.month - 1]}"


def proefbericht(items: list[dict[str, Any]], vandaag: date) -> str:
    """Tekst voor de testknop: de eerstvolgende lediging (na vandaag)."""
    dagen = sorted({d for item in items if (d := _begindatum(item.get("start"))) and d > vandaag})
    if not dagen:
        return "Testmelding: de afvalmelding werkt. Er staat de komende tijd geen lediging in de kalender."
    eerste = dagen[0]
    soorten = ledigingen_op(items, eerste)
    werkwoord = "wordt" if len(soorten) == 1 else "worden"
    return f"Testmelding: op {datum_tekst(eerste)} {werkwoord} {opsomming(soorten)} opgehaald."


def morgen(nu: datetime) -> tuple[date, datetime, datetime]:
    """Morgen als datum en als [begin, eind) in de tijdzone van `nu`.

    Rekenen met een tijdzone-bewuste datetime gaat op de klok: +1 dag is
    ook rond de zomertijdwissel de volgende middernacht.
    """
    begin = (nu + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    return begin.date(), begin, begin + timedelta(days=1)
