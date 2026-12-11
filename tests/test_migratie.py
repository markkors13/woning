"""Omzetting van de EVCC-rollen."""

from __future__ import annotations

from custom_components.woning.const import ENTITEIT_VELDEN, STANDAARD_ENTITEITEN
from custom_components.woning.migratie import zonder_evcc

OUD = {
    "weer": "weather.forecast_home",
    "auto_verbonden": "binary_sensor.evcc_peblar_business_connected",
    "auto_laadt": "binary_sensor.evcc_peblar_business_charging",
    "auto_soc": "sensor.evcc_peblar_business_vehicle_soc",
    "auto_bereik": "sensor.evcc_peblar_business_vehicle_range",
    "auto_laadvermogen": "sensor.evcc_peblar_business_charge_power",
    "sessie_energie": "sensor.evcc_peblar_business_session_energy",
    "sessie_zon": "sensor.evcc_peblar_business_session_solar_percentage",
    "sessie_prijs_kwh": "sensor.evcc_peblar_business_session_price_per_kwh",
    "sessie_kosten": "sensor.evcc_peblar_business_session_price",
    "lampen": ["light.keuken"],
    "apparaten": [],
}


def test_evcc_naar_standaard() -> None:
    nieuw = zonder_evcc(OUD)
    assert nieuw["auto_verbonden"] == "sensor.buiten_peblar_ev_charger_state"
    assert nieuw["auto_laadt"] == "sensor.buiten_peblar_ev_charger_state"
    assert nieuw["auto_soc"] == "sensor.laadplanner_geschatte_laadstand"
    assert nieuw["auto_bereik"] == "sensor.polestar_range"
    assert nieuw["auto_laadvermogen"] == "sensor.buiten_peblar_ev_charger_power"
    assert nieuw["sessie_lopend"] == "sensor.laadplanner_lopende_sessie"
    assert nieuw["sessie_laatst"] == "sensor.laadplanner_laatste_sessie"
    assert not any(rol.startswith("sessie_") and rol not in ("sessie_lopend", "sessie_laatst") for rol in nieuw)
    assert not any(isinstance(w, str) and ".evcc_" in w for w in nieuw.values())


def test_overige_rollen_blijven() -> None:
    nieuw = zonder_evcc(OUD)
    assert nieuw["weer"] == "weather.forecast_home"
    assert nieuw["lampen"] == ["light.keuken"]
    assert nieuw["apparaten"] == []


def test_eigen_keuze_blijft() -> None:
    data = {"auto_soc": "sensor.polestar_battery_charge_level"}
    assert zonder_evcc(data) == data


def test_al_omgezet_is_gelijk() -> None:
    eenmaal = zonder_evcc(OUD)
    assert zonder_evcc(eenmaal) == eenmaal


def test_standaard_zonder_evcc_en_alle_rollen_bekend() -> None:
    rollen = {rol for rol, _, _ in ENTITEIT_VELDEN}
    assert set(STANDAARD_ENTITEITEN) <= rollen
    assert not any(".evcc_" in w for w in STANDAARD_ENTITEITEN.values())
