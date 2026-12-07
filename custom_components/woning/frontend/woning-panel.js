/*
 * Woning – zijbalkpaneel voor Home Assistant.
 *
 * Eén bestand zonder build-stap of externe bibliotheken, in dezelfde stijl
 * als de Laadplanner, Warmtepomp en Zonnepanelen. Live waarden komen uit
 * `hass.states` (welke entiteiten staat in de integratie, via `woning/data`);
 * energietotalen uit de statistieken en de ventilatiestand uit de geschiedenis.
 */

// Verlichting per verdieping. Kamers zijn Hue-kamers (lichtgroepen); hun
// lampen en scènes komen uit Home Assistant. `zone` = Hue-zone met de scènes
// voor de hele verdieping.
const INDELING = [
  { naam: "Benedenverdieping", zone: "light.benedenverdieping", kamers: ["light.woonkamer", "light.keuken", "light.buiten"] },
  { naam: "Bovenverdieping", zone: null, kamers: ["light.slaapkamer", "light.mara"] },
];

const TABS = [
  ["overzicht", "Overzicht"],
  ["ventilatie", "Ventilatie"],
  ["verlichting", "Verlichting"],
  ["media", "Media"],
];

// Material Design Icons (Templarian/MaterialDesign, Apache 2.0) als inline
// SVG: <ha-icon> is in een eigen paneel niet altijd geladen en blijft dan leeg.
const MDI = {
  "chevron-up": "M7.41 15.41L12 10.83L16.59 15.41L18 14L12 8L6 14L7.41 15.41Z",
  "chevron-down": "M7.41 8.58L12 13.17L16.59 8.58L18 10L12 16L6 10L7.41 8.58Z",
  "chevron-left": "M15.41 16.58L10.83 12L15.41 7.41L14 6L8 12L14 18L15.41 16.58Z",
  "chevron-right": "M8.59 16.58L13.17 12L8.59 7.41L10 6L16 12L10 18L8.59 16.58Z",
  "arrow-left": "M20 11V13H8L13.5 18.5L12.08 19.92L4.16 12L12.08 4.08L13.5 5.5L8 11H20Z",
  "power": "M16.56 5.44L15.11 6.89C16.84 7.94 18 9.83 18 12A6 6 0 0 1 12 18A6 6 0 0 1 6 12C6 9.83 7.16 7.94 8.88 6.88L7.44 5.44C5.36 6.88 4 9.28 4 12A8 8 0 0 0 12 20A8 8 0 0 0 20 12C20 9.28 18.64 6.88 16.56 5.44M13 3H11V13H13",
  "remote": "M9 2H15A2 2 0 0 1 17 4V20A2 2 0 0 1 15 22H9A2 2 0 0 1 7 20V4A2 2 0 0 1 9 2M12 5A2 2 0 0 0 10 7A2 2 0 0 0 12 9A2 2 0 0 0 14 7A2 2 0 0 0 12 5M10 12V14H11V12M13 12V14H14V12M10 16V18H11V16M13 16V18H14V16Z",
  "bed-outline": "M7 14C8.66 14 10 12.66 10 11C10 9.34 8.66 8 7 8C5.34 8 4 9.34 4 11C4 12.66 5.34 14 7 14M7 10C7.55 10 8 10.45 8 11C8 11.55 7.55 12 7 12C6.45 12 6 11.550 6 11C6 10.45 6.45 10 7 10M19 7H11V15H3V5H1V20H3V17H21V20H23V11C23 8.79 21.21 7 19 7M21 15H13V9H19C20.1 9 21 9.9 21 11Z",
  "countertop-outline": "M22 10H18V7C18 5.34 16.66 4 15 4S12 5.34 12 7H14C14 6.45 14.45 6 15 6S16 6.45 16 7V10H8C9.1 10 10 9.1 10 8V4H4V8C4 9.1 4.9 10 6 10H2V12H4V20H20V12H22V10M6 6H8V8H6V6M6 18V12H11V18H6M18 18H13V12H18V18Z",
  "desk": "M3 6H21C21.55 6 22 6.45 22 7C22 7.55 21.55 8 21 8V19H19V17H15V19H13V8H5V19H3V8C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6M16 10.5V11H18V10.5C18 10.22 17.78 10 17.5 10H16.5C16.22 10 16 10.22 16 10.5M16 14.5V15H18V14.5C18 14.22 17.78 14 17.5 14H16.5C16.22 14 16 14.22 16 14.5Z",
  "home-outline": "M12 5.69L17 10.19V18H15V12H9V18H7V10.19L12 5.69M12 3L2 12H5V20H11V14H13V20H19V12H22",
  "alert-circle-outline": "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z",
  "close": "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  "history": "M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3",
  "pause": "M14,19H18V5H14M6,19H10V5H6V19Z",
  "play-pause": "M3,5V19L11,12M13,19H16V5H13M18,5V19H21V5",
  "plus": "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  "minus": "M19,13H5V11H19V13Z",
  "format-list-bulleted": "M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z",
  "play": "M8,5.14V19.14L19,12.14L8,5.14Z",
  "skip-next": "M16,18H18V6H16M6,18L14.5,12L6,6V18Z",
  "skip-previous": "M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z",
  "sofa-outline": "M21 9V7C21 5.35 19.65 4 18 4H14C13.23 4 12.53 4.3 12 4.78C11.47 4.3 10.77 4 10 4H6C4.35 4 3 5.35 3 7V9C1.35 9 0 10.35 0 12V17C0 18.65 1.35 20 3 20V22H5V20H19V22H21V20C22.650 20 24 18.65 24 17V12C24 10.35 22.65 9 21 9M14 6H18C18.55 6 19 6.45 19 7V9.78C18.390 10.33 18 11.12 18 12V14H13V7C13 6.45 13.45 6 14 6M5 7C5 6.45 5.45 6 6 6H10C10.55 6 11 6.45 11 7V14H6V12C6 11.12 5.61 10.33 5 9.78V7M22 17C22 17.55 21.55 18 21 18H3C2.45 18 2 17.55 2 17V12C2 11.45 2.45 11 3 11S4 11.45 4 12V16H20V12C20 11.45 20.45 11 21 11S22 11.45 22 12V17Z",
  "soundbar": "M4 8C2.9 8 2 8.9 2 10V14C2 15.11 2.9 16 4 16H20C21.11 16 22 15.11 22 14V10C22 8.9 21.11 8 20 8M9 10C10.11 10 11 10.9 11 12C11 13.11 10.11 14 9 14C7.9 14 7 13.11 7 12C7 10.9 7.9 10 9 10M15 10C16.11 10 17 10.9 17 12C17 13.11 16.11 14 15 14C13.9 14 13 13.11 13 12C13 10.9 13.9 10 15 10M5 11C5.55 11 6 11.45 6 12C6 12.55 5.55 13 5 13C4.45 13 4 12.55 4 12C4 11.45 4.45 11 5 11M9 11C8.45 11 8 11.45 8 12C8 12.55 8.45 13 9 13C9.55 13 10 12.55 10 12C10 11.45 9.55 11 9 11M15 11C14.45 11 14 11.45 14 12C14 12.55 14.45 13 15 13C15.55 13 16 12.55 16 12C16 11.45 15.55 11 15 11M19 11C19.55 11 20 11.45 20 12C20 12.55 19.55 13 19 13C18.45 13 18 12.55 18 12C18 11.45 18.45 11 19 11Z",
  "speaker": "M12,12A3,3 0 0,0 9,15A3,3 0 0,0 12,18A3,3 0 0,0 15,15A3,3 0 0,0 12,12M12,20A5,5 0 0,1 7,15A5,5 0 0,1 12,10A5,5 0 0,1 17,15A5,5 0 0,1 12,20M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8C10.89,8 10,7.1 10,6C10,4.89 10.89,4 12,4M17,2H7C5.89,2 5,2.89 5,4V20A2,2 0 0,0 7,22H17A2,2 0 0,0 19,20V4C19,2.89 18.1,2 17,2Z",
  "television": "M21,17H3V5H21M21,3H3A2,2 0 0,0 1,5V17A2,2 0 0,0 3,19H8V21H16V19H21A2,2 0 0,0 23,17V5A2,2 0 0,0 21,3Z",
  "volume-high": "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z",
  "volume-minus": "M3,9H7L12,4V20L7,15H3V9M14,11H22V13H14V11Z",
  "volume-off": "M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.820 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z",
  "volume-plus": "M3,9H7L12,4V20L7,15H3V9M14,11H17V8H19V11H22V13H19V16H17V13H14V11Z",
  "weather-cloudy": "M6,19A5,5 0 0,1 1,14A5,5 0 0,1 6,9C7,6.65 9.3,5 12,5C15.43,5 18.24,7.66 18.5,11.03L19,11A4,4 0 0,1 23,15A4,4 0 0,1 19,19H6M19,13H17V12A5,5 0 0,0 12,7C9.5,7 7.45,8.82 7.06,11.19C6.73,11.07 6.37,11 6,11A3,3 0 0,0 3,14A3,3 0 0,0 6,17H19A2,2 0 0,0 21,15A2,2 0 0,0 19,13Z",
  "weather-fog": "M3,15H13A1,1 0 0,1 14,16A1,1 0 0,1 13,17H3A1,1 0 0,1 2,16A1,1 0 0,1 3,15M16,15H21A1,1 0 0,1 22,16A1,1 0 0,1 21,17H16A1,1 0 0,1 15,16A1,1 0 0,1 16,15M1,12A5,5 0 0,1 6,7C7,4.65 9.3,3 12,3C15.43,3 18.24,5.66 18.5,9.03L19,9C21.19,9 22.97,10.76 23,13H21A2,2 0 0,0 19,11H17V10A5,5 0 0,0 12,5C9.5,5 7.45,6.82 7.06,9.19C6.73,9.07 6.37,9 6,9A3,3 0 0,0 3,12C3,12.35 3.06,12.69 3.17,13H1.1L1,12M3,19H5A1,1 0 0,1 6,20A1,1 0 0,1 5,21H3A1,1 0 0,1 2,20A1,1 0 0,1 3,19M8,19H21A1,1 0 0,1 22,20A1,1 0 0,1 21,21H8A1,1 0 0,1 7,20A1,1 0 0,1 8,19Z",
  "weather-hail": "M6,14A1,1 0 0,1 7,15A1,1 0 0,1 6,16A5,5 0 0,1 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16H18A1,1 0 0,1 17,15A1,1 0 0,1 18,14H19A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11A3,3 0 0,0 6,14M10,18A2,2 0 0,1 12,20A2,2 0 0,1 10,22A2,2 0 0,1 8,20A2,2 0 0,1 10,18M14.5,16A1.5,1.5 0 0,1 16,17.5A1.5,1.5 0 0,1 14.5,19A1.5,1.5 0 0,1 13,17.5A1.5,1.5 0 0,1 14.5,16M10.5,12A1.5,1.5 0 0,1 12,13.5A1.5,1.5 0 0,1 10.5,15A1.5,1.5 0 0,1 9,13.5A1.5,1.5 0 0,1 10.5,12Z",
  "weather-lightning": "M6,16A5,5 0 0,1 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16H18A1,1 0 0,1 17,15A1,1 0 0,1 18,14H19A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11A3,3 0 0,0 6,14H7A1,1 0 0,1 8,15A1,1 0 0,1 7,16H6M12,11H15L13,15H15L11.25,22L12,17H9.5L12,11Z",
  "weather-lightning-rainy": "M4.5,13.59C5,13.87 5.14,14.5 4.87,14.96C4.59,15.44 4,15.6 3.5,15.33V15.33C2,14.47 1,12.85 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16A1,1 0 0,1 18,15A1,1 0 0,1 19,14A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11C3,12.11 3.6,13.08 4.5,13.6V13.59M9.5,11H12.5L10.5,15H12.5L8.75,22L9.5,17H7L9.5,11M17.5,18.67C17.5,19.96 16.5,21 15.25,21C14,21 13,19.96 13,18.67C13,17.12 15.25,14.5 15.25,14.5C15.25,14.5 17.5,17.12 17.5,18.67Z",
  "weather-night": "M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z",
  "weather-partly-cloudy": "M12.74,5.47C15.1,6.5 16.35,9.03 15.92,11.46C17.19,12.56 18,14.19 18,16V16.17C18.31,16.06 18.65,16 19,16A3,3 0 0,1 22,19A3,3 0 0,1 19,22H6A4,4 0 0,1 2,18A4,4 0 0,1 6,14H6.27C5,12.45 4.6,10.24 5.5,8.26C6.72,5.5 9.97,4.24 12.74,5.47M11.93,7.3C10.16,6.5 8.09,7.31 7.31,9.07C6.85,10.09 6.93,11.22 7.41,12.13C8.5,10.83 10.16,10 12,10C12.7,10 13.38,10.12 14,10.34C13.94,9.06 13.18,7.86 11.93,7.3M13.55,3.64C13,3.4 12.45,3.23 11.88,3.12L14.37,1.82L15.27,4.71C14.76,4.29 14.19,3.93 13.55,3.64M6.09,4.44C5.6,4.79 5.17,5.19 4.8,5.63L4.91,2.82L7.87,3.5C7.25,3.71 6.65,4.03 6.09,4.44M18,9.71C17.91,9.12 17.78,8.55 17.59,8L19.97,9.5L17.92,11.73C18.03,11.08 18.05,10.4 18,9.71M3.04,11.3C3.11,11.9 3.24,12.47 3.43,13L1.06,11.5L3.1,9.28C3,9.93 2.97,10.61 3.04,11.3M19,18H16V16A4,4 0 0,0 12,12A4,4 0 0,0 8,16H6A2,2 0 0,0 4,18A2,2 0 0,0 6,20H19A1,1 0 0,0 20,19A1,1 0 0,0 19,18Z",
  "weather-pouring": "M9,12C9.53,12.14 9.85,12.69 9.71,13.22L8.41,18.05C8.27,18.59 7.72,18.9 7.19,18.76C6.65,18.62 6.34,18.07 6.5,17.54L7.78,12.71C7.92,12.17 8.47,11.86 9,12M13,12C13.53,12.14 13.85,12.69 13.71,13.22L11.64,20.95C11.5,21.5 10.95,21.8 10.41,21.66C9.88,21.5 9.56,20.97 9.7,20.43L11.78,12.71C11.92,12.17 12.47,11.86 13,12M17,12C17.53,12.14 17.85,12.69 17.71,13.22L16.41,18.05C16.27,18.59 15.72,18.9 15.19,18.76C14.65,18.62 14.34,18.07 14.5,17.54L15.78,12.71C15.92,12.17 16.47,11.86 17,12M17,10V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11C3,12.11 3.6,13.08 4.5,13.6V13.59C5,13.87 5.14,14.5 4.87,14.96C4.59,15.43 4,15.6 3.5,15.32V15.33C2,14.47 1,12.85 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12C23,13.5 22.2,14.77 21,15.46V15.46C20.5,15.73 19.91,15.57 19.63,15.09C19.36,14.61 19.5,14 20,13.72V13.73C20.6,13.39 21,12.74 21,12A2,2 0 0,0 19,10H17Z",
  "weather-rainy": "M6,14.03A1,1 0 0,1 7,15.03C7,15.58 6.55,16.03 6,16.03C3.24,16.03 1,13.79 1,11.03C1,8.27 3.24,6.03 6,6.03C7,3.68 9.3,2.03 12,2.03C15.43,2.03 18.24,4.69 18.5,8.06L19,8.03A4,4 0 0,1 23,12.03C23,14.23 21.21,16.03 19,16.03H18C17.45,16.03 17,15.58 17,15.03C17,14.47 17.45,14.03 18,14.03H19A2,2 0 0,0 21,12.03A2,2 0 0,0 19,10.03H17V9.03C17,6.27 14.76,4.03 12,4.03C9.5,4.03 7.45,5.84 7.06,8.21C6.73,8.09 6.37,8.03 6,8.03A3,3 0 0,0 3,11.03A3,3 0 0,0 6,14.03M12,14.15C12.18,14.39 12.37,14.66 12.56,14.94C13,15.56 14,17.03 14,18C14,19.11 13.1,20 12,20A2,2 0 0,1 10,18C10,17.03 11,15.56 11.44,14.94C11.63,14.66 11.82,14.4 12,14.15M12,11.03L11.5,11.59C11.5,11.59 10.65,12.55 9.79,13.81C8.93,15.06 8,16.56 8,18A4,4 0 0,0 12,22A4,4 0 0,0 16,18C16,16.56 15.07,15.06 14.21,13.81C13.35,12.55 12.5,11.59 12.5,11.59",
  "weather-snowy": "M6,14A1,1 0 0,1 7,15A1,1 0 0,1 6,16A5,5 0 0,1 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16H18A1,1 0 0,1 17,15A1,1 0 0,1 18,14H19A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11A3,3 0 0,0 6,14M7.88,18.07L10.07,17.5L8.46,15.88C8.07,15.5 8.07,14.86 8.46,14.46C8.85,14.07 9.5,14.07 9.88,14.46L11.5,16.07L12.07,13.88C12.21,13.34 12.76,13.03 13.29,13.17C13.83,13.31 14.14,13.86 14,14.4L13.41,16.59L15.6,16C16.14,15.86 16.690,16.17 16.83,16.71C16.97,17.24 16.66,17.79 16.12,17.93L13.93,18.5L15.54,20.12C15.93,20.5 15.93,21.15 15.54,21.54C15.15,21.93 14.5,21.93 14.12,21.54L12.5,19.93L11.93,22.12C11.79,22.66 11.24,22.97 10.71,22.83C10.17,22.69 9.86,22.14 10,21.6L10.59,19.41L8.4,20C7.86,20.14 7.31,19.83 7.17,19.29C7.03,18.76 7.34,18.21 7.88,18.07Z",
  "weather-snowy-rainy": "M18.5,18.67C18.5,19.96 17.5,21 16.25,21C15,21 14,19.96 14,18.67C14,17.12 16.25,14.5 16.25,14.5C16.25,14.5 18.5,17.12 18.5,18.67M4,17.36C3.86,16.82 4.18,16.25 4.73,16.11L7,15.5L5.33,13.86C4.93,13.46 4.93,12.81 5.33,12.4C5.73,12 6.4,12 6.79,12.4L8.45,14.05L9.04,11.8C9.18,11.24 9.75,10.92 10.29,11.07C10.85,11.21 11.17,11.78 11,12.33L10.42,14.58L12.67,14C13.22,13.83 13.79,14.15 13.93,14.71C14.08,15.25 13.76,15.82 13.2,15.96L10.95,16.55L12.6,18.21C13,18.6 13,19.27 12.6,19.67C12.2,20.07 11.54,20.07 11.15,19.67L9.5,18L8.89,20.27C8.75,20.83 8.18,21.14 7.64,21C7.08,20.86 6.77,20.29 6.91,19.74L7.5,17.5L5.26,18.09C4.71,18.23 4.14,17.92 4,17.36M1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16A1,1 0 0,1 18,15A1,1 0 0,1 19,14A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11C3,11.85 3.35,12.61 3.91,13.16C4.27,13.55 4.26,14.16 3.88,14.54C3.5,14.93 2.85,14.93 2.47,14.54C1.56,13.63 1,12.38 1,11Z",
  "weather-sunny": "M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,2L14.39,5.42C13.65,5.15 12.84,5 12,5C11.16,5 10.35,5.15 9.61,5.42L12,2M3.34,7L7.5,6.65C6.9,7.16 6.36,7.78 5.94,8.5C5.5,9.24 5.25,10 5.11,10.79L3.34,7M3.36,17L5.12,13.23C5.26,14 5.53,14.78 5.95,15.5C6.37,16.24 6.91,16.86 7.5,17.37L3.36,17M20.65,7L18.88,10.79C18.74,10 18.47,9.23 18.05,8.5C17.63,7.78 17.1,7.15 16.5,6.64L20.65,7M20.64,17L16.5,17.36C17.09,16.85 17.62,16.22 18.04,15.5C18.46,14.77 18.73,14 18.87,13.21L20.64,17M12,22L9.59,18.56C10.33,18.83 11.14,19 12,19C12.82,19 13.63,18.83 14.37,18.56L12,22Z",
  "weather-windy": "M4,10A1,1 0 0,1 3,9A1,1 0 0,1 4,8H12A2,2 0 0,0 14,6A2,2 0 0,0 12,4C11.45,4 10.95,4.22 10.59,4.59C10.2,5 9.56,5 9.17,4.59C8.78,4.2 8.78,3.56 9.17,3.17C9.9,2.45 10.9,2 12,2A4,4 0 0,1 16,6A4,4 0 0,1 12,10H4M19,12A1,1 0 0,0 20,11A1,1 0 0,0 19,10C18.72,10 18.47,10.11 18.29,10.29C17.9,10.68 17.27,10.68 16.88,10.29C16.5,9.9 16.5,9.27 16.88,8.88C17.42,8.34 18.17,8 19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14H5A1,1 0 0,1 4,13A1,1 0 0,1 5,12H19M18,18H4A1,1 0 0,1 3,17A1,1 0 0,1 4,16H18A3,3 0 0,1 21,19A3,3 0 0,1 18,22C17.17,22 16.42,21.66 15.88,21.12C15.5,20.73 15.5,20.1 15.88,19.71C16.27,19.32 16.9,19.32 17.29,19.71C17.47,19.89 17.72,20 18,20A1,1 0 0,0 19,19A1,1 0 0,0 18,18Z",
  "weather-windy-variant": "M6,6L6.69,6.06C7.32,3.72 9.46,2 12,2A5.5,5.5 0 0,1 17.5,7.5L17.42,8.45C17.88,8.16 18.42,8 19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14H6A4,4 0 0,1 2,10A4,4 0 0,1 6,6M6,8A2,2 0 0,0 4,10A2,2 0 0,0 6,12H19A1,1 0 0,0 20,11A1,1 0 0,0 19,10H15.5V7.5A3.5,3.5 0 0,0 12,4A3.5,3.5 0 0,0 8.5,7.5V8H6M18,18H4A1,1 0 0,1 3,17A1,1 0 0,1 4,16H18A3,3 0 0,1 21,19A3,3 0 0,1 18,22C17.17,22 16.42,21.66 15.88,21.12C15.5,20.73 15.5,20.1 15.88,19.71C16.27,19.32 16.9,19.32 17.29,19.71C17.47,19.89 17.72,20 18,20A1,1 0 0,0 19,19A1,1 0 0,0 18,18Z",
};
// Pictogram bij een ruimte, op naam (Nederlands of Engels).
const ruimteIcoon = (naam) =>
  /slaap|bed/i.test(naam) ? "mdi:bed-outline"
  : /keuken|kitchen/i.test(naam) ? "mdi:countertop-outline"
  : /woon|living|lounge|zit/i.test(naam) ? "mdi:sofa-outline"
  : /kantoor|werk|office|studeer/i.test(naam) ? "mdi:desk"
  : "mdi:home-outline";
