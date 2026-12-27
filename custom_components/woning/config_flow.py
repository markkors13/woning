"""Config flow en options flow voor de Woning-integratie."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er, selector

from .const import (
    APPARAATKLASSEN,
    CONF_APPARATEN,
    CONF_LAMPEN,
    DOMAIN,
    ENTITEIT_VELDEN,
    STANDAARD_APPARATEN,
    STANDAARD_ENTITEITEN,
    STANDAARD_LAMPEN,
)

ROLLEN = {rol for rol, _, _ in ENTITEIT_VELDEN} | {CONF_LAMPEN, CONF_APPARATEN}


def _bestaat(hass: HomeAssistant, entity_id: str) -> bool:
    """Ook kort na een herstart, als de entiteit nog geen state heeft."""
    return (
        hass.states.get(entity_id) is not None
        or er.async_get(hass).async_get(entity_id) is not None
    )


def _schema() -> vol.Schema:
    """Zonder defaults: voorgestelde waarden, zodat een veld leeg te maken is."""
    velden: dict[Any, Any] = {}
    for rol, domeinen, verplicht in ENTITEIT_VELDEN:
        sleutel = vol.Required if verplicht else vol.Optional
        filter_ = selector.EntitySelectorConfig(domain=domeinen)
        if klasse := APPARAATKLASSEN.get(rol):
            filter_["device_class"] = klasse
        velden[sleutel(rol)] = selector.EntitySelector(filter_)
    velden[vol.Optional(CONF_LAMPEN)] = selector.EntitySelector(
        selector.EntitySelectorConfig(domain="light", multiple=True)
    )
    velden[vol.Optional(CONF_APPARATEN)] = selector.DeviceSelector(
        selector.DeviceSelectorConfig(multiple=True)
    )
    return vol.Schema(velden)


def _controleer(hass: HomeAssistant, invoer: dict[str, Any]) -> dict[str, str]:
    fouten = {}
    for rol, waarde in invoer.items():
        if rol not in ROLLEN or rol == CONF_APPARATEN or not waarde:
            continue
        waarden = waarde if isinstance(waarde, list) else [waarde]
        if not all(_bestaat(hass, entity_id) for entity_id in waarden):
            fouten[rol] = "entiteit_onbekend"
    return fouten


def _standaard(hass: HomeAssistant) -> dict[str, Any]:
    standaard: dict[str, Any] = {
        rol: entity_id
        for rol, entity_id in STANDAARD_ENTITEITEN.items()
        if _bestaat(hass, entity_id)
    }
    lampen = [entity_id for entity_id in STANDAARD_LAMPEN if _bestaat(hass, entity_id)]
    if lampen:
        standaard[CONF_LAMPEN] = lampen
    apparaten = dr.async_get(hass)
    gevonden = [d for d in STANDAARD_APPARATEN if apparaten.async_get(d) is not None]
    if gevonden:
        standaard[CONF_APPARATEN] = gevonden
    return standaard


def _schoon(invoer: dict[str, Any]) -> dict[str, Any]:
    # Alleen bekende rollen: oude velden (media) verdwijnen bij het opslaan.
    # Apparaten ook leeg bewaren: zonder sleutel gelden de standaardapparaten.
    schoon = {rol: waarde for rol, waarde in invoer.items() if rol in ROLLEN and waarde}
    schoon[CONF_APPARATEN] = list(invoer.get(CONF_APPARATEN) or [])
    return schoon


class WoningConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1
    MINOR_VERSION = 2

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        fouten: dict[str, str] = {}
        if user_input is not None:
            fouten = _controleer(self.hass, user_input)
            if not fouten:
                return self.async_create_entry(title="Woning", data=_schoon(user_input))
        return self.async_show_form(
            step_id="user",
            data_schema=self.add_suggested_values_to_schema(
                _schema(), user_input or _standaard(self.hass)
            ),
            errors=fouten,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> WoningOptionsFlow:
        return WoningOptionsFlow()


class WoningOptionsFlow(OptionsFlowWithReload):
    """De gekoppelde entiteiten en lampen."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        fouten: dict[str, str] = {}
        if user_input is not None:
            fouten = _controleer(self.hass, user_input)
            if not fouten:
                self.hass.config_entries.async_update_entry(
                    self.config_entry, data=_schoon(user_input)
                )
                return self.async_create_entry(data={})
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                _schema(), user_input or self._huidig()
            ),
            errors=fouten,
        )

    def _huidig(self) -> dict[str, Any]:
        """Een entry van voor de apparaten krijgt die als voorstel."""
        huidig = dict(self.config_entry.data)
        if CONF_APPARATEN not in huidig:
            huidig[CONF_APPARATEN] = _standaard(self.hass).get(CONF_APPARATEN, [])
        return huidig
