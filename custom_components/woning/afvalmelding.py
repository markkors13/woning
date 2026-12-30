"""Afvalmelding: een dag voor de lediging een pushbericht.

Aan/uit en het tijdstip staan in .storage en worden in het paneel (tabblad
Instellingen) gewijzigd; welke telefoons hem krijgen staat in Configuratie. De
afvalkalender is de rol "afval" van de integratie.
"""

from __future__ import annotations

from dataclasses import replace
from datetime import datetime
import logging
from typing import Any

from homeassistant.components import persistent_notification
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .afval import AfvalInstellingen, bericht, ledigingen_op, morgen
from .const import DOMAIN
from .meldingen import ontvangers

_LOGGER = logging.getLogger(__name__)

OPSLAG_VERSIE = 1
OPSLAG_SLEUTEL = "woning.afvalmelding"
TITEL = "Afval"
SOORT = "afval"
MELDING_SOORTEN = {SOORT: ("Afval aan de weg", "De dag vóór een lediging uit de afvalkalender.")}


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

    @property
    def oude_keuzes(self) -> dict[str, dict[str, Any]]:
        """Telefoons van vóór Configuratie, om over te nemen."""
        return {
            f"notify.{dienst}": {"aan": True, "soorten": [SOORT]}
            for dienst in self.instellingen.apparaten
        }

    async def zet(self, aan: bool, tijd: str) -> None:
        self.instellingen = replace(self.instellingen, aan=aan, tijd=tijd)
        await self._opslag.async_save(self.instellingen.als_dict())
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
            await self._stuur(bericht(soorten))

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

    async def _stuur(self, tekst: str) -> None:
        """Naar de telefoons uit Configuratie; is er geen, dan in Home Assistant."""
        diensten = ontvangers(self.hass, DOMAIN, SOORT)
        if not diensten:
            persistent_notification.async_create(
                self.hass, tekst, title=TITEL, notification_id="woning_afval"
            )
        for dienst in diensten:
            domein, _, naam = dienst.partition(".")
            try:
                await self.hass.services.async_call(
                    domein, naam, {"title": TITEL, "message": tekst}, blocking=True
                )
            except Exception:  # noqa: BLE001 - één telefoon mag de rest niet tegenhouden
                _LOGGER.exception("Afvalmelding naar %s mislukt", dienst)
