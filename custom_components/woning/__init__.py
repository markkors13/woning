"""Woning: overzicht van het huis, ventilatie en verlichting in één paneel.

Alleen een paneel: de integratie leest bestaande entiteiten. Het paneel
schakelt zelf de ventilatierelais, de lampen en de mediaspelers via de
gewone diensten.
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
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .const import (
    CONF_LAMPEN,
    CONF_MEDIA,
    CONF_MEDIA_CAST,
    DOMAIN,
    LIJST_VELDEN,
    PANEEL_COMPONENT,
    PANEEL_STATISCH,
    PANEEL_URL,
    STANDAARD_MEDIA,
    STANDAARD_MEDIA_CAST,
)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

FRONTEND_MAP = Path(__file__).parent / "frontend"
PANEEL_BESTAND = "woning-panel.js"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    websocket_api.async_register_command(hass, ws_data)
    # Een statisch pad kan maar één keer per HA-run geregistreerd worden.
    await hass.http.async_register_static_paths(
        [StaticPathConfig(PANEEL_STATISCH, str(FRONTEND_MAP), cache_headers=False)]
    )
    return True


def paneel_data(entry: ConfigEntry) -> dict[str, Any]:
    return {
        "entiteiten": {rol: waarde for rol, waarde in entry.data.items() if rol not in LIJST_VELDEN},
        "lampen": list(entry.data.get(CONF_LAMPEN, [])),
        # Nog nooit ingesteld (bestaande installatie): het oude mediadashboard.
        "media": list(entry.data.get(CONF_MEDIA, STANDAARD_MEDIA)),
        "media_cast": list(entry.data.get(CONF_MEDIA_CAST, STANDAARD_MEDIA_CAST)),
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
    connection.send_result(msg["id"], paneel_data(entries[0]))


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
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
    return True
