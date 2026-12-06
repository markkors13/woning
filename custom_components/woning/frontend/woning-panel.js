/*
 * Woning – zijbalkpaneel voor Home Assistant.
 *
 * Eén bestand zonder build-stap of externe bibliotheken, in dezelfde stijl
 * als de Laadplanner, Warmtepomp en Zonnepanelen. Live waarden komen uit
 * `hass.states` (welke entiteiten staat in de integratie, via `woning/data`);
 * energietotalen uit de statistieken en de ventilatiestand uit de geschiedenis.
 */

const TABS = [
  ["overzicht", "Overzicht"],
  ["ventilatie", "Ventilatie"],
  ["verlichting", "Verlichting"],
  ["media", "Media"],
];

// MediaPlayerEntityFeature
const MF = {
  PAUSE: 1, VOLUME_SET: 4, VOLUME_MUTE: 8, PREVIOUS_TRACK: 16, NEXT_TRACK: 32,
  TURN_ON: 128, TURN_OFF: 256, VOLUME_STEP: 1024, SELECT_SOURCE: 2048, PLAY: 16384,
};
const MEDIA_AAN = new Set(["on", "playing", "paused", "idle", "buffering"]);
const MEDIA_KLEUR = {
  playing: "var(--wo-groen)", paused: "var(--wo-warm)", on: "color-mix(in srgb, var(--wo-groen) 45%, transparent)",
  idle: "color-mix(in srgb, var(--wo-groen) 45%, transparent)", buffering: "var(--wo-groen)", standby: "var(--wo-rand)",
  off: "color-mix(in srgb, var(--secondary-text-color) 22%, transparent)", unavailable: "var(--wo-rand)", unknown: "var(--wo-rand)",
};
// Geschiedenisrijen (compact of volledig) naar {t, s, a}; attributen lopen
// door als een compacte rij ze weglaat.
const mediaRijen = (rijen) => {
  let a = {};
  return (rijen || [])
    .map((rij) => {
      if (rij.a || rij.attributes) a = rij.a || rij.attributes;
      return { t: ms(rij.lu ?? rij.lc ?? rij.last_updated ?? rij.last_changed), s: rij.s ?? rij.state, a };
    })
    .filter((p) => Number.isFinite(p.t));
};
const MEDIA_STATUS = {
  off: "uit", on: "aan", idle: "aan", playing: "speelt", paused: "gepauzeerd",
  buffering: "laden", standby: "stand-by", unavailable: "niet beschikbaar", unknown: "onbekend",
};
const PERIODES = [
  ["dag", "Vandaag", "day"],
  ["week", "Week", "week"],
  ["maand", "Maand", "month"],
  ["jaar", "Jaar", "year"],
];
const VERVERS_MS = 60_000;
const STATS_MS = 5 * 60_000;
const UUR = 3_600_000;
const DAG = 24 * UUR;

const STANDEN = [
  ["laag", "Laag"],
  ["midden", "Midden"],
  ["hoog", "Hoog"],
];
const STAND_KLEUR = { laag: "var(--wo-laag)", midden: "var(--wo-midden)", hoog: "var(--wo-hoog)" };

const WEER = {
  "clear-night": ["Helder", "mdi:weather-night"],
  cloudy: ["Bewolkt", "mdi:weather-cloudy"],
  exceptional: ["Uitzonderlijk", "mdi:alert-circle-outline"],
  fog: ["Mist", "mdi:weather-fog"],
  hail: ["Hagel", "mdi:weather-hail"],
  lightning: ["Onweer", "mdi:weather-lightning"],
  "lightning-rainy": ["Onweer en regen", "mdi:weather-lightning-rainy"],
  partlycloudy: ["Half bewolkt", "mdi:weather-partly-cloudy"],
  pouring: ["Zware regen", "mdi:weather-pouring"],
  rainy: ["Regen", "mdi:weather-rainy"],
  snowy: ["Sneeuw", "mdi:weather-snowy"],
  "snowy-rainy": ["Natte sneeuw", "mdi:weather-snowy-rainy"],
  sunny: ["Zonnig", "mdi:weather-sunny"],
  windy: ["Winderig", "mdi:weather-windy"],
  "windy-variant": ["Winderig en bewolkt", "mdi:weather-windy-variant"],
};

// Hoofdtoestand van de warmtepomp uit de statuscode van de buitenunit.
const WP_SOORTEN = [
  [/^heating/i, "Verwarmen", "var(--wo-warm)"],
  [/^warm ?water|^hot ?water|^dhw/i, "Warm water", "var(--wo-water)"],
  [/^cooling/i, "Koelen", "var(--wo-koel)"],
  [/defrost/i, "Ontdooien", "var(--wo-koel)"],
  [/^standby|^stand-by/i, "Stand-by", "var(--secondary-text-color)"],
];

// Verbruik per bestemming, in deze volgorde gestapeld.
const BESTEMMINGEN = [
  ["energie_verwarming", "Verwarming", "var(--wo-warm)"],
  ["energie_warm_water", "Warm water", "var(--wo-water)"],
  ["energie_koelen", "Koelen", "var(--wo-koel)"],
  ["energie_auto", "Auto", "var(--wo-auto)"],
];
const ENERGIE_ROLLEN = ["energie_afname", "energie_teruglevering", "energie_zon", ...BESTEMMINGEN.map(([rol]) => rol)];

