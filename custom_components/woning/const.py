"""Constanten voor de Woning-integratie."""

from __future__ import annotations

DOMAIN = "woning"

# Lampen voor het tabblad Verlichting (lijst, in deze volgorde getoond).
CONF_LAMPEN = "lampen"
# Mediaspelers voor het tabblad Media (lijst, in deze volgorde getoond).
CONF_MEDIA = "media"
# Chromecast-spelers die bij een speler hierboven horen (zelfde naam): wat er
# speelt en de afspeelknoppen komen daarvandaan.
CONF_MEDIA_CAST = "media_cast"
LIJST_VELDEN = (CONF_LAMPEN, CONF_MEDIA, CONF_MEDIA_CAST)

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
    # Laden
    ("auto_verbonden", ["binary_sensor"], False),
    ("auto_laadt", ["binary_sensor"], False),
    ("auto_soc", ["sensor"], False),
    ("auto_bereik", ["sensor"], False),
    ("auto_laadvermogen", ["sensor"], False),
    ("sessie_energie", ["sensor"], False),
    ("sessie_zon", ["sensor"], False),
    ("sessie_prijs_kwh", ["sensor"], False),
    ("sessie_kosten", ["sensor"], False),
    # Ventilatie: twee relais; geen van beide aan = laag.
    ("wtw_midden", ["switch"], False),
    ("wtw_hoog", ["switch"], False),
    ("co2", ["sensor"], False),
    ("tvoc", ["sensor"], False),
]

# Standaardwaarden, gecontroleerd in Home Assistant op 2026-12-06.
STANDAARD_ENTITEITEN: dict[str, str] = {
    "weer": "weather.forecast_home",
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
    "wp_vermogen": "sensor.ebusd_hmu00_ebusd_hmu00_currentconsumedpower",
    "wp_compressor": "sensor.ebusd_hmu00_ebusd_hmu00_compressorspeedsensor",
    "boiler": "sensor.ebusd_ctlv_ebusd_ctlv_warmwasserstoragetemp_tempv",
    "auto_verbonden": "binary_sensor.evcc_peblar_business_connected",
    "auto_laadt": "binary_sensor.evcc_peblar_business_charging",
    "auto_soc": "sensor.evcc_peblar_business_vehicle_soc",
    "auto_bereik": "sensor.evcc_peblar_business_vehicle_range",
    "auto_laadvermogen": "sensor.evcc_peblar_business_charge_power",
    "sessie_energie": "sensor.evcc_peblar_business_session_energy",
    "sessie_zon": "sensor.evcc_peblar_business_session_solar_percentage",
    "sessie_prijs_kwh": "sensor.evcc_peblar_business_session_price_per_kwh",
    "sessie_kosten": "sensor.evcc_peblar_business_session_price",
    "wtw_midden": "switch.sonoff_1001f2355c_1",
    "wtw_hoog": "switch.sonoff_1001f2355c_2",
    "co2": "sensor.luchtkwaliteit_eco2",
    "tvoc": "sensor.luchtkwaliteit_tvoc",
}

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

# Het dashboard "Media-apparaten".
STANDAARD_MEDIA = [
    "media_player.sony_kd_55ag8",
    "media_player.soundbar_woonkamer_2",
    "media_player.lg_webos_tv_43uh610v_zb",
    "media_player.lg_webos_tv_nano816na",
    "media_player.soundbar_keuken",
]

# Chromecast van de Q-Series Soundbar in de woonkamer.
STANDAARD_MEDIA_CAST = ["media_player.q_series_soundbar_2"]

# Paneel.
PANEEL_URL = "woning"
PANEEL_COMPONENT = "woning-panel"
PANEEL_STATISCH = "/woning_static"
