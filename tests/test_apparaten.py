from custom_components.woning.apparaten import Entiteit, koppel

HC = "home_connect_alt"
LG = "smartthinq_sensors"
UUID = "d2c5e1bf-d9ad-1363-9c96-e0854d72cf52"


def hc(domein: str, sleutel: str, entity_id: str | None = None) -> Entiteit:
    return Entiteit(entity_id or f"{domein}.vw_{sleutel}", domein, HC, f"015060394217004835_{sleutel}")


def lg(domein: str, kenmerk: str, entity_id: str) -> Entiteit:
    uid = f"DRYER:{UUID}" + (f"-{kenmerk}" if kenmerk else "")
    return Entiteit(entity_id, domein, LG, uid)


def test_vaatwasser():
    uit = koppel([
        hc("sensor", "bsh_common_status_operationstate", "sensor.status"),
        hc("sensor", "active_program", "sensor.programma"),
        hc("sensor", "bsh_common_option_remainingprogramtime", "sensor.eind"),
        hc("binary_sensor", "bsh_common_status_doorstate", "binary_sensor.deur"),
        hc("binary_sensor", "connected", "binary_sensor.verbonden"),
        hc("binary_sensor", "dishcare_dishwasher_option_halfload", "binary_sensor.half"),
        hc("switch", "dishcare_dishwasher_option_halfload", "switch.half"),
        hc("button", "start_pause"),
    ])
    assert uit["soort"] == "vaatwasser"
    assert uit["bron"] == "home_connect"
    assert uit["rollen"] == {
        "status": "sensor.status",
        "programma": "sensor.programma",
        "eind": "sensor.eind",
        "deur": "binary_sensor.deur",
        "verbonden": "binary_sensor.verbonden",
    }
    assert uit["opties"] == {"binary_sensor.half": "Halve lading"}


def test_wasmachine():
    uit = koppel([
        hc("sensor", "laundrycare_washer_option_temperature", "sensor.temp"),
        hc("sensor", "laundrycare_washer_option_processphase", "sensor.fase"),
    ])
    assert uit["soort"] == "wasmachine"
    assert uit["rollen"] == {"temperatuur": "sensor.temp", "fase": "sensor.fase"}


def test_droger():
    uit = koppel([
        lg("sensor", "", "sensor.wasdroger"),
        lg("sensor", "run_state", "sensor.wasdroger_run_state"),
        lg("sensor", "remain_time", "sensor.wasdroger_remaining_time_2"),
        lg("binary_sensor", "run_completed", "binary_sensor.wasdroger_run_completed"),
        lg("switch", "power", "switch.wasdroger_power_2"),
    ])
    assert uit["soort"] == "droger"
    assert uit["bron"] == "thinq"
    assert uit["rollen"] == {
        "hoofd": "sensor.wasdroger",
        "status": "sensor.wasdroger_run_state",
        "resterend": "sensor.wasdroger_remaining_time_2",
        "klaar": "binary_sensor.wasdroger_run_completed",
    }


def test_onbekend_platform():
    uit = koppel([Entiteit("sensor.x", "sensor", "anders", "x_y")])
    assert uit == {"soort": "apparaat", "bron": None, "rollen": {}, "opties": {}}


def test_haid_met_liggende_streepjes():
    haid = "bosch_wawh2643nl_68a40e2ad145"
    uit = koppel([
        Entiteit("sensor.fase", "sensor", HC, f"{haid}_laundrycare_washer_option_processphase"),
        Entiteit("sensor.status", "sensor", HC, f"{haid}_bsh_common_status_operationstate"),
        Entiteit("binary_sensor.verbonden", "binary_sensor", HC, f"{haid}_connected"),
        Entiteit("binary_sensor.voorwas", "binary_sensor", HC, f"{haid}_laundrycare_washer_option_prewash"),
    ])
    assert uit["soort"] == "wasmachine"
    assert uit["rollen"] == {"fase": "sensor.fase", "status": "sensor.status", "verbonden": "binary_sensor.verbonden"}
    assert uit["opties"] == {"binary_sensor.voorwas": "Voorwas"}
