"""Woning: overzicht van het huis, ventilatie en verlichting in één paneel.

Alleen een paneel: de integratie leest bestaande entiteiten. Het paneel
schakelt zelf de ventilatierelais en de lampen via de gewone diensten. De
mediaspelers staan in een eigen integratie (Media). Op de achtergrond loopt
alleen de afvalmelding (zie afvalmelding.py).
"""

from __future__ import annotations

import hashlib
import inspect
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import (
    config_validation as cv,
    device_registry as dr,
    entity_registry as er,
)
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .afval import TIJD_PATROON, AfvalInstellingen
from .afvalmelding import AfvalMelding, telefoons
from .apparaten import Entiteit, koppel
from .migratie import zonder_evcc
from .const import (
    CONF_APPARATEN,
    CONF_LAMPEN,
    DOMAIN,
    LIJST_VELDEN,
    PANEEL_COMPONENT,
    PANEEL_STATISCH,
    PANEEL_URL,
    STANDAARD_APPARATEN,
)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

FRONTEND_MAP = Path(__file__).parent / "frontend"
PANEEL_BESTAND = "woning-panel.js"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    websocket_api.async_register_command(hass, ws_data)
    websocket_api.async_register_command(hass, ws_afval_lees)
    websocket_api.async_register_command(hass, ws_afval_zet)
    websocket_api.async_register_command(hass, ws_afval_test)
    # Een statisch pad kan maar één keer per HA-run geregistreerd worden.
    await hass.http.async_register_static_paths(
        [StaticPathConfig(PANEEL_STATISCH, str(FRONTEND_MAP), cache_headers=False)]
    )
    return True


def apparaten_data(hass: HomeAssistant, entry: ConfigEntry) -> list[dict[str, Any]]:
    """Per gekozen apparaat: naam en welke entiteit welke rol heeft."""
    apparaten = dr.async_get(hass)
    entiteiten = er.async_get(hass)
    uit = []
    # Een entry van voor deze optie: de standaardapparaten.
    for device_id in entry.data.get(CONF_APPARATEN, STANDAARD_APPARATEN):
        apparaat = apparaten.async_get(device_id)
        if apparaat is None or apparaat.disabled_by:
            continue
        gekoppeld = koppel([
            Entiteit(e.entity_id, e.domain, e.platform, str(e.unique_id))
            for e in er.async_entries_for_device(entiteiten, device_id)
        ])
        uit.append({
            "id": device_id,
            "naam": apparaat.name_by_user,
            "model": apparaat.model,
            **gekoppeld,
        })
    return uit


def paneel_data(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    return {
        "entiteiten": {rol: waarde for rol, waarde in entry.data.items() if rol not in LIJST_VELDEN},
        "lampen": list(entry.data.get(CONF_LAMPEN, [])),
        "apparaten": apparaten_data(hass, entry),
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/data"})
@callback
def ws_data(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "niet_geladen", "De Woning-integratie is niet geladen")
        return
    connection.send_result(msg["id"], paneel_data(hass, entries[0]))


def _melding(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg_id: int) -> AfvalMelding | None:
    melding = hass.data.get(DOMAIN)
    if melding is None:
        connection.send_error(msg_id, "niet_geladen", "De Woning-integratie is niet geladen")
    return melding


def _afval_data(hass: HomeAssistant, melding: AfvalMelding) -> dict[str, Any]:
    return {
        "instellingen": melding.instellingen.als_dict(),
        "telefoons": telefoons(hass),
        "kalender": melding.kalender,
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/afval/lees"})
@callback
def ws_afval_lees(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    if melding := _melding(hass, connection, msg["id"]):
        connection.send_result(msg["id"], _afval_data(hass, melding))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/afval/zet",
        vol.Required("aan"): bool,
        vol.Required("tijd"): vol.Match(TIJD_PATROON),
        vol.Required("apparaten"): [str],
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_afval_zet(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    if not (melding := _melding(hass, connection, msg["id"])):
        return
    await melding.zet(AfvalInstellingen.uit_dict(msg))
    connection.send_result(msg["id"], _afval_data(hass, melding))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/afval/test", vol.Required("apparaten"): [str]}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_afval_test(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    if not (melding := _melding(hass, connection, msg["id"])):
        return
    try:
        tekst = await melding.test(msg["apparaten"])
    except Exception as err:  # noqa: BLE001 - de fout hoort in het paneel
        connection.send_error(msg["id"], "versturen_mislukt", str(err))
        return
    connection.send_result(msg["id"], {"tekst": tekst})


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """1.1 -> 1.2: de autogegevens komen niet meer uit EVCC."""
    if entry.version > 1:
        return False
    if entry.minor_version < 2:
        hass.config_entries.async_update_entry(
            entry, data=zonder_evcc(dict(entry.data)), minor_version=2
        )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    melding = AfvalMelding(hass, entry.data.get("afval"))
    await melding.start()
    hass.data[DOMAIN] = melding
    versie = (await async_get_integration(hass, DOMAIN)).version
    # Hash van het bestand in de URL: na elke wijziging laden browser en
    # Companion-app het nieuwe paneel, ook zonder ander versienummer.
    inhoud = await hass.async_add_executor_job((FRONTEND_MAP / PANEEL_BESTAND).read_bytes)
    versie = f"{versie}-{hashlib.sha256(inhoud).hexdigest()[:10]}"
    extra = {}
    if "handle_safe_area" in inspect.signature(panel_custom.async_register_panel).parameters:
        extra["handle_safe_area"] = True
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEEL_URL,
        webcomponent_name=PANEEL_COMPONENT,
        sidebar_title="Woning",
        sidebar_icon="mdi:home-outline",
        module_url=f"{PANEEL_STATISCH}/{PANEEL_BESTAND}?v={versie}",
        require_admin=False,
        **extra,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    frontend.async_remove_panel(hass, PANEEL_URL, warn_if_unknown=False)
    if melding := hass.data.pop(DOMAIN, None):
        melding.stop()
    return True
