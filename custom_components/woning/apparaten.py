"""Huishoudelijke apparaten: welke entiteit van een apparaat welke rol heeft.

Zonder Home Assistant: los te testen. Herkend op de unique_id, die niet
verandert als een entiteit hernoemd wordt:

- Home Connect (home_connect_alt): ``<haId>_<sleutel>``, bijvoorbeeld
  ``015060394217004835_bsh_common_status_operationstate``. De haId kan zelf
  liggende streepjes hebben (``bosch_wawh2643nl_68a40e2ad145``): daarom op
  het einde vergeleken.
- LG ThinQ (smartthinq_sensors): ``DRYER:<uuid>`` voor de hoofdsensor en
  ``DRYER:<uuid>-<kenmerk>`` voor de rest.
"""

from __future__ import annotations

from dataclasses import dataclass

HOME_CONNECT = "home_connect_alt"
THINQ = "smartthinq_sensors"

# (domein, sleutel) -> rol
HC_ROLLEN: dict[tuple[str, str], str] = {
    ("sensor", "bsh_common_status_operationstate"): "status",
    ("sensor", "bsh_common_setting_powerstate"): "aan",
    ("binary_sensor", "connected"): "verbonden",
    ("binary_sensor", "bsh_common_status_doorstate"): "deur",
    ("sensor", "active_program"): "programma",
    ("sensor", "selected_program"): "gekozen",
    ("sensor", "bsh_common_option_remainingprogramtime"): "eind",
    ("binary_sensor", "bsh_common_option_remainingprogramtimeisestimated"): "geschat",
    ("sensor", "bsh_common_option_programprogress"): "voortgang",
    ("sensor", "bsh_common_option_startinrelative"): "uitstel",
    ("sensor", "bsh_common_option_estimatedtotalprogramtime"): "totaal",
    ("sensor", "bsh_common_option_energyforecast"): "energie",
    ("sensor", "bsh_common_option_waterforecast"): "water",
    ("sensor", "laundrycare_washer_option_temperature"): "temperatuur",
    ("sensor", "laundrycare_washer_option_spinspeed"): "centrifuge",
    ("sensor", "laundrycare_washer_option_processphase"): "fase",
}
# Programma-opties (aan/uit) die het paneel toont als ze aan staan.
HC_OPTIES: dict[str, str] = {
    "dishcare_dishwasher_option_halfload": "Halve lading",
    "dishcare_dishwasher_option_hygieneplus": "Hygiene Plus",
    "dishcare_dishwasher_option_intensivzone": "IntensiveZone",
    "dishcare_dishwasher_option_variospeedplus": "VarioSpeed Plus",
    "dishcare_dishwasher_option_silenceondemand": "Stil",
    "laundrycare_washer_option_prewash": "Voorwas",
    "laundrycare_washer_option_rinseplus1": "Extra spoelen",
}

THINQ_ROLLEN: dict[tuple[str, str], str] = {
    ("sensor", ""): "hoofd",
    ("sensor", "run_state"): "status",
    ("sensor", "process_state"): "fase",
    ("sensor", "current_course"): "programma",
    ("sensor", "remain_time"): "resterend",
    ("sensor", "initial_time"): "totaal",
    ("sensor", "dry_level"): "droogniveau",
    ("sensor", "error_message"): "foutmelding",
    ("binary_sensor", "run_completed"): "klaar",
    ("binary_sensor", "error_state"): "storing",
}
THINQ_SOORTEN = {"DRYER": "droger", "WASHER": "wasmachine", "DISHWASHER": "vaatwasser"}


@dataclass(frozen=True)
class Entiteit:
    entity_id: str
    domein: str
    platform: str
    unique_id: str


HC_SLEUTELS = sorted({s for _, s in HC_ROLLEN} | set(HC_OPTIES), key=len, reverse=True)


def _hc_sleutel(unique_id: str) -> str:
    """De bekende sleutel waar de unique_id op eindigt, anders ""."""
    return next((s for s in HC_SLEUTELS if unique_id.endswith(f"_{s}")), "")


def _thinq_kenmerk(unique_id: str) -> tuple[str, str]:
    """("DRYER", "run_state") uit "DRYER:<uuid>-run_state"; de uuid bevat zelf streepjes."""
    soort, _, rest = unique_id.partition(":")
    delen = rest.split("-")
    # Een uuid heeft vijf delen; alles daarna is het kenmerk (dat zelf geen streepje heeft).
    return soort, "-".join(delen[5:]) if len(delen) > 5 else ""


def koppel(entiteiten: list[Entiteit]) -> dict:
    """Soort apparaat, rollen (rol -> entity_id) en opties (entity_id -> naam)."""
    rollen: dict[str, str] = {}
    opties: dict[str, str] = {}
    soort = "apparaat"
    for e in sorted(entiteiten, key=lambda e: e.entity_id):
        if e.platform == HOME_CONNECT:
            sleutel = _hc_sleutel(e.unique_id)
            if "_dishcare_dishwasher_" in e.unique_id:
                soort = "vaatwasser"
            elif "_laundrycare_washer_" in e.unique_id:
                soort = "wasmachine"
            elif "_laundrycare_dryer_" in e.unique_id:
                soort = "droger"
            rol = HC_ROLLEN.get((e.domein, sleutel))
            if e.domein == "binary_sensor" and sleutel in HC_OPTIES:
                opties[e.entity_id] = HC_OPTIES[sleutel]
        elif e.platform == THINQ:
            apparaat, kenmerk = _thinq_kenmerk(e.unique_id)
            soort = THINQ_SOORTEN.get(apparaat, soort)
            rol = THINQ_ROLLEN.get((e.domein, kenmerk))
        else:
            continue
        if rol and rol not in rollen:
            rollen[rol] = e.entity_id
    merk = next((e.platform for e in entiteiten if e.platform in (HOME_CONNECT, THINQ)), None)
    return {
        "soort": soort,
        "bron": {HOME_CONNECT: "home_connect", THINQ: "thinq"}.get(merk),
        "rollen": rollen,
        "opties": opties,
    }
