"""Afvalmelding: een dag voor de lediging een pushbericht naar gekozen telefoons.

De instellingen (aan/uit, tijdstip, telefoons) staan in .storage en worden in
het paneel (tabblad Instellingen) gewijzigd; de afvalkalender is de rol
"afval" van de integratie.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util, slugify

from .afval import AfvalInstellingen, bericht, ledigingen_op, morgen, proefbericht

_LOGGER = logging.getLogger(__name__)

OPSLAG_VERSIE = 1
OPSLAG_SLEUTEL = "woning.afvalmelding"
TITEL = "Afval"


class AfvalMelding:
    def __init__(self, hass: HomeAssistant, kalender: str | None) -> None:
        self.hass = hass
        self.kalender = kalender
        self.instellingen = AfvalInstellingen()
        self._opslag: Store[dict[str, Any]] = Store(hass, OPSLAG_VERSIE, OPSLAG_SLEUTEL)
        self._stop: CALLBACK_TYPE | None = None

    async def start(self) -> None:
        self.instellingen = AfvalInstellingen.uit_dict(await self._opslag.async_load())
        self._plan()

    @callback
    def stop(self) -> None:
        if self._stop:
            self._stop()
            self._stop = None

    async def zet(self, instellingen: AfvalInstellingen) -> None:
        self.instellingen = instellingen
        await self._opslag.async_save(instellingen.als_dict())
        self._plan()

    @callback
    def _plan(self) -> None:
        self.stop()
        if not self.instellingen.aan or not self.kalender:
            return
        uur, minuut = self.instellingen.uur_minuut
        self._stop = async_track_time_change(self.hass, self._tijd, hour=uur, minute=minuut, second=0)

    async def _tijd(self, _nu: datetime) -> None:
        dag, begin, eind = morgen(dt_util.now())
        soorten = ledigingen_op(await self._items(begin, eind), dag)
        if soorten:
            await self._stuur(self.instellingen.apparaten, bericht(soorten))

    async def test(self, apparaten: list[str]) -> str:
        nu = dt_util.now()
        tekst = proefbericht(await self._items(nu, nu + timedelta(days=60)), nu.date())
        await self._stuur(apparaten, tekst, fouten_melden=True)
        return tekst

    async def _items(self, begin: datetime, eind: datetime) -> list[dict[str, Any]]:
        if not self.kalender or self.hass.states.get(self.kalender) is None:
            _LOGGER.warning("Afvalmelding: afvalkalender %s niet gevonden", self.kalender)
            return []
        antwoord = await self.hass.services.async_call(
            "calendar",
            "get_events",
            {"entity_id": self.kalender, "start_date_time": begin, "end_date_time": eind},
            blocking=True,
            return_response=True,
        )
        return list((antwoord or {}).get(self.kalender, {}).get("events", []))

    async def _stuur(self, apparaten: list[str], tekst: str, fouten_melden: bool = False) -> None:
        fouten = []
        for dienst in apparaten:
            if not self.hass.services.has_service("notify", dienst):
                _LOGGER.warning("Afvalmelding: notify.%s bestaat niet (meer)", dienst)
                fouten.append(dienst)
                continue
            try:
                await self.hass.services.async_call(
                    "notify", dienst, {"title": TITEL, "message": tekst}, blocking=True
                )
            except Exception:  # noqa: BLE001 - één telefoon mag de rest niet tegenhouden
                _LOGGER.exception("Afvalmelding naar notify.%s mislukt", dienst)
                fouten.append(dienst)
        if fouten and fouten_melden:
            raise RuntimeError(f"Versturen mislukt naar: {', '.join(fouten)}")


def telefoons(hass: HomeAssistant) -> list[dict[str, str]]:
    """De notify-diensten van de Companion-app, met de naam van de telefoon."""
    diensten = set(hass.services.async_services_for_domain("notify"))
    namen = {}
    for entry in hass.config_entries.async_entries("mobile_app"):
        naam = entry.data.get("device_name") or entry.title
        namen[f"mobile_app_{slugify(naam)}"] = naam
    return sorted(
        (
            {"id": dienst, "naam": namen.get(dienst, dienst.removeprefix("mobile_app_").replace("_", " "))}
            for dienst in diensten
            if dienst.startswith("mobile_app_")
        ),
        key=lambda t: t["naam"].lower(),
    )