const icoon = (naam, klasse = "") =>
  `<svg class="mdi ${klasse}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MDI[String(naam).replace(/^mdi:/, "")] || MDI["alert-circle-outline"]}"/></svg>`;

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

const PIJLEN = (op, neer, links, rechts, ok) => ({
  op: [op, "mdi:chevron-up", "Omhoog"],
  neer: [neer, "mdi:chevron-down", "Omlaag"],
  links: [links, "mdi:chevron-left", "Links"],
  rechts: [rechts, "mdi:chevron-right", "Rechts"],
  ok: [ok, "", "OK"],
});
// Integraties waarvan het mediaplaatje niet getoond wordt.
const GEEN_HOES = new Set(["lghorizon"]);
// Integraties zonder geschiedenisknop: de Ziggo Mediabox staat in
// configuration.yaml uitgesloten van de recorder, de geschiedenis is leeg.
const GEEN_GESCHIEDENIS = new Set(["lghorizon"]);

const AFSTAND_TOETSEN = {
  // Android TV Remote (Google TV Streamer).
  androidtv_remote: {
    ...PIJLEN("DPAD_UP", "DPAD_DOWN", "DPAD_LEFT", "DPAD_RIGHT", "DPAD_CENTER"),
    aan: ["POWER", "mdi:power", "Aan/uit"],
    terug: ["BACK", "mdi:arrow-left", "Terug"],
    home: ["HOME", "mdi:home-outline", "Home"],
    zachter: ["VOLUME_DOWN", "mdi:volume-minus", "Zachter"],
    dempen: ["MUTE", "mdi:volume-off", "Dempen"],
    harder: ["VOLUME_UP", "mdi:volume-plus", "Harder"],
    afspelen: ["MEDIA_PLAY_PAUSE", "mdi:play", "Afspelen/pauze"],
    boven: ["aan", "terug", "home"],
    onder: ["zachter", "dempen", "harder", "afspelen"],
  },
  // LG Horizon (Ziggo Mediabox); het volume loopt via de soundbar.
  lghorizon: {
    ...PIJLEN("ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"),
    aan: ["Power", "mdi:power", "Aan/uit"],
    terug: ["Escape", "mdi:arrow-left", "Terug"],
    home: ["MediaTopMenu", "mdi:home-outline", "Menu"],
    gids: ["Guide", "mdi:format-list-bulleted", "Tv-gids"],
    zenderNeer: ["ChannelDown", "mdi:minus", "Vorige zender"],
    zenderOp: ["ChannelUp", "mdi:plus", "Volgende zender"],
    afspelen: ["MediaPlayPause", "mdi:play-pause", "Afspelen/pauze"],
    boven: ["aan", "terug", "home", "gids"],
    onder: ["zenderNeer", "afspelen", "zenderOp"],
  },
};

