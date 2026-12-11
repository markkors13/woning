"""Omzetting van opgeslagen entry-data naar een nieuwere indeling (zonder HA)."""

from __future__ import annotations

from typing import Any

from .const import EVCC_PREFIXEN, STANDAARD_ENTITEITEN, VERVALLEN_ROLLEN

SESSIE_ROLLEN = ("sessie_lopend", "sessie_laatst")


def zonder_evcc(data: dict[str, Any]) -> dict[str, Any]:
    """Vervang EVCC-entiteiten door de standaard (Peblar, Polestar, Laadplanner).

    Een rol die naar EVCC wees, krijgt de nieuwe standaard; de vier losse
    sessierollen vervallen. Wie EVCC gebruikte, krijgt de sessiesensoren van de
    Laadplanner. Rollen die al ergens anders naar wezen, blijven ongemoeid.
    """
    nieuw = {rol: waarde for rol, waarde in data.items() if rol not in VERVALLEN_ROLLEN}
    omgezet = any(rol in data for rol in VERVALLEN_ROLLEN)
    for rol, waarde in list(nieuw.items()):
        if isinstance(waarde, str) and waarde.startswith(EVCC_PREFIXEN):
            omgezet = True
            if rol in STANDAARD_ENTITEITEN:
                nieuw[rol] = STANDAARD_ENTITEITEN[rol]
            else:
                del nieuw[rol]
    if omgezet:
        for rol in SESSIE_ROLLEN:
            nieuw.setdefault(rol, STANDAARD_ENTITEITEN[rol])
    return nieuw