const esc = (tekst) =>
  String(tekst ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const getal = (waarde) => {
  const n = typeof waarde === "number" ? waarde : parseFloat(waarde);
  return Number.isFinite(n) ? n : null;
};

const fmt = (waarde, decimalen = 0) => {
  const n = getal(waarde);
  if (n === null) return "–";
  return n.toLocaleString("nl-NL", { minimumFractionDigits: decimalen, maximumFractionDigits: decimalen });
};
const kw = (w, decimalen = 2) => (getal(w) === null ? "–" : `${fmt(w / 1000, decimalen)} kW`);
const kwh = (waarde) => (getal(waarde) === null ? "–" : `${fmt(waarde, Math.abs(waarde) < 10 ? 1 : 0)} kWh`);
const euro = (waarde, decimalen = 2) => (getal(waarde) === null ? "–" : `€ ${fmt(waarde, decimalen)}`);
const graden = (waarde, decimalen = 1) => (getal(waarde) === null ? "–" : `${fmt(waarde, decimalen)} °C`);
const procent = (deel, geheel) => (getal(deel) === null || !geheel ? null : (deel / geheel) * 100);
const som = (lijst) => lijst.reduce((a, b) => a + (b || 0), 0);
const uren = (msDuur) => (msDuur < UUR ? `${Math.round(msDuur / 60_000)} min` : `${fmt(msDuur / UUR, msDuur < 10 * UUR ? 1 : 0)} u`);

// Werk `oud` bij naar `nieuw` zonder bestaande elementen te vervangen: alleen
// teksten, attributen en ontbrekende/overtollige kinderen. Een element dat
// tijdens een scrollgebaar (touchpad) verdwijnt, breekt dat gebaar af.
const morph = (oud, nieuw) => {
  if (oud.nodeType !== nieuw.nodeType || oud.nodeName !== nieuw.nodeName) {
    oud.replaceWith(nieuw);
    return;
  }
  if (oud.nodeType !== Node.ELEMENT_NODE) {
    if (oud.nodeValue !== nieuw.nodeValue) oud.nodeValue = nieuw.nodeValue;
    return;
  }
  for (const { name } of [...oud.attributes]) {
    if (!nieuw.hasAttribute(name)) oud.removeAttribute(name);
  }
  for (const { name, value } of nieuw.attributes) {
    if (oud.getAttribute(name) !== value) oud.setAttribute(name, value);
  }
  if (oud.nodeName === "INPUT" || oud.nodeName === "SELECT" || oud.nodeName === "TEXTAREA") {
    if (oud.value !== nieuw.value) oud.value = nieuw.value;
    if (oud.checked !== nieuw.checked) oud.checked = nieuw.checked;
  }
  morphKinderen(oud, nieuw);
};

const morphKinderen = (oud, nieuw) => {
  const oudeKinderen = [...oud.childNodes];
  const nieuweKinderen = [...nieuw.childNodes];
  nieuweKinderen.forEach((kind, i) => {
    if (i < oudeKinderen.length) morph(oudeKinderen[i], kind);
    else oud.appendChild(kind);
  });
  for (const kind of oudeKinderen.slice(nieuweKinderen.length)) kind.remove();
};

const vervang = (doel, html) => {
  if (doel._html === html) return;
  doel._html = html;
  const sjabloon = document.createElement("template");
  sjabloon.innerHTML = html;
  morphKinderen(doel, sjabloon.content);
};

const SCROLL_RUST_MS = 400;

const foutTekst = (err) =>
  err?.message || err?.error?.message || (typeof err === "object" ? JSON.stringify(err) : String(err));
const verbindingWeg = (err) => err === 3 || err?.code === 3 || err?.error?.code === 3;

// Tijdstempel uit geschiedenis/statistiek: seconden, milliseconden of ISO-tekst.
const ms = (waarde) => (typeof waarde === "number" ? (waarde > 1e11 ? waarde : waarde * 1000) : Date.parse(waarde));

const middernacht = (t = Date.now()) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// Lampkleur: rgb uit de lamp, anders een benadering van de kleurtemperatuur.
const lampKleur = (a) => {
  if (Array.isArray(a?.rgb_color) && a.color_mode !== "color_temp") return `rgb(${a.rgb_color.join(",")})`;
  const k = getal(a?.color_temp_kelvin);
  if (k === null) return "#ffc861";
  const f = Math.max(0, Math.min(1, (k - 2200) / (6500 - 2200)));
  const mix = (warm, koud) => Math.round(warm + (koud - warm) * f);
  return `rgb(${mix(255, 236)},${mix(178, 242)},${mix(92, 255)})`;
};

class WoningPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = (location.hash || "").replace("#", "") || "overzicht";
    if (!TABS.some(([id]) => id === this._tab)) this._tab = "overzicht";
    this._data = null;
    this._fout = null;
    this._statsFout = null;
    this._sleutel = "";
    this._uitgesteld = false;
    this._grafiekBreedte = 340;
    this._periode = "dag";
    this._energie = {};
    this._voorspelling = null;
    this._ventHistorie = null;
    this._bezig = new Set();
  }

  // -- levenscyclus ---------------------------------------------------------

  set hass(hass) {
    const eerste = !this._hass;
    this._hass = hass;
    if (this._menu) this._menu.hass = hass;
    if (eerste) {
      this._bouw();
      this._laad();
      this._laadStart();
      return;
    }
    if (this._herladen && hass.connected !== false) {
      this._herladen = false;
      this._laad();
    }
    const sleutel = this._stateSleutel();
    if (sleutel !== this._sleutel) {
      this._sleutel = sleutel;
      this._achtergrondRender();
    }
  }

  get hass() {
    return this._hass;
  }

  set narrow(narrow) {
    this._narrow = narrow;
    if (this._menu) {
      this._menu.narrow = narrow;
      this._menu.style.display = narrow ? "" : "none";
    }
  }

  set panel(panel) {
    this._panel = panel;
  }

  connectedCallback() {
    this._timer = setInterval(() => this._laad(), VERVERS_MS);
    this._resize = new ResizeObserver(() => {
      const breedte = this._main?.clientWidth;
      if (breedte && breedte !== this._mainBreedte) {
        this._mainBreedte = breedte;
        this._render();
      }
    });
    if (this._main) this._resize.observe(this._main);
    if (this._hass && this._main) this._laad();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    clearTimeout(this._scrollWacht);
    this._scrollWacht = null;
    this._resize?.disconnect();
    this._stopVoorspelling();
  }

  _bouw() {
    const root = this.shadowRoot;
    root.innerHTML = `<style>${CSS}</style>
      <div class="kop">
        <span class="menu"></span>
        <div class="titel">Woning</div>
      </div>
      <nav class="tabs" role="tablist"></nav>
      <div class="scroll"><main></main></div>
      <div class="dialoog-laag" hidden></div>`;
    this._main = root.querySelector("main");
    this._scroll = root.querySelector(".scroll");
    this._tabs = root.querySelector(".tabs");
    this._dialoog = root.querySelector(".dialoog-laag");
    // Klik naast het venster sluit het; Escape ook.
    this._dialoog.addEventListener("click", (ev) => {
      if (ev.target === this._dialoog) this._sluitGeschiedenis();
    });
    root.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && this._geschiedenis) this._sluitGeschiedenis();
    });
    if (customElements.get("ha-menu-button")) {
      this._menu = document.createElement("ha-menu-button");
      this._menu.hass = this._hass;
      this._menu.narrow = this._narrow;
      this._menu.style.display = this._narrow ? "" : "none";
      root.querySelector(".menu").appendChild(this._menu);
    }
    root.addEventListener("click", (ev) => this._klik(ev));
    root.addEventListener("change", (ev) => this._wijziging(ev));
    root.addEventListener("input", (ev) => this._invoer(ev));
    this._scroll.addEventListener("scroll", () => (this._gescrold = Date.now()), { passive: true });
    root.addEventListener("focusout", () => {
      if (this._uitgesteld) setTimeout(() => this._render(), 0);
    });
    this._resize?.observe(this._main);
    this._sleutel = this._stateSleutel();
    this._render();
  }

  async _laad() {
    if (!this._hass) return;
    if (this._hass.connected === false) {
      this._herladen = true;
      return;
    }
    try {
      const data = await this._hass.callWS({ type: "woning/data" });
      if (JSON.stringify(data) !== JSON.stringify(this._data)) {
        const weerAnders = data.entiteiten?.weer !== this._data?.entiteiten?.weer;
        this._data = data;
        if (weerAnders) this._startVoorspelling();
      }
      this._fout = null;
      this._herladen = false;
    } catch (err) {
      if (verbindingWeg(err)) {
        this._herladen = true;
        return;
      }
      this._fout = foutTekst(err);
    }
    this._achtergrondRender();
    this._laadTab();
  }

  // Wat het actieve tabblad uit geschiedenis en statistieken nodig heeft.
  _laadTab(forceer = false) {
    if (!this._data) return;
    this._statsFout = null;
    const oud = (x) => forceer || !x || Date.now() - x.geladen > STATS_MS;
    const taken = [];
    if (this._tab === "overzicht") {
      // Vandaag altijd: de opbrengst van de zonnepanelen komt daaruit.
      for (const periode of new Set(["dag", this._periode])) {
        if (oud(this._energie[periode])) taken.push(this._laadEnergie(periode));
      }
    }
    if (this._tab === "ventilatie" && oud(this._ventHistorie)) taken.push(this._laadVentHistorie());
    if (this._tab === "media" && oud(this._mediaHist)) taken.push(this._laadMediaHistorie());
    if (!taken.length) return;
    Promise.all(taken).then(() => this._achtergrondRender());
  }

  async _ws(bericht) {
    try {
      return await this._hass.callWS(bericht);
    } catch (err) {
      if (!verbindingWeg(err)) this._statsFout = foutTekst(err);
      return null;
    }
  }

  async _laadEnergie(periode) {
    const kalender = PERIODES.find(([id]) => id === periode)[2];
    const waarden = {};
    await Promise.all(
      ENERGIE_ROLLEN.map(async (rol) => {
        const id = this._extern(rol);
        if (!id) return;
        const res = await this._ws({
          type: "recorder/statistic_during_period",
          statistic_id: id,
          types: ["change"],
          calendar: { period: kalender },
        });
        waarden[rol] = getal(res?.change);
      }),
    );
    this._energie[periode] = { geladen: Date.now(), waarden };
  }

  // Stand van de ventilatie over de afgelopen 24 uur, uit de twee relais.
  async _laadVentHistorie() {
    const ids = ["wtw_midden", "wtw_hoog"].map((rol) => this._extern(rol)).filter(Boolean);
    if (!ids.length) return;
    const nu = Date.now();
    const ruw = await this._ws({
      type: "history/history_during_period",
      start_time: new Date(nu - DAG).toISOString(),
      end_time: new Date(nu).toISOString(),
      entity_ids: ids,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    });
    const reeks = (rol) =>
      (ruw?.[this._extern(rol)] || [])
        .map((rij) => ({ t: ms(rij.lu ?? rij.lc ?? rij.last_updated ?? rij.last_changed), s: rij.s ?? rij.state }))
        .filter((p) => Number.isFinite(p.t));
    this._ventHistorie = { geladen: nu, van: nu - DAG, midden: reeks("wtw_midden"), hoog: reeks("wtw_hoog") };
  }

  // Dagverwachting via de weer-entiteit (sinds 2024 niet meer als attribuut).
  async _startVoorspelling() {
    this._stopVoorspelling();
    const id = this._extern("weer");
    const verbinding = this._hass?.connection;
    if (!id || !verbinding?.subscribeMessage) return;
    try {
      this._voorspellingStop = await verbinding.subscribeMessage(
        (bericht) => {
          this._voorspelling = bericht?.forecast || null;
          this._achtergrondRender();
        },
        { type: "weather/subscribe_forecast", forecast_type: "daily", entity_id: id },
      );
    } catch (err) {
      this._voorspelling = null;
    }
  }

  _stopVoorspelling() {
    const stop = this._voorspellingStop;
    this._voorspellingStop = null;
    if (stop) Promise.resolve(stop()).catch(() => {});
  }

  _achtergrondRender() {
    const rust = SCROLL_RUST_MS - (Date.now() - (this._gescrold || 0));
    if (rust <= 0) {
      this._render();
      return;
    }
    if (!this._scrollWacht) {
      this._scrollWacht = setTimeout(() => {
        this._scrollWacht = null;
        this._achtergrondRender();
      }, rust);
    }
  }

  _stateSleutel() {
    const states = this._hass?.states || {};
    if (!this._ids || this._idsVoor !== this._data) {
      this._ids = [...Object.values(this._data?.entiteiten || {}), ...(this._data?.lampen || []), ...(this._data?.media || []), ...(this._data?.media_cast || [])];
      this._idsVoor = this._data;
    }
    return this._ids.map((id) => states[id]?.last_updated || "").join("|");
  }

  // -- hulpjes --------------------------------------------------------------

  _st(id) {
    return id ? this._hass?.states?.[id] : undefined;
  }

  _waarde(id) {
    const s = this._st(id);
    if (!s || s.state === "unavailable" || s.state === "unknown") return null;
    return s.state;
  }

  _extern(rol) {
    return this._data?.entiteiten?.[rol];
  }

  _rol(rol) {
    return this._waarde(this._extern(rol));
  }

  _rolGetal(rol) {
    return getal(this._rol(rol));
  }

  // Vermogen in W, ook als de sensor kW meldt.
  _watt(rol) {
    const n = this._rolGetal(rol);
    if (n === null) return null;
    return this._st(this._extern(rol))?.attributes?.unit_of_measurement === "kW" ? n * 1000 : n;
  }

  _eenheid(rol) {
    return this._st(this._extern(rol))?.attributes?.unit_of_measurement || "";
  }

  get _tz() {
    return this._hass?.config?.time_zone;
  }

  _tijd(t, opties = { hour: "2-digit", minute: "2-digit" }) {
    if (t === null || t === undefined) return "–";
    const d = new Date(t);
    if (Number.isNaN(d.getTime())) return "–";
    return d.toLocaleString("nl-NL", { timeZone: this._tz, ...opties });
  }

  _melding(tekst) {
    this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message: tekst }, bubbles: true, composed: true }));
  }

  _navigeer(pad) {
    history.pushState(null, "", pad);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  // Een eigen paneel alleen linken als het in deze installatie bestaat.
  _paneelLink(pad, tekst) {
    const panels = this._hass?.panels;
    if (panels && !panels[pad]) return "";
    return `<button class="link-knop" data-actie="ga" data-waarde="/${pad}" aria-label="${esc(tekst)}">${esc(tekst)} ›</button>`;
  }

  // Diensten na elkaar; bij een fout stoppen en melden.
  async _diensten(stappen, sleutel) {
    this._bezig.add(sleutel);
    this._render();
    try {
      for (const [domein, dienst, data] of stappen) await this._hass.callService(domein, dienst, data);
    } catch (err) {
      this._melding(foutTekst(err));
    } finally {
      this._bezig.delete(sleutel);
      this._render();
    }
  }

  // -- events ---------------------------------------------------------------

  _klik(ev) {
    const doel = ev.target.closest("[data-actie]");
    if (!doel || doel.disabled) return;
    const waarde = doel.dataset.waarde;
    switch (doel.dataset.actie) {
      case "tab":
        this._tab = waarde;
        history.replaceState(null, "", `#${waarde}`);
        this._render();
        this._scroll.scrollTop = 0;
        this._laadTab();
        break;
      case "periode":
        this._periode = waarde;
        this._render();
        this._laadTab();
        break;
      case "stand":
        this._zetStand(waarde);
        break;
      case "lamp":
        this._schakelLamp(waarde);
        break;
      case "alles-uit":
        this._allesUit();
        break;
      case "media-alles-uit":
        this._mediaAllesUit();
        break;
      case "media-aanuit":
      case "media-vorige":
      case "media-afspelen":
      case "media-volgende":
      case "media-dempen":
      case "media-zachter":
      case "media-harder":
        this._mediaActie(doel.dataset.actie, waarde);
        break;
      case "media-geschiedenis":
        this._openGeschiedenis(waarde);
        break;
      case "geschiedenis-sluit":
        this._sluitGeschiedenis();
        break;
      case "geschiedenis-bereik":
        if (this._geschiedenis && this._geschiedenis.bereik !== waarde) this._openGeschiedenis(this._geschiedenis.id, waarde);
        break;
      case "ga":
        this._navigeer(waarde);
        break;
      case "opties":
        this._navigeer("/config/integrations/integration/woning");
        break;
      case "start-aan":
      case "start-uit":
        this._zetStart("gebruiker", doel.dataset.actie === "start-aan");
        break;
      case "start-systeem-aan":
      case "start-systeem-uit":
        this._zetStart("systeem", doel.dataset.actie === "start-systeem-aan");
        break;
      case "vernieuw":
        this._laad();
        this._laadTab(true);
        break;
    }
  }

  _invoer(ev) {
    const el = ev.target;
    if (el.dataset.veld === "helderheid") {
      const uit = this.shadowRoot.getElementById(`pct-${el.dataset.lamp}`);
      if (uit) uit.textContent = `${el.value}%`;
    }
    if (el.dataset.veld === "volume") {
      const uit = this.shadowRoot.getElementById(`vol-${el.dataset.speler}`);
      if (uit) uit.textContent = `${el.value}%`;
    }
  }

  _wijziging(ev) {
    const el = ev.target;
    if (el.dataset.veld === "helderheid") {
      el.blur();
      this._diensten([["light", "turn_on", { entity_id: el.dataset.lamp, brightness_pct: Number(el.value) }]], el.dataset.lamp);
    }
    if (el.dataset.veld === "volume") {
      el.blur();
      this._diensten([["media_player", "volume_set", { entity_id: el.dataset.speler, volume_level: Number(el.value) / 100 }]], el.dataset.speler);
    }
    if (el.dataset.veld === "bron") {
      el.blur();
      this._diensten([["media_player", "select_source", { entity_id: el.dataset.speler, source: el.value }]], el.dataset.speler);
    }
  }

  // -- ventilatie -----------------------------------------------------------

  _stand() {
    const midden = this._rol("wtw_midden");
    const hoog = this._rol("wtw_hoog");
    if (midden === null && hoog === null) return null;
    if (midden === "on" && hoog === "on") return "beide";
    if (hoog === "on") return "hoog";
    if (midden === "on") return "midden";
    return "laag";
  }

  _zetStand(stand) {
    const midden = this._extern("wtw_midden");
    const hoog = this._extern("wtw_hoog");
    if (!midden || !hoog) return;
    // Eerst het andere relais uit, zodat ze nooit allebei aan staan.
    const stappen = {
      laag: [["switch", "turn_off", { entity_id: [midden, hoog] }]],
      midden: [["switch", "turn_off", { entity_id: hoog }], ["switch", "turn_on", { entity_id: midden }]],
      hoog: [["switch", "turn_off", { entity_id: midden }], ["switch", "turn_on", { entity_id: hoog }]],
    }[stand];
    if (stappen) this._diensten(stappen, "stand");
  }

  // -- verlichting ----------------------------------------------------------

  _schakelLamp(id) {
    const st = this._st(id);
    if (!st || st.state === "unavailable") return;
    this._diensten([["light", st.state === "on" ? "turn_off" : "turn_on", { entity_id: id }]], id);
  }

  _allesUit() {
    const aan = (this._data?.lampen || []).filter((id) => this._st(id)?.state === "on");
    if (aan.length) this._diensten([["light", "turn_off", { entity_id: aan }]], "alles-uit");
  }

  // -- render ---------------------------------------------------------------

  _render() {
    if (!this._main || !this._hass) return;
    const actief = this.shadowRoot.activeElement;
    if (actief && ["INPUT", "SELECT", "TEXTAREA"].includes(actief.tagName)) {
      this._uitgesteld = true;
      return;
    }
    this._uitgesteld = false;
    vervang(this._tabs, TABS.map(
      ([id, naam]) =>
        `<button role="tab" aria-selected="${id === this._tab}" class="${id === this._tab ? "actief" : ""}" data-actie="tab" data-waarde="${id}">${naam}</button>`,
    ).join(""));
    if (!this._data) {
      vervang(this._main, this._fout
        ? `<div class="kaart waarschuwing">De Woning-integratie is niet geladen: ${esc(this._fout)} <button class="link" data-actie="vernieuw">Opnieuw</button></div>`
        : '<div class="kaart">Laden…</div>');
      return;
    }
    const inhoud = { overzicht: () => this._overzicht(), ventilatie: () => this._ventilatie(), verlichting: () => this._verlichting(), media: () => this._media() }[this._tab]();
    const fout = this._fout || this._statsFout
      ? `<div class="kaart waarschuwing">Gegevens laden mislukt: ${esc(this._fout || this._statsFout)} <button class="link" data-actie="vernieuw">Opnieuw</button></div>`
      : "";
    vervang(this._main, fout + inhoud);
    if (this._geschiedenis) this._renderDialoog();
    const grafiek = this._main.querySelector(".grafiek");
    if (grafiek?.clientWidth && Math.abs(grafiek.clientWidth - this._grafiekBreedte) > 1) {
      this._grafiekBreedte = grafiek.clientWidth;
      this._render();
    }
  }

  _tegel(label, waarde, sub, kleur) {
    return `<div class="tegel">
      <div class="label">${kleur ? `<i class="stip" style="background:${kleur}"></i>` : ""}${label}</div>
      <div class="middel">${waarde}</div>
      ${sub ? `<div class="sub">${sub}</div>` : ""}
    </div>`;
  }

  _metEenheid(rol, decimalen = 0) {
    const n = this._rolGetal(rol);
    if (n === null) return "–";
    const eenheid = this._eenheid(rol);
    return `${fmt(n, decimalen)}${eenheid ? ` <small>${esc(eenheid)}</small>` : ""}`;
  }

  // -- Overzicht ------------------------------------------------------------

  _overzicht() {
    return [this._nuKaart(), this._energieKaart(), `<section class="raster twee">${this._zonKaart()}${this._wpKaart()}</section>`, this._laadKaart(), this._startKaart()].join("");
  }

  // -- Startpagina ----------------------------------------------------------
  // Home Assistant biedt een eigen paneel niet aan als startpagina, maar
  // accepteert het wel: default_panel in de frontendgegevens ("core") van
  // de gebruiker, of systeembreed.

  get _url() {
    return this._panel?.url_path || "woning";
  }

  async _laadStart() {
    const lees = (type) => this._hass.callWS({ type, key: "core" }).then((r) => r?.value || {}, () => null);
    const [gebruiker, systeem] = await Promise.all([lees("frontend/get_user_data"), lees("frontend/get_system_data")]);
    this._startData = { gebruiker, systeem };
    this._achtergrondRender();
  }

  _startpagina() {
    const g = this._hass?.userData?.default_panel ?? this._startData?.gebruiker?.default_panel;
    const s = this._hass?.systemData?.default_panel ?? this._startData?.systeem?.default_panel;
    return { gebruiker: g || null, systeem: s || null, actief: g || s || null };
  }

  async _zetStart(soort, aan) {
    const type = soort === "systeem" ? "frontend/set_system_data" : "frontend/set_user_data";
    this._bezig.add("start");
    this._render();
    try {
      const huidig = (await this._hass.callWS({ type: type.replace("set_", "get_"), key: "core" }))?.value || {};
      const nieuw = { ...huidig };
      if (aan) nieuw.default_panel = this._url;
      else delete nieuw.default_panel;
      await this._hass.callWS({ type, key: "core", value: nieuw });
      this._startData = { ...this._startData, [soort]: nieuw };
      this._startFout = null;
    } catch (err) {
      this._startFout = foutTekst(err);
    }
    this._bezig.delete("start");
    this._render();
  }

  _startKaart() {
    if (!this._startData) return "";
    const { gebruiker, systeem, actief } = this._startpagina();
    const admin = this._hass?.user?.is_admin;
    const bezig = this._bezig.has("start") ? "disabled" : "";
    const knop = (actie, tekst, licht = false) => `<button class="knop${licht ? " licht" : ""}" data-actie="${actie}" ${bezig}>${tekst}</button>`;
    let tekst;
    const knoppen = [];
    if (gebruiker === this._url) {
      tekst = "Woning opent als je startpagina.";
      knoppen.push(knop("start-uit", "Niet meer als startpagina", true));
    } else if (!gebruiker && systeem === this._url) {
      tekst = "Woning is de startpagina voor iedereen.";
    } else {
      tekst = "Open Home Assistant voortaan op deze pagina.";
      knoppen.push(knop("start-aan", "Maak mijn startpagina"));
    }
    if (admin) {
      if (systeem === this._url) knoppen.push(knop("start-systeem-uit", "Niet meer voor iedereen", true));
      else knoppen.push(knop("start-systeem-aan", "Voor iedereen", true));
    }
    if (actief === this._url && !knoppen.length) return "";
    return `<section class="kaart">
      <h2>Startpagina</h2>
      <p class="sub">${tekst}${gebruiker && gebruiker !== this._url ? " Nu opent Home Assistant op een ander dashboard; dat wordt hiermee vervangen." : ""}</p>
      ${this._startFout ? `<p class="sub fout">Opslaan mislukt: ${esc(this._startFout)}</p>` : ""}
      <div class="knoppen">${knoppen.join("")}</div>
    </section>`;
  }

  _nuKaart() {
    const weer = this._st(this._extern("weer"));
    const [weerNaam, weerIcoon] = WEER[weer?.state] || [weer?.state || "", "mdi:weather-cloudy"];
    const buiten = this._rolGetal("buiten") ?? getal(weer?.attributes?.temperature);
    const binnen = this._rolGetal("binnen");
    const a = weer?.attributes || {};
    const details = [
      a.humidity !== undefined ? `vochtigheid ${fmt(a.humidity)}%` : "",
      a.wind_speed !== undefined ? `wind ${fmt(a.wind_speed)} ${esc(a.wind_speed_unit || "km/h")}` : "",
    ].filter(Boolean).join(" · ");
    const afval = this._afval();
    if (!weer && buiten === null && binnen === null && !afval) return "";
    return `<section class="kaart">
      <div class="nu">
        <div class="nu-weer">
          ${weer ? `<ha-icon class="weer-icoon" icon="${weerIcoon}"></ha-icon>` : ""}
          <div>
            <div class="label">Buiten${weerNaam ? ` · ${esc(weerNaam)}` : ""}</div>
            <div class="groot">${buiten === null ? "–" : fmt(buiten, 1)} <small>°C</small></div>
            ${details ? `<div class="sub">${details}</div>` : ""}
          </div>
        </div>
        ${binnen === null ? "" : `<div class="nu-binnen"><div class="label">Binnen</div><div class="groot">${fmt(binnen, 1)} <small>°C</small></div></div>`}
      </div>
      ${this._voorspellingRij()}
      ${afval ? `<div class="afval"><span class="chip ${afval.dagen <= 1 ? "let-op" : ""}">${esc(afval.wanneer)}</span> ${esc(afval.wat)}</div>` : ""}
    </section>`;
  }

  _voorspellingRij() {
    const dagen = (this._voorspelling || []).slice(0, 5);
    if (!dagen.length) return "";
    return `<div class="voorspelling">${dagen.map((d, i) => {
      const [naam, icoon] = WEER[d.condition] || [d.condition || "", "mdi:weather-cloudy"];
      const dag = i === 0 && middernacht(Date.parse(d.datetime)) === middernacht() ? "vandaag" : this._tijd(d.datetime, { weekday: "short" });
      return `<div class="vs-dag" title="${esc(naam)}">
        <div class="label">${esc(dag)}</div>
        <ha-icon icon="${icoon}"></ha-icon>
        <div class="vs-temp">${fmt(d.temperature)}°<span>${d.templow === undefined ? "" : ` ${fmt(d.templow)}°`}</span></div>
      </div>`;
    }).join("")}</div>`;
  }

  // Eerstvolgende ophaaldag uit de afvalkalender.
  _afval() {
    const st = this._st(this._extern("afval"));
    const a = st?.attributes;
    if (!a?.message || !a.start_time) return null;
    const start = Date.parse(String(a.start_time).replace(" ", "T"));
    if (!Number.isFinite(start)) return null;
    const dagen = st.state === "on" ? 0 : Math.round((middernacht(start) - middernacht()) / DAG);
    if (dagen < 0) return null;
    const wanneer = dagen === 0 ? "vandaag" : dagen === 1 ? "morgen" : dagen === 2 ? "overmorgen" : this._tijd(start, { weekday: "short", day: "numeric", month: "short" });
    return { dagen, wanneer, wat: a.message };
  }

  _energieKaart() {
    if (!ENERGIE_ROLLEN.some((rol) => this._extern(rol))) return "";
    const segment = `<div class="segment vier" role="radiogroup" aria-label="Periode">${PERIODES.map(
      ([id, naam]) => `<button class="${id === this._periode ? "actief" : ""}" data-actie="periode" data-waarde="${id}" role="radio" aria-checked="${id === this._periode}">${naam}</button>`,
    ).join("")}</div>`;
    const e = this._energie[this._periode]?.waarden;
    if (!e) return `<section class="kaart"><h2>Energie</h2>${segment}<p class="sub">Laden…</p></section>`;
    const zon = Math.max(0, e.energie_zon ?? 0);
    const afname = Math.max(0, e.energie_afname ?? 0);
    const terug = Math.min(zon || Infinity, Math.max(0, e.energie_teruglevering ?? 0));
    const verbruik = Math.max(0, zon + afname - terug);
    const zelf = Math.max(0, zon - terug);
    const delen = BESTEMMINGEN
      .map(([rol, naam, kleur]) => ({ naam, kleur, kwh: Math.max(0, e[rol] ?? 0), getoond: this._extern(rol) && (e[rol] ?? 0) > 0.05 }))
      .filter((d) => d.getoond);
    const overig = Math.max(0, verbruik - delen.reduce((som, d) => som + d.kwh, 0));
    const verdeling = [...delen, { naam: "Overig", kleur: "var(--wo-overig)", kwh: overig }];
    const balk = (stukken) => `<div class="splits">${stukken.filter((s) => s.kwh > 0).map((s) => `<span style="width:${procent(s.kwh, verbruik)}%;background:${s.kleur}" title="${esc(s.naam)}"></span>`).join("")}</div>`;
    const legenda = (stukken) => `<div class="legenda">${stukken.map((s) => `<span><i style="background:${s.kleur}"></i>${esc(s.naam)} ${kwh(s.kwh)}</span>`).join("")}</div>`;
    return `<section class="kaart">
      <div class="rij"><h2>Energie</h2><span class="label">${zelf && verbruik ? `${fmt(procent(zelf, verbruik))}% eigen zon` : ""}</span></div>
      ${segment}
      <div class="energie-kop">
        <div><div class="label">Verbruikt</div><div class="groot">${fmt(verbruik, verbruik < 100 ? 1 : 0)} <small>kWh</small></div></div>
        <div class="energie-bron">
          <div class="sub"><i class="stip" style="background:var(--wo-zon)"></i> zon ${kwh(zon)}</div>
          <div class="sub"><i class="stip" style="background:var(--wo-net)"></i> net ${kwh(afname)}</div>
          <div class="sub"><i class="stip" style="background:var(--wo-terug)"></i> terug ${kwh(terug)}</div>
        </div>
      </div>
      ${verbruik > 0 ? `
        <div class="label boven">Waar het vandaan kwam</div>
        ${balk([{ naam: "Zon", kleur: "var(--wo-zon)", kwh: zelf }, { naam: "Net", kleur: "var(--wo-net)", kwh: afname }])}
        <div class="label boven">Waar het naartoe ging</div>
        ${balk(verdeling)}
        ${legenda(verdeling)}` : '<p class="sub">Nog geen verbruik in deze periode.</p>'}
    </section>`;
  }

  _zonKaart() {
    if (!this._extern("zon_vermogen") && !this._extern("energie_zon")) return "";
    const pv = Math.max(0, this._watt("zon_vermogen") ?? 0);
    const huis = this._watt("thuisverbruik");
    const net = this._watt("net_vermogen");
    const vandaag = this._energie.dag?.waarden?.energie_zon;
    const verwacht = this._rolGetal("zon_verwacht");
    const netTekst = net === null ? "" : net < 0 ? `teruglevering ${kw(-net)}` : `afname ${kw(net)}`;
    return `<section class="kaart">
      <div class="rij"><h2>Zonnepanelen</h2>${this._paneelLink("zonnepanelen", "Details")}</div>
      <div class="groot">${fmt(pv / 1000, 2)} <small>kW</small></div>
      <div class="sub">Vandaag ${kwh(vandaag)}${verwacht === null ? "" : ` van ${kwh(verwacht)} verwacht`}</div>
      ${verwacht && vandaag !== undefined && vandaag !== null ? `<div class="balk-bak"><span style="width:${Math.min(100, procent(vandaag, verwacht))}%;background:var(--wo-zon)"></span></div>` : ""}
      <div class="sub">${[huis === null ? "" : `Huis ${kw(huis)}`, netTekst].filter(Boolean).join(" · ")}</div>
    </section>`;
  }

  _wpKaart() {
    const status = this._rol("wp_status");
    if (!this._extern("wp_status") && !this._extern("wp_vermogen") && !this._extern("boiler")) return "";
    const [hoofd, detail] = (status || "").split(":").map((s) => s.trim());
    const soort = WP_SOORTEN.find(([re]) => re.test(hoofd || ""));
    const [naam, kleur] = soort ? [soort[1], soort[2]] : [hoofd || "Onbekend", "var(--secondary-text-color)"];
    const vermogen = this._watt("wp_vermogen");
    const compressor = this._rolGetal("wp_compressor");
    const draait = /compressor active/i.test(detail || "");
    return `<section class="kaart">
      <div class="rij"><h2>Warmtepomp</h2>${this._paneelLink("warmtepomp", "Details")}</div>
      <div class="rij links"><span class="pil" style="--kleur:${kleur}">${esc(naam)}</span>${draait ? '<span class="sub">compressor draait</span>' : ""}</div>
      <div class="mini-raster">
        <div><div class="label">Boiler</div><div class="middel">${graden(this._rolGetal("boiler"), 0)}</div></div>
        <div><div class="label">Vermogen</div><div class="middel">${vermogen === null ? "–" : kw(vermogen, 1)}</div></div>
        ${this._extern("wp_compressor") ? `<div><div class="label">Compressor</div><div class="middel">${compressor === null ? "–" : fmt(compressor)}</div></div>` : ""}
      </div>
    </section>`;
  }

  _laadKaart() {
    if (!this._extern("auto_soc") && !this._extern("auto_verbonden")) return "";
    const verbonden = this._rol("auto_verbonden") === "on";
    const laadt = this._rol("auto_laadt") === "on";
    const soc = this._rolGetal("auto_soc");
    const bereik = this._rolGetal("auto_bereik");
    const vermogen = this._watt("auto_laadvermogen");
    const chip = laadt
      ? '<span class="chip goed">laadt</span>'
      : verbonden ? '<span class="chip">aangesloten</span>' : '<span class="chip">niet aangesloten</span>';
    const sessie = [
      this._rolGetal("sessie_energie") === null ? "" : kwh(this._rolGetal("sessie_energie")),
      this._rolGetal("sessie_zon") === null ? "" : `${fmt(this._rolGetal("sessie_zon"))}% zon`,
      this._rolGetal("sessie_prijs_kwh") === null ? "" : `${euro(this._rolGetal("sessie_prijs_kwh"))}/kWh`,
      this._rolGetal("sessie_kosten") === null ? "" : `totaal ${euro(this._rolGetal("sessie_kosten"))}`,
    ].filter(Boolean).join(" · ");
    return `<section class="kaart">
      <div class="rij"><h2>Laden</h2>${this._paneelLink("laadplanner", "Laadplanner")}</div>
      <div class="rij">
        <div><div class="label">Accu auto ${chip}</div><div class="groot">${soc === null ? "–" : fmt(soc)} <small>%</small></div></div>
        <div class="rechts">
          ${bereik === null ? "" : `<div class="sub">bereik ${fmt(bereik)} ${esc(this._eenheid("auto_bereik") || "km")}</div>`}
          ${laadt && vermogen !== null ? `<div class="sub">${kw(vermogen, 1)}</div>` : ""}
        </div>
      </div>
      ${soc === null ? "" : `<div class="balk-bak"><span style="width:${Math.max(0, Math.min(100, soc))}%;background:${laadt ? "var(--wo-groen)" : "var(--wo-auto)"}"></span></div>`}
      ${sessie ? `<p class="sub">Laatste sessie: ${sessie}</p>` : ""}
    </section>`;
  }

  // -- Ventilatie -----------------------------------------------------------

  _ventilatie() {
    if (!this._extern("wtw_midden") || !this._extern("wtw_hoog")) {
      return `<section class="kaart">Koppel de twee ventilatierelais in de opties om de stand te zien en te wijzigen. ${this._optiesKnop()}</section>`;
    }
    const stand = this._stand();
    const naam = stand === null ? "Onbekend" : stand === "beide" ? "Onduidelijk" : STANDEN.find(([id]) => id === stand)[1];
    const sinds = Math.max(...["wtw_midden", "wtw_hoog"].map((rol) => Date.parse(this._st(this._extern(rol))?.last_changed) || 0));
    const bezig = this._bezig.has("stand");
    const knoppen = STANDEN.map(([id, label], i) => `
      <button class="stand ${id === stand ? "actief" : ""}" data-actie="stand" data-waarde="${id}" role="radio" aria-checked="${id === stand}" ${bezig ? "disabled" : ""}>
        <span class="streepjes">${[0, 1, 2].map((n) => `<i class="${n <= i ? "vol" : ""}"></i>`).join("")}</span>
        ${label}
      </button>`).join("");
    return `
      <section class="kaart held">
        ${this._ventilator(stand)}
        <div>
          <div class="label">Ventilatie (WTW)</div>
          <div class="groot">${naam}</div>
          ${sinds ? `<div class="sub">sinds ${this._sindsTekst(sinds)}</div>` : ""}
          ${stand === "beide" ? '<div class="sub let-op-tekst">Beide relais staan aan. Kies een stand om dit te herstellen.</div>' : ""}
          ${stand === null ? '<div class="sub">De relais zijn niet bereikbaar.</div>' : ""}
        </div>
      </section>
      <div class="standen" role="radiogroup" aria-label="Ventilatiestand">${knoppen}</div>
      ${this._luchtkwaliteit()}
      <section class="kaart">
        <h2>Afgelopen 24 uur</h2>
        ${this._ventTijdlijn(this._grafiekBreedte)}
      </section>`;
  }

  _sindsTekst(t) {
    if (middernacht(t) === middernacht()) return this._tijd(t);
    return this._tijd(t, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  _ventilator(stand) {
    const duur = { laag: 3.2, midden: 1.4, hoog: 0.6 }[stand];
    const bladen = [0, 120, 240].map((hoek) => `<path d="M60 60 C 52 40, 58 24, 72 22 C 80 34, 72 50, 60 60 Z" transform="rotate(${hoek} 60 60)"/>`).join("");
    return `<svg class="ventilator" viewBox="0 0 120 120" role="img" aria-label="Ventilator">
      <circle cx="60" cy="60" r="52" class="meter-bak"/>
      <g class="bladen ${duur ? "draait" : ""}" style="${duur ? `animation-duration:${duur}s;` : ""}fill:${STAND_KLEUR[stand] || "var(--secondary-text-color)"}">${bladen}</g>
      <circle cx="60" cy="60" r="7" class="naaf"/>
    </svg>`;
  }

  _luchtkwaliteit() {
    const metingen = [
      ["co2", "CO₂", [800, 1200]],
      ["tvoc", "TVOC", [220, 660]],
    ].filter(([rol]) => this._extern(rol));
    if (!metingen.length) return "";
    return `<section class="raster">${metingen.map(([rol, naam, [goed, matig]]) => {
      const n = this._rolGetal(rol);
      if (n === null) return this._tegel(naam, "–", "niet beschikbaar");
      const [oordeel, klasse] = n < goed ? ["goed", "goed"] : n < matig ? ["matig", "let-op"] : ["slecht", "waarschuwing"];
      return this._tegel(naam, this._metEenheid(rol), `<span class="chip ${klasse}">${oordeel}</span>`);
    }).join("")}</section>`;
  }

  // Tijdlijn van de stand, opgebouwd uit de wisselingen van beide relais.
  _ventTijdlijn(breedte) {
    const h = this._ventHistorie;
    if (!h) return '<p class="sub">Laden…</p>';
    const nu = Date.now();
    // De live toestand erbij, zodat een wissel na het laden direct te zien is.
    const live = (rol, reeks) => {
      const st = this._st(this._extern(`wtw_${rol}`));
      const t = Date.parse(st?.last_changed);
      const laatste = reeks[reeks.length - 1];
      return st && Number.isFinite(t) && (!laatste || t > laatste.t) ? [{ t, s: st.state }] : [];
    };
    const gebeurtenissen = [
      ...[...h.midden, ...live("midden", h.midden)].map((p) => ({ ...p, rol: "midden" })),
      ...[...h.hoog, ...live("hoog", h.hoog)].map((p) => ({ ...p, rol: "hoog" })),
    ].sort((a, b) => a.t - b.t);
    const toestand = { midden: "off", hoog: "off" };
    const standVan = () => (toestand.hoog === "on" ? "hoog" : toestand.midden === "on" ? "midden" : "laag");
    const stukken = [];
    let t = h.van;
    let huidig = null;
    for (const g of gebeurtenissen) {
      if (g.t > t && huidig) stukken.push({ van: t, tot: g.t, stand: huidig });
      if (g.t > t) t = g.t;
      toestand[g.rol] = g.s;
      huidig = g.s === "unavailable" || g.s === "unknown" ? null : standVan();
    }
    if (huidig && nu > t) stukken.push({ van: t, tot: nu, stand: huidig });
    if (!stukken.length) return '<p class="sub">Geen geschiedenis.</p>';
    const W = Math.max(280, Math.round(breedte));
    const H = 64;
    const m = { l: 4, r: 4, t: 6, b: 24 };
    const xt = (tt) => m.l + ((Math.max(h.van, Math.min(nu, tt)) - h.van) / (nu - h.van)) * (W - m.l - m.r);
    const delen = stukken.map((s) => `<rect x="${xt(s.van).toFixed(1)}" y="${m.t}" width="${Math.max(0.5, xt(s.tot) - xt(s.van)).toFixed(1)}" height="${H - m.t - m.b}" style="fill:${STAND_KLEUR[s.stand]}"><title>${STANDEN.find(([id]) => id === s.stand)[1]} ${this._tijd(s.van)}–${this._tijd(s.tot)}</title></rect>`);
    delen.push(this._tijdas(W, H, m, h.van, nu, xt));
    const totaal = {};
    for (const s of stukken) totaal[s.stand] = (totaal[s.stand] || 0) + (s.tot - s.van);
    return `<div class="grafiek"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventilatiestand afgelopen 24 uur">${delen.join("")}</svg></div>
      <div class="legenda">${STANDEN.map(([id, naam]) => `<span><i style="background:${STAND_KLEUR[id]}"></i>${naam} ${uren(totaal[id] || 0)}</span>`).join("")}</div>`;
  }

  _tijdas(W, H, m, t0, t1, xt) {
    const urenBereik = (t1 - t0) / UUR;
    const stap = urenBereik <= 12 ? (W < 500 ? 2 : 1) : urenBereik <= 24 ? (W < 500 ? 6 : 3) : 12;
    const delen = [];
    const eerste = new Date(t0);
    eerste.setMinutes(0, 0, 0);
    for (let t = eerste.getTime() + UUR; t < t1; t += UUR) {
      const uur = Number(new Date(t).toLocaleString("en-GB", { timeZone: this._tz, hour: "2-digit", hour12: false }));
      if (uur % stap !== 0) continue;
      const xx = xt(t);
      const tekst = uur === 0 ? new Date(t).toLocaleString("nl-NL", { timeZone: this._tz, weekday: "short" }) : `${String(uur).padStart(2, "0")}:00`;
      delen.push(`<line x1="${xx}" x2="${xx}" y1="${H - m.b}" y2="${H - m.b + 4}" class="raster-lijn"/>`);
      delen.push(`<text x="${xx}" y="${H - 7}" class="as as-m">${tekst}</text>`);
    }
    return delen.join("");
  }

  // -- Verlichting ----------------------------------------------------------

  _verlichting() {
    const lampen = this._data.lampen || [];
    if (!lampen.length) return `<section class="kaart">Kies in de opties welke lampen hier staan. ${this._optiesKnop()}</section>`;
    const aan = lampen.filter((id) => this._st(id)?.state === "on");
    return `
      <section class="kaart">
        <div class="rij">
          <div><div class="label">Verlichting</div><div class="groot">${aan.length} <small>van ${lampen.length} aan</small></div></div>
          <button class="knop licht" data-actie="alles-uit" ${!aan.length || this._bezig.has("alles-uit") ? "disabled" : ""}>Alles uit</button>
        </div>
      </section>
      <section class="lampen">${lampen.map((id) => this._lamp(id)).join("")}</section>`;
  }

  _lamp(id) {
    const st = this._st(id);
    const a = st?.attributes || {};
    const naam = a.friendly_name || id;
    const weg = !st || st.state === "unavailable" || st.state === "unknown";
    const aan = st?.state === "on";
    const modi = a.supported_color_modes || [];
    const dimbaar = modi.some((m) => m !== "onoff");
    const pct = aan && getal(a.brightness) !== null ? Math.max(1, Math.round((a.brightness / 255) * 100)) : null;
    const leden = Array.isArray(a.entity_id) ? a.entity_id.length : 0;
    const kleur = aan ? lampKleur(a) : "var(--wo-rand)";
    const status = weg ? "niet beschikbaar" : aan ? (pct === null ? "aan" : `aan · <span id="pct-${esc(id)}">${pct}%</span>`) : "uit";
    const bezig = this._bezig.has(id);
    return `<div class="lamp ${aan ? "aan" : ""}" style="--lampkleur:${kleur}">
      <div class="lamp-kop">
        <button class="lamp-knop" data-actie="lamp" data-waarde="${esc(id)}" ${weg || bezig ? "disabled" : ""} aria-label="${esc(naam)} ${aan ? "uit" : "aan"}zetten">
          <svg class="peer" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2Z"/><path class="voet" d="M9 20h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1Z"/></svg>
          <span class="lamp-tekst">
            <span class="lamp-naam">${esc(naam)}</span>
            <span class="sub">${status}${leden > 1 ? ` · ${leden} lampen` : ""}</span>
          </span>
        </button>
        <button class="schakelaar ${aan ? "aan" : ""}" role="switch" aria-checked="${aan}" aria-label="${esc(naam)}" data-actie="lamp" data-waarde="${esc(id)}" ${weg || bezig ? "disabled" : ""}><span></span></button>
      </div>
      ${aan && dimbaar ? `<input type="range" min="1" max="100" step="1" value="${pct ?? 100}" data-veld="helderheid" data-lamp="${esc(id)}" aria-label="Helderheid ${esc(naam)}" ${bezig ? "disabled" : ""}>` : ""}
    </div>`;
  }

  // -- media ----------------------------------------------------------------

  // Ruimte van een speler (eigen ruimte, anders die van het apparaat).
  _ruimte(id) {
    const ent = this._hass?.entities?.[id];
    const ruimteId = ent?.area_id || this._hass?.devices?.[ent?.device_id]?.area_id;
    return ruimteId ? { id: ruimteId, naam: this._hass?.areas?.[ruimteId]?.name || ruimteId } : null;
  }

  // Chromecast bij een speler: dezelfde naam (de soundbar meldt zich twee
  // keer, via zijn eigen integratie en via Cast).
  _castVoor(id) {
    const naam = (this._st(id)?.attributes?.friendly_name || "").trim().toLowerCase();
    if (!naam) return null;
    return (this._data?.media_cast || []).find(
      (c) => c !== id && (this._st(c)?.attributes?.friendly_name || "").trim().toLowerCase() === naam,
    ) || null;
  }

  // Er speelt iets via Chromecast (Cast staat "off" zolang er geen app draait).
  _castActief(id) {
    const st = id ? this._st(id) : null;
    return !!st && ["playing", "paused", "buffering", "idle", "on"].includes(st.state);
  }

  // Spelers in dezelfde ruimte samen, op de plek van de eerste.
  _mediaGroepen(spelers) {
    const groepen = [];
    const perRuimte = new Map();
    for (const id of spelers) {
      const ruimte = this._ruimte(id);
      if (ruimte && perRuimte.has(ruimte.id)) {
        perRuimte.get(ruimte.id).leden.push(id);
        continue;
      }
      const groep = { ruimte, leden: [id] };
      if (ruimte) perRuimte.set(ruimte.id, groep);
      groepen.push(groep);
    }
    return groepen;
  }

  _media() {
    const hoofd = (this._data.media || []).filter((id) => this._st(id));
    // Een Chromecast zonder bijbehorende speler krijgt een eigen kaart.
    const gekoppeld = new Set(hoofd.map((id) => this._castVoor(id)).filter(Boolean));
    const spelers = [...hoofd, ...(this._data.media_cast || []).filter((id) => this._st(id) && !gekoppeld.has(id) && !hoofd.includes(id))];
    if (!spelers.length) return `<section class="kaart">Kies in de opties welke mediaspelers hier staan. ${this._optiesKnop()}</section>`;
    const aan = spelers.filter((id) => MEDIA_AAN.has(this._st(id).state));
    const uitBaar = aan.filter((id) => (this._st(id).attributes.supported_features || 0) & MF.TURN_OFF);
    const groepen = this._mediaGroepen(spelers).map((g) =>
      g.leden.length > 1
        ? `<section class="media-groep">
            <div class="groep-kop"><ha-icon icon="mdi:sofa-outline"></ha-icon>${esc(g.ruimte.naam)}</div>
            <div class="groep-leden">${g.leden.map((id) => this._speler(id)).join("")}</div>
          </section>`
        : this._speler(g.leden[0]),
    );
    return `
      <section class="kaart">
        <div class="rij">
          <div><div class="label">Media</div><div class="groot">${aan.length} <small>van ${spelers.length} aan</small></div></div>
          <button class="knop licht" data-actie="media-alles-uit" ${!uitBaar.length || this._bezig.has("media-alles-uit") ? "disabled" : ""}>Alles uit</button>
        </div>
      </section>
      <section class="spelers">${groepen.join("")}</section>`;
  }

  // Toestanden van een speler uit de geladen geschiedenis plus de live state.
  _mediaReeks(id, hist) {
    const reeks = hist?.reeksen?.[id] || [];
    const st = this._st(id);
    const t = Date.parse(st?.last_changed);
    const laatste = reeks[reeks.length - 1];
    if (st && Number.isFinite(t) && (!laatste || t > laatste.t || laatste.s !== st.state)) {
      return [...reeks, { t: Math.max(t, laatste?.t ?? 0), s: st.state, a: st.attributes }];
    }
    return reeks;
  }

  // Aaneengesloten perioden waarin de speler aan was.
  _mediaSessies(reeks, van, tot) {
    const sessies = [];
    let huidig = null;
    for (const p of reeks) {
      const aan = MEDIA_AAN.has(p.s);
      if (aan && !huidig) huidig = { van: Math.max(p.t, van), punten: [] };
      if (huidig && aan) huidig.punten.push(p);
      if (!aan && huidig) {
        huidig.tot = p.t;
        sessies.push(huidig);
        huidig = null;
      }
    }
    if (huidig) {
      huidig.tot = tot;
      huidig.loopt = true;
      sessies.push(huidig);
    }
    return sessies.filter((s) => s.tot > van);
  }

  _mediaInfo(id) {
    const hist = this._mediaHist;
    if (!hist) return "";
    const nu = Date.now();
    const st = this._st(id);
    const sessies = this._mediaSessies(this._mediaReeks(id, hist), hist.van, nu);
    const middernacht = new Date(nu).setHours(0, 0, 0, 0);
    const vandaag = som(sessies.map((s) => Math.max(0, s.tot - Math.max(s.van, middernacht))));
    const regels = [];
    let lopendVandaag = 0;
    if (MEDIA_AAN.has(st.state)) {
      const lopend = sessies.find((s) => s.loopt);
      if (lopend) {
        regels.push(lopend.van <= hist.van
          ? `al meer dan ${Math.round((nu - hist.van) / UUR)} uur aan`
          : `aan sinds ${this._dagTijd(lopend.van)} (${uren(nu - lopend.van)})`);
        lopendVandaag = nu - Math.max(lopend.van, middernacht);
      }
    } else {
      const vorige = sessies.filter((s) => !s.loopt).pop();
      if (vorige) regels.push(`laatst aan tot ${this._dagTijd(vorige.tot)}`);
    }
    // Alleen als er vandaag meer was dan de lopende sessie.
    if (vandaag > 0 && vandaag - lopendVandaag > 60_000) regels.push(`vandaag ${uren(vandaag)} aan`);
    return regels.length ? `<span class="sub media-info">${regels.join(" · ")}</span>` : "";
  }

  // "19:42", of "gisteren 22:10" / "ma 21:05" als het niet vandaag was.
  _dagTijd(t) {
    const d = new Date(t);
    const vandaag = new Date();
    if (d.toDateString() === vandaag.toDateString()) return this._tijd(t);
    const gisteren = new Date(vandaag);
    gisteren.setDate(gisteren.getDate() - 1);
    if (d.toDateString() === gisteren.toDateString()) return `gisteren ${this._tijd(t)}`;
    return `${this._tijd(t, { weekday: "short", day: "numeric", month: "short" })} ${this._tijd(t)}`;
  }

  async _laadMediaHistorie() {
    const ids = this._data?.media || [];
    if (!ids.length) return;
    const nu = Date.now();
    const van = nu - 2 * DAG;
    const ruw = await this._ws({
      type: "history/history_during_period",
      start_time: new Date(van).toISOString(),
      end_time: new Date(nu).toISOString(),
      entity_ids: ids,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: true,
    });
    if (!ruw) return;
    const reeksen = {};
    for (const id of ids) reeksen[id] = mediaRijen(ruw[id]);
    this._mediaHist = { geladen: nu, van, reeksen };
  }

  _speler(id) {
    const st = this._st(id);
    const a = st.attributes || {};
    const f = a.supported_features || 0;
    const naam = a.friendly_name || id;
    const weg = st.state === "unavailable" || st.state === "unknown";
    const aan = MEDIA_AAN.has(st.state);
    const bezig = this._bezig.has(id) ? "disabled" : "";
    const tv = a.device_class === "tv";
    const icoon = tv ? "mdi:television" : /soundbar/i.test(`${naam} ${id}`) ? "mdi:soundbar" : "mdi:speaker";
    // Speelt er iets via Chromecast, dan komen titel, hoes en afspeelknoppen
    // van de Cast-speler; aan/uit, volume en bron blijven van de speler zelf.
    const cast = this._castVoor(id);
    const viaCast = this._castActief(cast);
    const ca = viaCast ? this._st(cast).attributes || {} : null;
    const media = ca || a;
    const mediaId = viaCast ? cast : id;
    const mf = viaCast ? ca.supported_features || 0 : f;
    const titel = [media.media_title, media.media_artist || media.media_series_title].filter(Boolean).join(" · ");
    const bron = viaCast ? `${ca.app_name || "Chromecast"} via Chromecast` : a.app_name || a.source || "";
    const volume = getal(a.volume_level);
    const dempen = a.is_volume_muted === true;
    const castStatus = viaCast ? MEDIA_STATUS[this._st(cast).state] : null;
    const status = [
      viaCast ? castStatus : MEDIA_STATUS[st.state] || st.state,
      aan || viaCast ? bron : "",
      // Volume staat al bij de schuif; anders hier.
      aan && volume !== null && !(f & MF.VOLUME_SET) ? (dempen ? "gedempt" : `volume ${Math.round(volume * 100)}%`) : "",
    ].filter(Boolean).join(" · ");
    const knop = (actie, icon, label, doel = id) =>
      `<button class="rond" data-actie="${actie}" data-waarde="${esc(doel)}" aria-label="${label}" ${this._bezig.has(doel) ? "disabled" : ""}><ha-icon icon="${icon}"></ha-icon></button>`;
    const bediening = [];
    if (aan || viaCast) {
      const speeltNu = this._st(mediaId).state === "playing";
      if (mf & MF.PREVIOUS_TRACK) bediening.push(knop("media-vorige", "mdi:skip-previous", "Vorige", mediaId));
      if (mf & (MF.PAUSE | MF.PLAY)) bediening.push(knop("media-afspelen", speeltNu ? "mdi:pause" : "mdi:play", speeltNu ? "Pauzeren" : "Afspelen", mediaId));
      if (mf & MF.NEXT_TRACK) bediening.push(knop("media-volgende", "mdi:skip-next", "Volgende", mediaId));
    }
    let volumeRij = "";
    if (aan && f & (MF.VOLUME_SET | MF.VOLUME_STEP | MF.VOLUME_MUTE)) {
      volumeRij = `<div class="volume">
        ${f & MF.VOLUME_MUTE ? knop("media-dempen", dempen ? "mdi:volume-off" : "mdi:volume-high", dempen ? "Geluid aan" : "Dempen") : ""}
        ${f & MF.VOLUME_SET && volume !== null
          ? `<input type="range" min="0" max="100" step="1" value="${Math.round(volume * 100)}" data-veld="volume" data-speler="${esc(id)}" aria-label="Volume ${esc(naam)}" ${bezig}>
             <span class="sub vol-pct" id="vol-${esc(id)}">${Math.round(volume * 100)}%</span>`
          : f & MF.VOLUME_STEP ? `${knop("media-zachter", "mdi:volume-minus", "Zachter")}${knop("media-harder", "mdi:volume-plus", "Harder")}` : ""}
      </div>`;
    }
    const bronnen = Array.isArray(a.source_list) ? a.source_list : [];
    const bronKeuze = aan && f & MF.SELECT_SOURCE && bronnen.length
      ? `<label class="bron"><span class="sub">Bron</span><select data-veld="bron" data-speler="${esc(id)}" ${bezig}>
          ${a.source && !bronnen.includes(a.source) ? `<option selected>${esc(a.source)}</option>` : ""}
          ${bronnen.map((b) => `<option ${b === a.source ? "selected" : ""}>${esc(b)}</option>`).join("")}
        </select></label>`
      : "";
    const plaatje = (aan || viaCast) && media.entity_picture
      ? `<span class="hoes" style="background-image:url('${esc(media.entity_picture)}')"></span>`
      : `<span class="media-icoon ${aan || viaCast ? "aan" : ""}"><ha-icon icon="${icoon}"></ha-icon></span>`;
    const kanAan = f & MF.TURN_ON, kanUit = f & MF.TURN_OFF;
    const aanUit = (aan ? kanUit : kanAan) && !weg
      ? `<button class="schakelaar ${aan ? "aan" : ""}" role="switch" aria-checked="${aan}" aria-label="${esc(naam)} ${aan ? "uit" : "aan"}zetten" data-actie="media-aanuit" data-waarde="${esc(id)}" ${bezig}><span></span></button>`
      : "";
    return `<div class="speler ${aan ? "aan" : ""} ${weg ? "weg" : ""}">
      <div class="lamp-kop">
        ${plaatje}
        <span class="lamp-tekst">
          <span class="lamp-naam">${esc(naam)}</span>
          <span class="sub">${esc(status)}</span>
          ${(aan || viaCast) && titel ? `<span class="media-titel">${esc(titel)}</span>` : ""}
          ${this._mediaInfo(id)}
        </span>
        <button class="rond klein" data-actie="media-geschiedenis" data-waarde="${esc(id)}" aria-label="Geschiedenis ${esc(naam)}" title="Geschiedenis"><ha-icon icon="mdi:history"></ha-icon></button>
        ${aanUit}
      </div>
      ${bediening.length ? `<div class="bediening">${bediening.join("")}</div>` : ""}
      ${volumeRij}
      ${bronKeuze}
    </div>`;
  }

  _mediaActie(actie, id) {
    const st = this._st(id);
    if (!st) return;
    const d = { entity_id: id };
    const stap = {
      "media-aanuit": ["media_player", MEDIA_AAN.has(st.state) ? "turn_off" : "turn_on", d],
      "media-vorige": ["media_player", "media_previous_track", d],
      "media-afspelen": ["media_player", "media_play_pause", d],
      "media-volgende": ["media_player", "media_next_track", d],
      "media-dempen": ["media_player", "volume_mute", { ...d, is_volume_muted: st.attributes.is_volume_muted !== true }],
      "media-zachter": ["media_player", "volume_down", d],
      "media-harder": ["media_player", "volume_up", d],
    }[actie];
    if (stap) this._diensten([stap], id);
  }

  _mediaAllesUit() {
    const aan = (this._data?.media || []).filter((id) => {
      const st = this._st(id);
      return st && MEDIA_AAN.has(st.state) && (st.attributes.supported_features || 0) & MF.TURN_OFF;
    });
    if (aan.length) this._diensten([["media_player", "turn_off", { entity_id: aan }]], "media-alles-uit");
  }

  // -- geschiedenisvenster --------------------------------------------------

  _openGeschiedenis(id, bereik = "dag") {
    this._geschiedenis = { id, bereik, data: null };
    this._renderDialoog();
    this._laadGeschiedenis();
  }

  _sluitGeschiedenis() {
    this._geschiedenis = null;
    this._renderDialoog();
  }

  async _laadGeschiedenis() {
    const g = this._geschiedenis;
    if (!g) return;
    const cast = this._castVoor(g.id);
    const nu = Date.now();
    const van = nu - (g.bereik === "week" ? 7 * DAG : DAG);
    let ruw = null;
    try {
      // Volledige rijen: bron, app, titel en volume horen bij de geschiedenis.
      ruw = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(van).toISOString(),
        end_time: new Date(nu).toISOString(),
        entity_ids: cast ? [g.id, cast] : [g.id],
        minimal_response: false,
        no_attributes: false,
        significant_changes_only: false,
      });
    } catch (err) {
      if (this._geschiedenis === g) g.fout = foutTekst(err);
    }
    if (this._geschiedenis !== g) return;
    g.data = { van, tot: nu, reeks: mediaRijen(ruw?.[g.id]), castId: cast, cast: cast ? mediaRijen(ruw?.[cast]) : [] };
    this._renderDialoog();
  }

  _renderDialoog() {
    if (!this._dialoog) return;
    const g = this._geschiedenis;
    this._dialoog.hidden = !g;
    if (!g) {
      vervang(this._dialoog, "");
      return;
    }
    const st = this._st(g.id);
    const naam = st?.attributes?.friendly_name || g.id;
    const segment = `<div class="segment">${[["dag", "24 uur"], ["week", "7 dagen"]].map(
      ([id, label]) => `<button class="${id === g.bereik ? "actief" : ""}" data-actie="geschiedenis-bereik" data-waarde="${id}">${label}</button>`,
    ).join("")}</div>`;
    let inhoud;
    if (g.fout) inhoud = `<p class="sub">Geschiedenis laden mislukt: ${esc(g.fout)}</p>`;
    else if (!g.data) inhoud = '<p class="sub">Laden…</p>';
    else inhoud = this._geschiedenisInhoud(g);
    vervang(this._dialoog, `<div class="dialoog" role="dialog" aria-modal="true" aria-label="Geschiedenis ${esc(naam)}">
      <div class="dialoog-kop">
        <div><div class="label">Geschiedenis</div><h2>${esc(naam)}</h2></div>
        <button class="rond" data-actie="geschiedenis-sluit" aria-label="Sluiten"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${segment}
      ${inhoud}
    </div>`);
  }

  _geschiedenisInhoud(g) {
    const { van, tot } = g.data;
    // De live toestand erbij, alsof die nu nog geldt.
    const reeks = this._mediaReeks(g.id, { reeksen: { [g.id]: g.data.reeks } });
    const sessies = this._mediaSessies(reeks, van, tot);
    const totaal = som(sessies.map((s) => s.tot - Math.max(s.van, van)));
    // Tijdlijn per toestand.
    const W = Math.max(260, Math.min(640, (this._main?.clientWidth || 360) - 40));
    const H = 58;
    const m = { l: 4, r: 4, t: 6, b: 22 };
    const xt = (t) => m.l + ((Math.max(van, Math.min(tot, t)) - van) / (tot - van)) * (W - m.l - m.r);
    const stukken = [];
    reeks.forEach((p, i) => {
      const eind = reeks[i + 1]?.t ?? tot;
      if (eind > van) stukken.push({ van: Math.max(p.t, van), tot: eind, s: p.s });
    });
    const tijdlijn = stukken.map((s) => `<rect x="${xt(s.van).toFixed(1)}" y="${m.t}" width="${Math.max(0.5, xt(s.tot) - xt(s.van)).toFixed(1)}" height="${H - m.t - m.b}" style="fill:${MEDIA_KLEUR[s.s] || MEDIA_KLEUR.off}"><title>${MEDIA_STATUS[s.s] || s.s} ${this._dagTijd(s.van)}–${this._dagTijd(s.tot)}</title></rect>`);
    tijdlijn.push(g.bereik === "dag" ? this._tijdas(W, H, m, van, tot, xt) : this._dagas(W, H, m, van, tot, xt));
    const perToestand = {};
    for (const s of stukken) perToestand[s.s] = (perToestand[s.s] || 0) + (s.tot - s.van);
    const legenda = ["playing", "paused", "on", "off", "unavailable"]
      .filter((s) => perToestand[s] || (s === "on" && perToestand.idle))
      .map((s) => `<span><i style="background:${MEDIA_KLEUR[s]}"></i>${MEDIA_STATUS[s]} ${uren((perToestand[s] || 0) + (s === "on" ? perToestand.idle || 0 : 0))}</span>`)
      .join("");
    // Volume over de tijd (alleen als het apparaat dat meldt).
    const volumes = reeks.filter((p) => getal(p.a?.volume_level) !== null && MEDIA_AAN.has(p.s));
    let volumeGrafiek = "";
    if (volumes.length) {
      const VH = 90;
      const vm = { l: 32, r: 4, t: 8, b: 22 };
      const vx = (t) => vm.l + ((Math.max(van, Math.min(tot, t)) - van) / (tot - van)) * (W - vm.l - vm.r);
      const vy = (v) => vm.t + (1 - v) * (VH - vm.t - vm.b);
      const delen = [0, 0.5, 1].map((v) => `<line x1="${vm.l}" x2="${W - vm.r}" y1="${vy(v)}" y2="${vy(v)}" class="raster-lijn"/><text x="${vm.l - 4}" y="${vy(v) + 4}" class="as as-l">${v * 100}%</text>`);
      // Een lijn per sessie: als het apparaat uit is, is er geen volume.
      for (const s of sessies) {
        const punten = reeks.filter((p) => p.t >= s.van - 1 && p.t < s.tot && MEDIA_AAN.has(p.s) && getal(p.a?.volume_level) !== null);
        if (!punten.length) continue;
        let pad = "";
        punten.forEach((p, i) => {
          const v = p.a.is_volume_muted ? 0 : getal(p.a.volume_level);
          const x = vx(Math.max(p.t, s.van));
          pad += i === 0 ? `M${x.toFixed(1)} ${vy(v).toFixed(1)}` : `H${x.toFixed(1)}V${vy(v).toFixed(1)}`;
        });
        pad += `H${vx(s.tot).toFixed(1)}`;
        delen.push(`<path d="${pad}" class="volume-lijn"/>`);
      }
      delen.push(g.bereik === "dag" ? this._tijdas(W, VH, vm, van, tot, vx) : this._dagas(W, VH, vm, van, tot, vx));
      volumeGrafiek = `<h3>Volume</h3><div class="grafiek"><svg width="${W}" height="${VH}" viewBox="0 0 ${W} ${VH}" role="img" aria-label="Volume">${delen.join("")}</svg></div>`;
    }
    // Wat er via Chromecast speelde, hoort bij de sessie waarin het viel.
    const castReeks = g.data.castId ? this._mediaReeks(g.data.castId, { reeksen: { [g.data.castId]: g.data.cast } }) : [];
    // Elk Cast-stuk loopt tot de volgende rij; het telt mee als het overlapt.
    const castStukken = castReeks
      .map((p, i) => ({ ...p, eind: castReeks[i + 1]?.t ?? tot, cast: true }))
      .filter((p) => ["playing", "paused", "idle", "on", "buffering"].includes(p.s));
    for (const s of sessies) {
      s.punten = [...s.punten, ...castStukken.filter((p) => p.t < s.tot && p.eind > s.van)];
    }
    const lijst = sessies.slice().reverse().map((s) => {
      const bronnen = [...new Set(s.punten.map((p) => (p.cast ? `${p.a?.app_name || "Chromecast"} via Chromecast` : p.a?.app_name || p.a?.source)).filter(Boolean))];
      const titels = [...new Set(s.punten.map((p) => [p.a?.media_title, p.a?.media_artist || p.a?.media_series_title].filter(Boolean).join(" · ")).filter(Boolean))];
      const vols = s.punten.filter((p) => !p.cast).map((p) => getal(p.a?.volume_level)).filter((v) => v !== null);
      const detail = [
        bronnen.slice(0, 3).join(", "),
        vols.length ? `volume ${Math.round(Math.min(...vols) * 100)}${Math.min(...vols) !== Math.max(...vols) ? `–${Math.round(Math.max(...vols) * 100)}` : ""}%` : "",
      ].filter(Boolean).join(" · ");
      return `<div class="sessie">
        <div class="rij"><span>${this._dagTijd(Math.max(s.van, van))} – ${s.loopt ? "nu" : this._tijd(s.tot)}</span><span class="sub">${uren(s.tot - Math.max(s.van, van))}</span></div>
        ${detail ? `<div class="sub">${esc(detail)}</div>` : ""}
        ${titels.length ? `<div class="sub media-titel">${esc(titels.slice(0, 3).join(" / "))}${titels.length > 3 ? ` en ${titels.length - 3} meer` : ""}</div>` : ""}
      </div>`;
    }).join("");
    return `
      <div class="dialoog-tegels">
        <div><div class="label">Aan</div><div class="middel">${uren(totaal)}</div></div>
        <div><div class="label">Keer aangezet</div><div class="middel">${sessies.filter((s) => s.van > van).length}</div></div>
        ${perToestand.playing ? `<div><div class="label">Afgespeeld</div><div class="middel">${uren(perToestand.playing)}</div></div>` : ""}
      </div>
      <div class="grafiek"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Toestand">${tijdlijn.join("")}</svg></div>
      <div class="legenda">${legenda}</div>
      ${volumeGrafiek}
      <h3>Sessies</h3>
      ${lijst || '<p class="sub">In deze periode niet aan geweest.</p>'}`;
  }

  // Dagen als as (voor 7 dagen).
  _dagas(W, H, m, t0, t1, xt) {
    const delen = [];
    const d = new Date(t0);
    d.setHours(0, 0, 0, 0);
    for (d.setDate(d.getDate() + 1); d.getTime() < t1; d.setDate(d.getDate() + 1)) {
      const x = xt(d.getTime());
      delen.push(`<line x1="${x}" x2="${x}" y1="${m.t}" y2="${H - m.b + 4}" class="raster-lijn"/>`);
      delen.push(`<text x="${x + 3}" y="${H - 7}" class="as">${this._tijd(d.getTime(), { weekday: "short" })}</text>`);
    }
    return delen.join("");
  }

  _optiesKnop() {
    return this._hass?.user?.is_admin ? '<div class="knoppen"><button class="knop" data-actie="opties">Opties wijzigen</button></div>' : "";
  }
}