// Wat er al geladen is, voor de volgende keer dat het paneel opent: HA maakt
// het paneel bij elk bezoek opnieuw aan. Zo staat alles er meteen en wordt
// alleen ververst wat verouderd is.
const GEHEUGEN = {};
const BEWAARD = ["_data", "_energie", "_ventHistorie", "_voorspelling"];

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
    // Kamers waarvan de losse lampen zichtbaar zijn.
    this._uitgeklapt = new Set();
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
    for (const veld of BEWAARD) if (GEHEUGEN[veld] !== undefined) this[veld] = GEHEUGEN[veld];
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
    root.addEventListener("pointermove", (ev) => this._tip(ev));
    root.addEventListener("pointerdown", (ev) => this._tip(ev));
    root.addEventListener("pointerout", (ev) => {
      const vak = ev.target.closest?.(".tipvak");
      if (vak && ev.relatedTarget?.closest?.(".tipvak") !== vak) this._tip(null);
    });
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

  _laad() {
    this._laadt ??= this._laadNu().finally(() => (this._laadt = null));
    return this._laadt;
  }

  async _laadNu() {
    if (!this._hass) return;
    if (this._hass.connected === false) {
      this._herladen = true;
      return;
    }
    try {
      const data = await this._hass.callWS({ type: "woning/data" });
      const weerAnders = data.entiteiten?.weer !== this._data?.entiteiten?.weer;
      if (JSON.stringify(data) !== JSON.stringify(this._data)) this._data = data;
      // Ook opnieuw na terugkeer naar het paneel (de vorige stopte bij het verlaten).
      if (weerAnders || !this._voorspellingStop) this._startVoorspelling();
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
    await this._laadTab();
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
    if (!taken.length) return Promise.resolve();
    return Promise.all(taken).then(() => this._achtergrondRender());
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
      // Ook de leden van lampgroepen: een onbereikbaar lid verandert de groep niet.
      const leden = [...(this._data?.lampen || []), ...INDELING.flatMap((v) => v.kamers)].flatMap((id) => {
        const lijst = this._st(id)?.attributes?.entity_id;
        return Array.isArray(lijst) ? lijst : [];
      });
      this._ids = [...Object.values(this._data?.entiteiten || {}), ...(this._data?.lampen || []), ...INDELING.flatMap((v) => v.kamers), ...leden, ...(this._data?.media || []), ...(this._data?.media_cast || [])];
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
      case "lampen-samen": {
        // Verdieping: iets aan -> alles uit, anders alles aan.
        const ids = waarde.split(",");
        const aan = ids.some((id) => this._lampAan(id));
        this._diensten([["light", aan ? "turn_off" : "turn_on", { entity_id: ids }]], waarde);
        break;
      }
      case "scene":
        this._diensten([["scene", "turn_on", { entity_id: waarde }]], waarde);
        break;
      case "uitklappen":
        if (this._uitgeklapt.has(waarde)) this._uitgeklapt.delete(waarde);
        else this._uitgeklapt.add(waarde);
        this._render();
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
      case "afstand-open": {
        const sleutel = `afstand:${waarde}`;
        if (this._uitgeklapt.has(sleutel)) this._uitgeklapt.delete(sleutel);
        else this._uitgeklapt.add(sleutel);
        this._render();
        break;
      }
      case "afstand-knop":
        this._afstandKnop(waarde, { command: doel.dataset.commando });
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
      this._diensten([["light", "turn_on", { entity_id: el.dataset.lamp.split(","), brightness_pct: Number(el.value) }]], el.dataset.lamp);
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

  // Een onbereikbare lamp (schakelaar uit, dus geen stroom) telt als uit. Een
  // Hue-groep onthoudt de laatste stand van onbereikbare lampen; tel daarom
  // alleen de bereikbare leden mee.
  _lampAan(id) {
    const st = this._st(id);
    if (st?.state !== "on") return false;
    const leden = st.attributes?.entity_id;
    if (!Array.isArray(leden)) return true;
    const bekend = leden.map((lid) => this._st(lid)).filter(Boolean);
    return !bekend.length || bekend.some((lid) => lid.state === "on");
  }

  _schakelLamp(id) {
    const st = this._st(id);
    if (!st || st.state === "unavailable" || st.state === "unknown") return;
    this._diensten([["light", this._lampAan(id) ? "turn_off" : "turn_on", { entity_id: id }]], id);
  }

  _allesUit() {
    const aan = INDELING.flatMap((v) => v.kamers).filter((id) => this._lampAan(id));
    if (aan.length) this._diensten([["light", "turn_off", { entity_id: aan }]], "alles-uit");
  }

  // -- render ---------------------------------------------------------------

  _bewaar() {
    for (const veld of BEWAARD) GEHEUGEN[veld] = this[veld];
  }

  _render() {
    this._bewaar();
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
          ${weer ? `${icoon(weerIcoon, "weer-icoon")}` : ""}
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
      const [naam, dagIcoon] = WEER[d.condition] || [d.condition || "", "mdi:weather-cloudy"];
      const dag = i === 0 && middernacht(Date.parse(d.datetime)) === middernacht() ? "vandaag" : this._tijd(d.datetime, { weekday: "short" });
      return `<div class="vs-dag" title="${esc(naam)}">
        <div class="label">${esc(dag)}</div>
        ${icoon(dagIcoon)}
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
    const delen = stukken.map((s) => `<rect x="${xt(s.van).toFixed(1)}" y="${m.t}" width="${Math.max(0.5, xt(s.tot) - xt(s.van)).toFixed(1)}" height="${H - m.t - m.b}" style="fill:${STAND_KLEUR[s.stand]}"/>`);
    delen.push(this._tijdas(W, H, m, h.van, nu, xt));
    const totaal = {};
    for (const s of stukken) totaal[s.stand] = (totaal[s.stand] || 0) + (s.tot - s.van);
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventilatiestand afgelopen 24 uur">${delen.join("")}</svg>`;
    const tip = this._tipVak("ventilatie", W, svg, (x) => {
      const tt = h.van + ((x - m.l) / (W - m.l - m.r)) * (nu - h.van);
      const s = stukken.find((d) => d.van <= tt && tt < d.tot);
      if (!s) return null;
      return {
        html: `<div class="kopregel"><i style="background:${STAND_KLEUR[s.stand]}"></i>${STANDEN.find(([id]) => id === s.stand)[1]}</div>
          <div>${esc(this._tijd(s.van))} – ${s.tot >= nu ? "nu" : esc(this._tijd(s.tot))}</div>
          <div>Duur: ${uren(s.tot - s.van)}${s.van <= h.van ? " (of langer)" : ""}</div>`,
        boven: H - m.b + 4,
      };
    });
    return `<div class="grafiek">${tip}</div>
      <div class="legenda">${STANDEN.map(([id, naam]) => `<span><i style="background:${STAND_KLEUR[id]}"></i>${naam} ${uren(totaal[id] || 0)}</span>`).join("")}</div>`;
  }

  // Grafiek met tooltip: `vind(x)` geeft voor een x in svg-eenheden
  // { html, boven, lijn?, punten?, vlak? } terug, of null voor geen tooltip.
  _tipVak(sleutel, W, svg, vind) {
    (this._tips ??= new Map()).set(sleutel, vind);
    return `<div class="tipvak" data-tip="${sleutel}" data-w="${W}">${svg}</div>`;
  }

  _tip(ev) {
    const vak = ev?.target?.closest?.(".tipvak");
    for (const oud of this.shadowRoot.querySelectorAll(".tip, .tip-lijn, .tip-punt, .tip-vlak")) {
      if (!vak || oud.parentNode !== vak) oud.remove();
    }
    if (!vak) return;
    const vind = this._tips?.get(vak.dataset.tip);
    const svg = vak.querySelector("svg");
    if (!vind || !svg) return;
    const rect = svg.getBoundingClientRect();
    const schaal = rect.width / Number(vak.dataset.w);
    const uit = vind((ev.clientX - rect.left) / schaal);
    vak.querySelectorAll(".tip-lijn, .tip-punt, .tip-vlak").forEach((e) => e.remove());
    if (!uit) {
      vak.querySelector(".tip")?.remove();
      return;
    }
    const maak = (klasse, css) => {
      const el = document.createElement("div");
      el.className = klasse;
      el.style.cssText = css;
      return el;
    };
    if (uit.vlak) {
      vak.prepend(maak("tip-vlak", `left:${uit.vlak.x1 * schaal}px;width:${(uit.vlak.x2 - uit.vlak.x1) * schaal}px;top:${uit.vlak.boven * schaal}px;height:${(uit.vlak.onder - uit.vlak.boven) * schaal}px`));
    }
    if (uit.lijn) {
      vak.appendChild(maak("tip-lijn", `left:${uit.lijn.x * schaal}px;top:${uit.lijn.boven * schaal}px;height:${(uit.lijn.onder - uit.lijn.boven) * schaal}px`));
      for (const p of uit.punten || []) {
        vak.appendChild(maak("tip-punt", `left:${uit.lijn.x * schaal}px;top:${p.y * schaal}px;background:${p.kleur}`));
      }
    }
    let tip = vak.querySelector(".tip");
    if (!tip) {
      tip = maak("tip", "");
      vak.appendChild(tip);
    }
    tip.innerHTML = uit.html;
    // Naast de muis, binnen de breedte van de grafiek.
    const px = ev.clientX - vak.getBoundingClientRect().left;
    const breed = tip.offsetWidth;
    tip.style.left = `${px + 14 + breed > vak.clientWidth ? Math.max(0, px - 14 - breed) : px + 14}px`;
    tip.style.top = `${(uit.boven ?? 0) * schaal}px`;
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
    const kamers = INDELING.flatMap((v) => v.kamers).filter((id) => this._st(id));
    if (!kamers.length) return `<section class="kaart">Geen van de lichtgroepen van de indeling gevonden.</section>`;
    const lampen = kamers.flatMap((id) => this._leden(id));
    const aan = lampen.filter((id) => this._lampAan(id));
    return `
      <section class="kaart">
        <div class="rij">
          <div><div class="label">Verlichting</div><div class="groot">${aan.length} <small>van ${lampen.length} lampen aan</small></div></div>
          <button class="knop licht" data-actie="alles-uit" ${!aan.length || this._bezig.has("alles-uit") ? "disabled" : ""}>Alles uit</button>
        </div>
      </section>
      <div class="verdiepingen">${INDELING.map((v) => this._verdieping(v)).join("")}</div>`;
  }

  // Lampen van een lichtgroep; een losse lamp is zijn eigen enige lid.
  _leden(id) {
    const lijst = this._st(id)?.attributes?.entity_id;
    return Array.isArray(lijst) ? lijst.filter((lid) => this._st(lid)) : [id];
  }

  // Hue-scènes van een kamer of zone, op naam gesorteerd en zonder dubbele namen.
  _scenes(id) {
    const groep = this._st(id)?.attributes?.friendly_name;
    if (!groep) return [];
    const gezien = new Set();
    return Object.values(this._hass?.states || {})
      .filter((st) => st.entity_id.startsWith("scene.") && st.attributes?.group_name === groep && st.state !== "unavailable")
      .map((st) => ({ id: st.entity_id, naam: st.attributes.name || st.attributes.friendly_name }))
      .sort((x, y) => x.naam.localeCompare(y.naam, "nl"))
      .filter((sc) => !gezien.has(sc.naam) && gezien.add(sc.naam));
  }

  _helderheid(id) {
    const b = getal(this._st(id)?.attributes?.brightness);
    return this._lampAan(id) && b !== null ? Math.max(1, Math.round((b / 255) * 100)) : null;
  }

  _dimbaar(id) {
    return (this._st(id)?.attributes?.supported_color_modes || []).some((m) => m !== "onoff");
  }

  // Dimmer: ook als het licht uit is; schuiven zet het aan op die stand.
  _dimmer(ids, naam, pct) {
    const sleutel = ids.join(",");
    return `<input type="range" class="${pct === null ? "uit" : ""}" min="1" max="100" step="1" value="${pct ?? 100}" data-veld="helderheid" data-lamp="${esc(sleutel)}" aria-label="Helderheid ${esc(naam)}" ${this._bezig.has(sleutel) ? "disabled" : ""}>`;
  }

  _sceneKnoppen(id) {
    const scenes = this._scenes(id);
    if (!scenes.length) return "";
    return `<div class="scenes">${scenes
      .map((sc) => `<button class="scene" data-actie="scene" data-waarde="${esc(sc.id)}" ${this._bezig.has(sc.id) ? "disabled" : ""}>${esc(sc.naam)}</button>`)
      .join("")}</div>`;
  }

  _verdieping(v) {
    const kamers = v.kamers.filter((id) => this._st(id));
    if (!kamers.length) return "";
    const aan = kamers.filter((id) => this._lampAan(id));
    // Dimmen: de kamers die aan zijn; staat alles uit, dan allemaal.
    const dimKamers = (aan.length ? aan : kamers).filter((id) => this._dimbaar(id));
    const pcts = aan.map((id) => this._helderheid(id)).filter((p) => p !== null);
    const pct = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
    const sleutel = kamers.join(",");
    return `<section class="kaart verdieping">
      <div class="lamp-kop">
        <div class="lamp-tekst groei"><span class="verdieping-naam">${esc(v.naam)}</span><span class="sub">${aan.length ? `${aan.length} van ${kamers.length} kamers aan` : "alles uit"}</span></div>
        <button class="schakelaar ${aan.length ? "aan" : ""}" role="switch" aria-checked="${aan.length > 0}" aria-label="${esc(v.naam)}" data-actie="lampen-samen" data-waarde="${esc(sleutel)}" ${this._bezig.has(sleutel) ? "disabled" : ""}><span></span></button>
      </div>
      ${dimKamers.length ? this._dimmer(dimKamers, v.naam, pct) : ""}
      ${v.zone && this._st(v.zone) ? this._sceneKnoppen(v.zone) : ""}
      ${kamers.map((id) => this._kamer(id)).join("")}
    </section>`;
  }

  _kamer(id) {
    const st = this._st(id);
    const naam = st.attributes?.friendly_name || id;
    const weg = st.state === "unavailable" || st.state === "unknown";
    const aan = this._lampAan(id);
    const pct = this._helderheid(id);
    const leden = this._leden(id);
    const open = this._uitgeklapt.has(id);
    const status = weg ? "niet bereikbaar" : aan ? (pct === null ? "aan" : `aan · <span id="pct-${esc(id)}">${pct}%</span>`) : "uit";
    const kleur = aan ? lampKleur(st.attributes || {}) : "var(--wo-rand)";
    return `<div class="kamer ${aan ? "aan" : ""}" style="--lampkleur:${kleur}">
      <div class="lamp-kop">
        <div class="lamp-tekst groei">
          <span class="lamp-naam">${esc(naam)}</span>
          <span class="sub">${status} · <button class="uitklap" data-actie="uitklappen" data-waarde="${esc(id)}" aria-expanded="${open}">${leden.length} ${leden.length === 1 ? "lamp" : "lampen"} ${open ? "▴" : "▾"}</button></span>
        </div>
        <button class="schakelaar ${aan ? "aan" : ""}" role="switch" aria-checked="${aan}" aria-label="${esc(naam)}" data-actie="lamp" data-waarde="${esc(id)}" ${weg || this._bezig.has(id) ? "disabled" : ""}><span></span></button>
      </div>
      ${!weg && this._dimbaar(id) ? this._dimmer([id], naam, pct) : ""}
      ${this._sceneKnoppen(id)}
      ${open ? `<div class="losse-lampen">${leden.map((lid) => this._losseLamp(lid)).join("")}</div>` : ""}
    </div>`;
  }

  _losseLamp(id) {
    const st = this._st(id);
    const naam = st?.attributes?.friendly_name || id;
    const weg = !st || st.state === "unavailable" || st.state === "unknown";
    const aan = this._lampAan(id);
    const pct = this._helderheid(id);
    const status = weg ? "uit · niet bereikbaar" : aan ? (pct === null ? "aan" : `aan · <span id="pct-${esc(id)}">${pct}%</span>`) : "uit";
    return `<div class="losse-lamp">
      <div class="lamp-kop">
        <div class="lamp-tekst groei"><span class="lamp-naam klein">${esc(naam)}</span><span class="sub">${status}</span></div>
        <button class="schakelaar klein ${aan ? "aan" : ""}" role="switch" aria-checked="${aan}" aria-label="${esc(naam)}" data-actie="lamp" data-waarde="${esc(id)}" ${weg || this._bezig.has(id) ? "disabled" : ""}><span></span></button>
      </div>
      ${!weg && this._dimbaar(id) ? this._dimmer([id], naam, pct) : ""}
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
    const groepen = this._mediaGroepen(spelers).map((g) =>
      g.ruimte
        ? `<section class="media-groep">
            <div class="groep-kop">${icoon(ruimteIcoon(g.ruimte.naam))}${esc(g.ruimte.naam)}</div>
            <div class="groep-leden">${g.leden.map((id) => this._speler(id)).join("")}</div>
          </section>`
        : this._speler(g.leden[0]),
    );
    return `<section class="spelers">${groepen.join("")}</section>`;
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

  _speler(id) {
    const st = this._st(id);
    const a = st.attributes || {};
    const f = a.supported_features || 0;
    const naam = a.friendly_name || id;
    const weg = st.state === "unavailable" || st.state === "unknown";
    const aan = MEDIA_AAN.has(st.state);
    const bezig = this._bezig.has(id) ? "disabled" : "";
    const tv = a.device_class === "tv";
    const apparaatIcoon = tv || a.device_class === "receiver" ? "mdi:television" : /soundbar/i.test(`${naam} ${id}`) ? "mdi:soundbar" : "mdi:speaker";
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
      `<button class="rond" data-actie="${actie}" data-waarde="${esc(doel)}" aria-label="${label}" ${this._bezig.has(doel) ? "disabled" : ""}>${icoon(icon)}</button>`;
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
    // LG Horizon geeft het plaatje elke paar seconden een nieuw adres
    // (&random=…), waardoor het steeds opnieuw geladen wordt: overslaan.
    const zonderHoes = !viaCast && GEEN_HOES.has(this._hass.entities?.[id]?.platform);
    const plaatje = (aan || viaCast) && media.entity_picture && !zonderHoes
      ? `<span class="hoes" style="background-image:url('${esc(media.entity_picture)}')"></span>`
      : `<span class="media-icoon ${aan || viaCast ? "aan" : ""}">${icoon(apparaatIcoon)}</span>`;
    const kanAan = f & MF.TURN_ON, kanUit = f & MF.TURN_OFF;
    const afstand = weg ? null : this._afstandVoor(id);
    const afstandOpen = this._uitgeklapt.has(`afstand:${id}`);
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
        </span>
        ${afstand ? `<button class="rond klein ${afstandOpen ? "actief" : ""}" data-actie="afstand-open" data-waarde="${esc(id)}" aria-label="Afstandsbediening ${esc(naam)}" aria-expanded="${afstandOpen}" title="Afstandsbediening">${icoon("mdi:remote")}</button>` : ""}
        ${GEEN_GESCHIEDENIS.has(this._hass.entities?.[id]?.platform) ? "" : `<button class="rond klein" data-actie="media-geschiedenis" data-waarde="${esc(id)}" aria-label="Geschiedenis ${esc(naam)}" title="Geschiedenis">${icoon("mdi:history")}</button>`}
        ${aanUit}
      </div>
      ${afstand && afstandOpen
        // De afstandsbediening heeft eigen afspeel- en volumeknoppen.
        ? `${bronKeuze}${this._afstandsbediening(afstand, naam)}`
        : `${bediening.length ? `<div class="bediening">${bediening.join("")}</div>` : ""}${volumeRij}${bronKeuze}`}
    </div>`;
  }

  // Afstandsbediening bij een speler: de remote-entiteit van hetzelfde
  // apparaat, alleen van integraties waarvan de toetsnamen bekend zijn.
  _afstandVoor(id) {
    const apparaat = this._hass?.entities?.[id]?.device_id;
    if (!apparaat) return null;
    return Object.values(this._hass.entities).find(
      (e) => e.device_id === apparaat && e.entity_id.startsWith("remote.") && AFSTAND_TOETSEN[e.platform],
    )?.entity_id || null;
  }

  // Knoppen meteen doorsturen, zonder de knoppen tussendoor uit te schakelen:
  // snel achter elkaar drukken moet kunnen.
  async _afstandKnop(remote, opdracht) {
    try {
      await this._hass.callService("remote", "send_command", { entity_id: remote, command: opdracht.command });
    } catch (err) {
      this._melding(foutTekst(err));
    }
  }

  _afstandsbediening(remote, naam) {
    const toetsen = AFSTAND_TOETSEN[this._hass.entities[remote]?.platform];
    const k = (rol, klasse = "") => {
      const [commando, icon, label] = toetsen[rol];
      return `<button class="rond ${klasse}" data-actie="afstand-knop" data-waarde="${esc(remote)}" data-commando="${commando}" aria-label="${label}" title="${label}">${icoon(icon)}</button>`;
    };
    const d = (rol, klasse) => {
      const [commando, icon, label] = toetsen[rol];
      return `<button class="${klasse}" data-actie="afstand-knop" data-waarde="${esc(remote)}" data-commando="${commando}" aria-label="${label}">${rol === "ok" ? "OK" : icoon(icon)}</button>`;
    };
    const rij = (rollen) => `<div class="afstand-rij">${rollen.map((rol) => k(rol, rol === "aan" ? "aanuit" : "")).join("")}</div>`;
    return `<div class="afstand" role="group" aria-label="Afstandsbediening ${esc(naam)}">
      ${rij(toetsen.boven)}
      <div class="dpad">
        ${d("op", "dpad-knop boven")}${d("links", "dpad-knop links")}${d("ok", "dpad-ok")}${d("rechts", "dpad-knop rechts")}${d("neer", "dpad-knop onder")}
      </div>
      ${rij(toetsen.onder)}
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
        <button class="rond" data-actie="geschiedenis-sluit" aria-label="Sluiten">${icoon("mdi:close")}</button>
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
    const tijdlijn = stukken.map((s) => `<rect x="${xt(s.van).toFixed(1)}" y="${m.t}" width="${Math.max(0.5, xt(s.tot) - xt(s.van)).toFixed(1)}" height="${H - m.t - m.b}" style="fill:${MEDIA_KLEUR[s.s] || MEDIA_KLEUR.off}"/>`);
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
      const svg = `<svg width="${W}" height="${VH}" viewBox="0 0 ${W} ${VH}" role="img" aria-label="Volume">${delen.join("")}</svg>`;
      const tip = this._tipVak("volume", W, svg, (x) => {
        if (x < vm.l || x > W - vm.r) return null;
        const t = van + ((x - vm.l) / (W - vm.l - vm.r)) * (tot - van);
        const s = sessies.find((d) => d.van <= t && t < d.tot);
        if (!s) return null;
        let p = null;
        for (const q of volumes) {
          if (q.t > t) break;
          if (q.t >= s.van - 1) p = q;
        }
        if (!p) return null;
        const v = p.a.is_volume_muted ? 0 : getal(p.a.volume_level);
        return {
          html: `<div class="kopregel">${esc(this._dagTijd(t))}</div>
            <div class="waarde"><i style="background:var(--wo-groen)"></i>volume<b>${p.a.is_volume_muted ? "gedempt" : `${Math.round(v * 100)}%`}</b></div>`,
          lijn: { x, boven: vm.t, onder: VH - vm.b },
          punten: [{ y: vy(v), kleur: "var(--wo-groen)" }],
          boven: vm.t,
        };
      });
      volumeGrafiek = `<h3>Volume</h3><div class="grafiek">${tip}</div>`;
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
      <div class="grafiek">${this._tipVak("toestand", W, `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Toestand">${tijdlijn.join("")}</svg>`, (x) => {
        const t = van + ((x - m.l) / (W - m.l - m.r)) * (tot - van);
        const s = stukken.find((d) => d.van <= t && t < d.tot);
        if (!s) return null;
        return {
          html: `<div class="kopregel"><i style="background:${MEDIA_KLEUR[s.s] || MEDIA_KLEUR.off}"></i>${esc(MEDIA_STATUS[s.s] || s.s)}</div>
            <div>${esc(this._dagTijd(s.van))} – ${s.tot >= tot ? "nu" : esc(this._dagTijd(s.tot))}</div>
            <div>Duur: ${uren(s.tot - s.van)}${s.van <= van ? " (of langer)" : ""}</div>`,
          boven: H - m.b + 4,
        };
      })}</div>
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
  .mdi { width: 24px; height: 24px; fill: currentColor; display: block; }
  .weer-icoon { width: 44px; height: 44px; color: var(--wo-zon); flex: none; }
  .nu-binnen { text-align: right; }
  .nu-binnen .label { justify-content: flex-end; }
  .voorspelling { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--wo-rand); text-align: center; }
  .vs-dag .label { justify-content: center; }
  .vs-dag .mdi { width: 22px; height: 22px; color: var(--secondary-text-color); margin: 2px 0; }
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

  .verdiepingen { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 12px; align-items: start; }
  .verdieping-naam { font-size: 17px; font-weight: 500; }
  .groei { flex: 1; min-width: 0; padding: 4px; }
  .kamer { border-top: 1px solid var(--wo-rand); margin-top: 12px; padding-top: 10px; }
  .kamer.aan .lamp-naam { color: var(--primary-text-color); }
  .scenes { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 4px 2px; }
  .scene {
    font: inherit; font-size: 13px; padding: 6px 12px; min-height: 32px; border-radius: 16px; cursor: pointer;
    background: none; color: var(--primary-text-color); border: 1px solid var(--wo-rand); -webkit-tap-highlight-color: transparent;
  }
  .scene:disabled { opacity: .5; }
  .uitklap { font: inherit; font-size: inherit; color: inherit; background: none; border: none; padding: 0; cursor: pointer; text-decoration: underline; }
  .losse-lampen { margin: 8px 0 0 12px; padding-left: 10px; border-left: 2px solid var(--wo-rand); }
  .losse-lamp + .losse-lamp { margin-top: 6px; }
  .lamp-naam.klein { font-size: 14px; font-weight: 400; }
  .schakelaar.klein { transform: scale(.85); transform-origin: right center; }
  input[type="range"].uit { accent-color: var(--wo-rand); opacity: .8; }
  .lampen { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .lamp { background: var(--wo-kaart); border: 1px solid var(--wo-rand); border-radius: var(--ha-card-border-radius, 12px); padding: 10px 12px 10px 10px; }
  .lamp.aan { border-color: color-mix(in srgb, var(--lampkleur) 55%, var(--wo-rand)); }
  .lamp-kop { display: flex; align-items: center; gap: 8px; }
  .lamp-knop { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; background: none; border: none; padding: 4px; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .lamp-knop:disabled { cursor: default; opacity: .6; }
  .peer { width: 36px; height: 36px; flex: none; padding: 6px; border-radius: 50%; fill: var(--secondary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent); }
  .peer .voet { opacity: .6; }
  .lamp.aan .peer { fill: var(--lampkleur); background: color-mix(in srgb, var(--lampkleur) 22%, transparent); }
  /* Kolom expliciet begrensd: anders rekent Safari de kolom uit op de
     volle breedte van de titel en schuift de tekst over de knoppen. */
  .lamp-tekst { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .lamp-naam { font-size: 15px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .lamp-tekst .sub { margin: 0; overflow-wrap: anywhere; }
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
  .groep-kop .mdi { width: 18px; height: 18px; }
  .groep-leden { display: grid; gap: 14px; position: relative; }
  /* Verbindingslijn tussen de apparaten in één ruimte. */
  .groep-leden > .speler { position: relative; }
  .groep-leden > .speler + .speler::before { content: ""; position: absolute; left: 33px; top: -15px; height: 14px; border-left: 2px solid var(--wo-groen); }
  .rond.klein { width: 36px; height: 36px; flex: none; color: var(--secondary-text-color); }
  .rond.klein .mdi { width: 20px; height: 20px; }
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
  .speler .lamp-tekst { flex: 1 1 0; }
  @media (max-width: 400px) { .hoes { width: 44px; height: 44px; } }
  .media-titel { display: block; font-size: 13px; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bediening { display: flex; justify-content: center; gap: 16px; margin-top: 10px; }
  .rond { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--wo-rand); background: none; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; -webkit-tap-highlight-color: transparent; }
  .rond:disabled { opacity: .5; cursor: default; }
  .volume { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .rond.klein.actief { color: var(--primary-color); border-color: var(--primary-color); }
  .afstand { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--wo-rand); }
  .afstand-rij { display: flex; justify-content: center; gap: 16px; }
  .afstand .rond:active, .dpad button:active { background: color-mix(in srgb, var(--primary-color) 18%, transparent); }
  .afstand .aanuit { color: var(--error-color, #db4437); }
  .dpad {
    position: relative; width: 176px; height: 176px; border-radius: 50%;
    background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
    border: 1px solid var(--wo-rand);
  }
  .dpad button { position: absolute; border: none; background: none; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; border-radius: 50%; -webkit-tap-highlight-color: transparent; }
  .dpad-knop { width: 52px; height: 52px; }
  .dpad-knop .mdi { width: 30px; height: 30px; }
  .dpad-knop.boven { top: 4px; left: 62px; }
  .dpad-knop.onder { bottom: 4px; left: 62px; }
  .dpad-knop.links { left: 4px; top: 62px; }
  .dpad-knop.rechts { right: 4px; top: 62px; }
  .dpad-ok {
    left: 50px; top: 50px; width: 76px; height: 76px; font: 600 15px/1 inherit;
    background: var(--wo-kaart) !important; border: 1px solid var(--wo-rand) !important;
  }

  .volume input[type="range"] { flex: 1; margin: 0; accent-color: var(--wo-groen); }
  .vol-pct { min-width: 38px; text-align: right; }
  .bron { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .bron select { flex: 1; min-height: 36px; border-radius: 8px; border: 1px solid var(--wo-rand); background: var(--wo-kaart); color: var(--primary-text-color); font: inherit; padding: 0 8px; }
  input[type="range"] { width: 100%; margin: 10px 0 2px; accent-color: var(--lampkleur, var(--wo-groen)); height: 28px; }

  .grafiek { width: 100%; overflow: hidden; }
  .grafiek:has(.tipvak) { overflow: visible; }
  .tipvak { position: relative; overflow-x: clip; overflow-y: visible; touch-action: pan-y; }
  .tipvak svg { position: relative; }
  .tip {
    position: absolute; z-index: 2; pointer-events: none; white-space: nowrap;
    background: var(--wo-kaart); color: var(--primary-text-color);
    border: 1px solid var(--wo-rand); border-radius: 8px; padding: 6px 10px;
    font-size: 12px; line-height: 1.5; box-shadow: 0 2px 8px rgba(0,0,0,.25);
  }
  .tip .kopregel { font-weight: 500; font-size: 13px; }
  .tip i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; flex: none; }
  .tip .bron { color: var(--secondary-text-color); }
  .tip .waarde { display: flex; align-items: center; }
  .tip .waarde b { margin-left: auto; padding-left: 14px; font-weight: 500; }
  .tip-lijn { position: absolute; width: 0; border-left: 1px dashed var(--secondary-text-color); pointer-events: none; }
  .tip-punt { position: absolute; width: 8px; height: 8px; margin: -5px 0 0 -5px; border-radius: 50%; border: 1px solid var(--wo-kaart); pointer-events: none; }
  .tip-vlak { position: absolute; pointer-events: none; border-radius: 3px; background: color-mix(in srgb, var(--secondary-text-color) 18%, transparent); }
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
