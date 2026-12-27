"""Constanten voor de Woning-integratie."""

from __future__ import annotations

DOMAIN = "woning"

# Lampen voor het tabblad Verlichting (lijst, in deze volgorde getoond).
CONF_LAMPEN = "lampen"
# Huishoudelijke apparaten (apparaat-id's) voor de tegel Apparaten in Overzicht.
CONF_APPARATEN = "apparaten"
# Velden van het verhuisde tabblad Media (nu de integratie Media): kunnen nog
# in een bestaande entry staan, maar zijn geen entiteit van het paneel.
OUDE_VELDEN = ("media", "media_cast")
LIJST_VELDEN = (CONF_LAMPEN, CONF_APPARATEN, *OUDE_VELDEN)

# (rol, domeinen, verplicht). Volgorde = volgorde in het formulier.
ENTITEIT_VELDEN: list[tuple[str, list[str], bool]] = [
    # Overzicht: nu
    ("weer", ["weather"], False),
    ("buiten", ["sensor"], False),
    ("binnen", ["sensor"], False),
    ("afval", ["calendar"], False),
    # Energie (tellers in kWh)
    ("energie_afname", ["sensor"], False),
    ("energie_teruglevering", ["sensor"], False),
    ("energie_zon", ["sensor"], False),
    ("energie_verwarming", ["sensor"], False),
    ("energie_warm_water", ["sensor"], False),
    ("energie_koelen", ["sensor"], False),
    ("energie_auto", ["sensor"], False),
    # Zonnepanelen
    ("zon_vermogen", ["sensor"], False),
    ("thuisverbruik", ["sensor"], False),
    ("net_vermogen", ["sensor"], False),
    ("zon_verwacht", ["sensor"], False),
    # Warmtepomp
    ("wp_status", ["sensor"], False),
    ("wp_vermogen", ["sensor"], False),
    ("wp_compressor", ["sensor"], False),
    ("boiler", ["sensor"], False),
    # Laden. Aangesloten/laadt: een binary sensor (aan) of een statussensor
    # zoals die van de Peblar (suspended/charging/no_ev_connected).
    ("auto_verbonden", ["binary_sensor", "sensor"], False),
    ("auto_laadt", ["binary_sensor", "sensor"], False),
    ("auto_soc", ["sensor"], False),
    ("auto_bereik", ["sensor"], False),
    ("auto_laadvermogen", ["sensor"], False),
    # Sessiesensoren van de Laadplanner: kWh als state, kosten en aandeel zon
    # als attributen. De lopende sessie gaat voor, anders de laatste.
    ("sessie_lopend", ["sensor"], False),
    ("sessie_laatst", ["sensor"], False),
    # Ventilatie: twee relais; geen van beide aan = laag.
    ("wtw_midden", ["switch"], False),
    ("wtw_hoog", ["switch"], False),
    ("co2", ["sensor"], False),
    ("tvoc", ["sensor"], False),
    # Watermeter: totaalstand (m³) en doorstroming (L/min).
    ("water_totaal", ["sensor"], False),
    ("water_doorstroming", ["sensor"], False),
]

# In het formulier alleen sensoren van deze soort aanbieden.
APPARAATKLASSEN: dict[str, str] = {
    "water_totaal": "water",
    "water_doorstroming": "volume_flow_rate",
}

# Standaardwaarden, gecontroleerd in Home Assistant op 2026-12-06.
STANDAARD_ENTITEITEN: dict[str, str] = {
    "weer": "weather.open_meteo",
    "buiten": "sensor.ebusd_ctlv_ebusd_ctlv_displayedoutsidetemp_tempv",
    "binnen": "sensor.ebusd_ctlv_ebusd_ctlv_z1roomtemp_tempv",
    "afval": "calendar.afvalbeheer_omrin",
    "energie_afname": "sensor.p1_meter_energy_import",
    "energie_teruglevering": "sensor.p1_meter_energy_export",
    "energie_zon": "sensor.solaredge_i1_ac_energy",
    "energie_verwarming": "sensor.warmtepomp_energie_verwarming",
    "energie_warm_water": "sensor.warmtepomp_energie_warm_water",
    "energie_koelen": "sensor.warmtepomp_energie_koelen",
    "energie_auto": "sensor.buiten_peblar_ev_charger_lifetime_energy",
    "zon_vermogen": "sensor.solaredge_i1_ac_power",
    "thuisverbruik": "sensor.thuisverbruik",
    "net_vermogen": "sensor.p1_meter_power",
    "zon_verwacht": "sensor.solcast_pv_forecast_forecast_today",
    "wp_status": "sensor.ebusd_hmu00_ebusd_hmu00_statuscode",
    "wp_vermogen": "sensor.ebusd_hmu00_rundataelectricpowerconsumption",
    "wp_compressor": "sensor.ebusd_hmu00_ebusd_hmu00_compressorspeedsensor",
    "boiler": "sensor.ebusd_ctlv_ebusd_ctlv_warmwasserstoragetemp_tempv",
    # Laden: sinds 2026-12-11 zonder EVCC (Peblar, Polestar, Laadplanner).
    "auto_verbonden": "sensor.buiten_peblar_ev_charger_state",
    "auto_laadt": "sensor.buiten_peblar_ev_charger_state",
    "auto_soc": "sensor.laadplanner_geschatte_laadstand",
    "auto_bereik": "sensor.polestar_range",
    "auto_laadvermogen": "sensor.buiten_peblar_ev_charger_power",
    "sessie_lopend": "sensor.laadplanner_lopende_sessie",
    "sessie_laatst": "sensor.laadplanner_laatste_sessie",
    "wtw_midden": "switch.sonoff_1001f2355c_1",
    "wtw_hoog": "switch.sonoff_1001f2355c_2",
    "co2": "sensor.luchtkwaliteit_eco2",
    "tvoc": "sensor.luchtkwaliteit_tvoc",
}

# Rollen die naar EVCC wezen: vervallen (sessie_*) of naar de nieuwe standaard.
EVCC_PREFIXEN = ("binary_sensor.evcc_", "sensor.evcc_")
VERVALLEN_ROLLEN = ("sessie_energie", "sessie_zon", "sessie_prijs_kwh", "sessie_kosten")

# De verlichtingssectie van het dashboard "Mijn woning".
STANDAARD_LAMPEN = [
    "light.benedenverdieping",
    "light.woonkamer",
    "light.keuken",
    "light.kookeiland",
    "light.hal",
    "light.slaapkamer",
    "light.mara",
    "light.zolder_overloop",
    "light.buiten",
    "light.achterdeur",
]

# Vaatwasser (Siemens), wasmachine (Bosch), droger (LG); gecontroleerd op 2026-12-08.
STANDAARD_APPARATEN = [
    "220ed31406e304f11d85067194cabdec",
    "bceec2ad0af198b6b4ce3c8b17d5d594",
    "2c40afcc7397e41c9141ca3580f266cf",
]

# Paneel.
PANEEL_URL = "woning"
PANEEL_COMPONENT = "woning-panel"
PANEEL_STATISCH = "/woning_static"