const CSS = `
  :host {
    --wo-zon: #f2b705;
    --wo-net: #4a90e2;
    --wo-terug: #7cb342;
    --wo-warm: #ff9800;
    --wo-water: #2196f3;
    --wo-koel: #00bcd4;
    --wo-auto: #7e57c2;
    --wo-overig: #9e9e9e;
    --wo-laag: #80cbc4;
    --wo-midden: #26a69a;
    --wo-hoog: #00796b;
    --wo-groen: var(--success-color, #2fb46e);
    --wo-rand: var(--divider-color, rgba(127,127,127,.25));
    --wo-kaart: var(--card-background-color, var(--ha-card-background, #fff));
    display: flex;
    flex-direction: column;
    height: 100%;
    padding-left: var(--safe-area-content-inset-left, 0px);
    padding-right: var(--safe-area-content-inset-right, 0px);
    box-sizing: border-box;
    background: var(--primary-background-color);
    color: var(--primary-text-color);
    font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
    -webkit-font-smoothing: antialiased;
  }
  * { box-sizing: border-box; }
  .kop {
    flex: none;
    display: flex; align-items: center; gap: 4px;
    --wo-veilig-boven: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
    height: calc(var(--header-height, 56px) + var(--wo-veilig-boven));
    padding: var(--wo-veilig-boven) 12px 0;
    background: var(--app-header-background-color, var(--primary-color));
    color: var(--app-header-text-color, #fff);
  }
  .titel { font-size: 20px; font-weight: 400; margin-left: 4px; }
  .tabs {
    flex: none;
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
    padding: 8px max(8px, calc((100% - 944px) / 2));
    background: var(--primary-background-color);
    border-bottom: 1px solid var(--wo-rand);
  }
  .scroll { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
  .tabs button {
    min-height: 40px; border-radius: 20px; border: 1px solid var(--wo-rand);
    background: var(--wo-kaart); color: var(--primary-text-color);
    font: inherit; font-size: 14px; cursor: pointer; padding: 0 6px;
  }
  .tabs button.actief { background: var(--wo-groen); border-color: var(--wo-groen); color: #fff; font-weight: 500; }
  main {
    max-width: 960px; margin: 0 auto;
    padding: 12px 12px calc(24px + env(safe-area-inset-bottom));
    display: grid; gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  h2 { font-size: 16px; font-weight: 500; margin: 0 0 8px; }
  .kaart {
    background: var(--wo-kaart); border-radius: var(--ha-card-border-radius, 12px);
    border: 1px solid var(--wo-rand); padding: 14px 16px;
    box-shadow: var(--ha-card-box-shadow, none);
  }
  .kaart.waarschuwing { border-color: var(--warning-color, #e6a100); }
  .sub.fout { color: var(--error-color, #db4437); }
  .label { font-size: 12px; color: var(--secondary-text-color); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .label.boven { margin-top: 12px; }
  .sub { font-size: 13px; color: var(--secondary-text-color); margin: 4px 0 0; line-height: 1.4; }
  .groot { font-size: 28px; font-weight: 500; line-height: 1.15; margin: 2px 0 4px; }
  .groot small, .middel small { font-size: 15px; font-weight: 400; color: var(--secondary-text-color); margin-left: 2px; }
  .middel small { font-size: 13px; }
  .middel { font-size: 18px; font-weight: 500; margin-top: 2px; }
  .rij { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .rij.links { justify-content: flex-start; }
  .rij h2 { margin: 0; }
  .rechts { text-align: right; }
  .pil {
    display: inline-block; padding: 4px 14px; border-radius: 16px; font-weight: 500;
    background: color-mix(in srgb, var(--kleur) 18%, transparent); color: var(--primary-text-color);
    border: 1px solid var(--kleur);
  }
  .chip {
    display: inline-block; font-size: 12px; padding: 2px 8px; border-radius: 10px;
    background: color-mix(in srgb, var(--secondary-text-color) 15%, transparent); color: var(--secondary-text-color);
  }
  .chip.goed { background: color-mix(in srgb, var(--wo-groen) 18%, transparent); color: var(--wo-groen); }
  .chip.let-op { background: color-mix(in srgb, var(--wo-warm) 20%, transparent); color: var(--wo-warm); }
  .chip.waarschuwing { background: color-mix(in srgb, var(--error-color, #db4437) 18%, transparent); color: var(--error-color, #db4437); }
  .let-op-tekst { color: var(--warning-color, #e6a100); }
  .stip { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

  .nu { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .nu-weer { display: flex; gap: 12px; align-items: center; }
  .weer-icoon { --mdc-icon-size: 44px; color: var(--wo-zon); flex: none; }
  .nu-binnen { text-align: right; }
  .nu-binnen .label { justify-content: flex-end; }
  .voorspelling { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--wo-rand); text-align: center; }
  .vs-dag .label { justify-content: center; }
  .vs-dag ha-icon { --mdc-icon-size: 22px; color: var(--secondary-text-color); margin: 2px 0; }
  .vs-temp { font-size: 14px; font-weight: 500; }
  .vs-temp span { font-weight: 400; color: var(--secondary-text-color); }
  .afval { margin-top: 10px; font-size: 14px; display: flex; align-items: center; gap: 8px; }

  .energie-kop { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 12px; }
  .energie-bron { text-align: right; }
  .energie-bron .sub { margin: 0; display: flex; align-items: center; justify-content: flex-end; gap: 6px; }

  .held { display: grid; grid-template-columns: minmax(110px, 150px) 1fr; gap: 16px; align-items: center; }
  .meter-bak { fill: none; stroke: var(--wo-rand); stroke-width: 6; }

  .raster { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .raster.twee { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
  .tegel { background: var(--wo-kaart); border: 1px solid var(--wo-rand); border-radius: var(--ha-card-border-radius, 12px); padding: 12px 14px; }
  .mini-raster { display: grid; grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); gap: 8px; margin-top: 12px; }
  .splits { display: flex; height: 10px; border-radius: 5px; overflow: hidden; background: var(--wo-rand); margin-top: 6px; }
  .balk-bak { height: 10px; border-radius: 5px; background: var(--wo-rand); overflow: hidden; margin-top: 8px; }
  .balk-bak span { display: block; height: 100%; border-radius: 5px; transition: width .6s; }

  .knop, .segment button, .link, .link-knop, .stand, .lamp-knop, .schakelaar { -webkit-tap-highlight-color: transparent; }
  .knop {
    min-height: 44px; padding: 0 18px; border-radius: 22px; border: none;
    background: var(--wo-groen); color: #fff; font: inherit; font-weight: 500; cursor: pointer;
  }
  .knop.licht { background: transparent; color: var(--wo-groen); border: 1px solid var(--wo-groen); }
  .knop:disabled { opacity: .5; cursor: default; }
  .knoppen { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
  .link { background: none; border: none; color: var(--primary-color); font: inherit; text-decoration: underline; cursor: pointer; }
  .link-knop { background: none; border: none; color: var(--primary-color); font: inherit; font-size: 14px; cursor: pointer; padding: 6px 0 6px 8px; }

  .segment { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--wo-rand); border-radius: 22px; overflow: hidden; }
  .segment.vier { grid-template-columns: repeat(4, 1fr); background: var(--wo-kaart); margin-top: 8px; }
  .segment button { min-height: 38px; border: none; background: transparent; color: var(--primary-text-color); font: inherit; font-size: 14px; cursor: pointer; padding: 0 4px; }
  .segment button.actief { background: var(--wo-groen); color: #fff; }

  .ventilator { width: 100%; height: auto; display: block; }
  .bladen { transform-origin: 60px 60px; }
  .bladen.draait { animation: draai linear infinite; }
  .naaf { fill: var(--wo-kaart); stroke: var(--wo-rand); stroke-width: 2; }
  @keyframes draai { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .bladen.draait { animation: none; } }
  .standen { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .stand {
    min-height: 64px; border-radius: var(--ha-card-border-radius, 12px); border: 1px solid var(--wo-rand);
    background: var(--wo-kaart); color: var(--primary-text-color); font: inherit; font-size: 15px; font-weight: 500;
    cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  }
  .stand.actief { background: var(--wo-groen); border-color: var(--wo-groen); color: #fff; }
  .stand:disabled { opacity: .6; cursor: default; }
  .streepjes { display: flex; gap: 3px; align-items: flex-end; height: 14px; }
  .streepjes i { width: 5px; border-radius: 2px; background: currentColor; opacity: .25; }
  .streepjes i:nth-child(1) { height: 6px; }
  .streepjes i:nth-child(2) { height: 10px; }
  .streepjes i:nth-child(3) { height: 14px; }
  .streepjes i.vol { opacity: 1; }

  .lampen { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .lamp { background: var(--wo-kaart); border: 1px solid var(--wo-rand); border-radius: var(--ha-card-border-radius, 12px); padding: 10px 12px 10px 10px; }
  .lamp.aan { border-color: color-mix(in srgb, var(--lampkleur) 55%, var(--wo-rand)); }
  .lamp-kop { display: flex; align-items: center; gap: 8px; }
  .lamp-knop { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; background: none; border: none; padding: 4px; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .lamp-knop:disabled { cursor: default; opacity: .6; }
  .peer { width: 36px; height: 36px; flex: none; padding: 6px; border-radius: 50%; fill: var(--secondary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent); }
  .peer .voet { opacity: .6; }
  .lamp.aan .peer { fill: var(--lampkleur); background: color-mix(in srgb, var(--lampkleur) 22%, transparent); }
  .lamp-tekst { display: grid; min-width: 0; }
  .lamp-naam { font-size: 15px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lamp-tekst .sub { margin: 0; }
  .schakelaar {
    flex: none; width: 52px; height: 32px; border-radius: 16px; border: none; padding: 0;
    background: var(--wo-rand); position: relative; cursor: pointer; transition: background .2s;
  }
  .schakelaar span {
    position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .2s;
  }
  .schakelaar.aan { background: var(--wo-groen); }
  .schakelaar.aan span { transform: translateX(20px); }
  .schakelaar:disabled { opacity: .5; cursor: default; }
  .spelers { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; align-items: start; }
  .media-groep { border: 1px solid var(--wo-rand); border-radius: calc(var(--ha-card-border-radius, 12px) + 6px); padding: 8px; background: color-mix(in srgb, var(--wo-groen) 5%, transparent); }
  .groep-kop { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: var(--secondary-text-color); padding: 2px 4px 8px; }
  .groep-kop ha-icon { --mdc-icon-size: 18px; }
  .groep-leden { display: grid; gap: 14px; position: relative; }
  /* Verbindingslijn tussen de apparaten in één ruimte. */
  .groep-leden > .speler { position: relative; }
  .groep-leden > .speler + .speler::before { content: ""; position: absolute; left: 33px; top: -15px; height: 14px; border-left: 2px solid var(--wo-groen); }
  .media-info { display: block; margin-top: 2px; }
  .rond.klein { width: 36px; height: 36px; flex: none; color: var(--secondary-text-color); }
  .rond.klein ha-icon { --mdc-icon-size: 20px; }
  .dialoog-laag { position: fixed; inset: 0; z-index: 10; background: rgba(0, 0, 0, .5); display: flex; align-items: center; justify-content: center; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); }
  .dialoog-laag[hidden] { display: none; }
  .dialoog { background: var(--wo-kaart); color: var(--primary-text-color); border-radius: 16px; width: min(680px, 100%); max-height: 100%; overflow-y: auto; padding: 16px; box-sizing: border-box; box-shadow: 0 8px 32px rgba(0, 0, 0, .4); }
  .dialoog-kop { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
  .dialoog-kop h2 { margin: 2px 0 0; }
  .dialoog h3 { font-size: 14px; font-weight: 500; margin: 16px 0 6px; }
  .dialoog .segment { margin-bottom: 12px; }
  .dialoog-tegels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
  .sessie { padding: 8px 0; border-top: 1px solid var(--wo-rand); }
  .volume-lijn { fill: none; stroke: var(--wo-groen); stroke-width: 2; }
  .speler { background: var(--wo-kaart); border: 1px solid var(--wo-rand); border-radius: var(--ha-card-border-radius, 12px); padding: 10px 12px; }
  .speler.weg { opacity: .6; }
  .speler .lamp-kop { gap: 10px; }
  .media-icoon { flex: none; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--secondary-text-color) 14%, transparent); color: var(--secondary-text-color); }
  .media-icoon.aan { background: color-mix(in srgb, var(--wo-groen) 18%, transparent); color: var(--wo-groen); }
  .hoes { flex: none; width: 56px; height: 56px; border-radius: 8px; background: center / cover no-repeat var(--wo-rand); }
  .speler .lamp-tekst { flex: 1; }
  .media-titel { display: block; font-size: 13px; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bediening { display: flex; justify-content: center; gap: 16px; margin-top: 10px; }
  .rond { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--wo-rand); background: none; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; -webkit-tap-highlight-color: transparent; }
  .rond:disabled { opacity: .5; cursor: default; }
  .volume { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .volume input[type="range"] { flex: 1; margin: 0; accent-color: var(--wo-groen); }
  .vol-pct { min-width: 38px; text-align: right; }
  .bron { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .bron select { flex: 1; min-height: 36px; border-radius: 8px; border: 1px solid var(--wo-rand); background: var(--wo-kaart); color: var(--primary-text-color); font: inherit; padding: 0 8px; }
  input[type="range"] { width: 100%; margin: 10px 0 2px; accent-color: var(--lampkleur, var(--wo-groen)); height: 28px; }

  .grafiek { width: 100%; overflow: hidden; }
  .grafiek svg { display: block; }
  .raster-lijn { stroke: var(--wo-rand); stroke-width: 1; }
  .as { font-size: 11px; fill: var(--secondary-text-color); }
  .as-m { text-anchor: middle; }
  .legenda { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 8px; font-size: 12px; color: var(--secondary-text-color); }
  .legenda i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 5px; vertical-align: -2px; }

  @media (min-width: 700px) {
    main { padding: 8px 24px 32px; gap: 16px; }
    .held { grid-template-columns: 170px 1fr; }
  }
  @media (max-width: 380px) {
    .tabs button, .segment button { font-size: 13px; }
    .groot { font-size: 24px; }
  }
`;

customElements.define("woning-panel", WoningPanel);
