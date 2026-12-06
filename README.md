# Woning

Home Assistant-integratie met een eigen zijbalkpaneel voor het hele huis, in
dezelfde stijl als de Laadplanner, Warmtepomp en Zonnepanelen. Vervangt het
Lovelace-dashboard "Dashboard" (zonder de huishoudelijke apparaten) en het
dashboard "Ventilatie".

## Paneel

- **Overzicht**:
  - weer buiten en de temperatuur binnen, met de verwachting voor vijf dagen
    en de eerstvolgende ophaaldag van het afval;
  - energie voor vandaag, deze week, maand of dit jaar: hoeveel er verbruikt
    is, waar het vandaan kwam (zon of net) en waar het naartoe ging
    (verwarming, warm water, koelen, auto, overig);
  - zonnepanelen, warmtepomp en laden, elk met een link naar het eigen paneel
    als dat geïnstalleerd is.
- **Ventilatie**: de huidige stand van de WTW (laag, midden, hoog), knoppen om
  die te wijzigen, de luchtkwaliteit en de stand over de afgelopen 24 uur.
- **Verlichting**: de lampen uit de verlichtingssectie van "Mijn woning", met
  aan/uit, helderheid en een knop om alles uit te zetten.

## Ventilatie

De stand komt uit twee relais: "midden" aan is midden, "hoog" aan is hoog,
geen van beide is laag. Bij het wisselen zet het paneel eerst het andere relais
uit, zodat ze nooit allebei aan staan. Dat is hetzelfde als de scènes
`scene.wtw_low`, `scene.wtw_medium` en `scene.wtw_hard`.

## Installeren

Kopieer `custom_components/woning` naar `config/custom_components`, herstart
Home Assistant en voeg de integratie toe via Settings → Devices & services →
Add integration → Woning. De entiteiten en lampen zijn vooraf ingevuld; in de
opties van de integratie kun je ze wijzigen of leegmaken om een onderdeel te
verbergen.

## Media

Het tabblad **Media** toont de mediaspelers uit het oude dashboard
"Media-apparaten" (de tv's en soundbars): aan/uit, wat er speelt, afspelen,
volume, dempen en bronkeuze, afhankelijk van wat het apparaat ondersteunt.
Welke spelers er staan, kies je in de opties van de integratie.

Elke speler staat in een kader met de naam van zijn ruimte (zoals ingesteld in
Home Assistant); spelers in dezelfde ruimte staan daarin onder elkaar,
verbonden met een lijn. Per speler zie je sinds
wanneer hij aan staat en hoe lang hij vandaag aan was. De knop met de klok
opent de geschiedenis van de afgelopen 24 uur of 7 dagen: een tijdlijn, het
volume, en per keer aanzetten van wanneer tot wanneer, met bron, app en wat
er speelde.

Een soundbar die ook als Chromecast in Home Assistant staat, krijgt die erbij
(optie *Chromecast-spelers*, gekoppeld op dezelfde naam): zodra er iets via
Chromecast speelt, toont de kaart app, titel en hoes en bedienen de
afspeelknoppen de Chromecast. Aan/uit, volume en bron blijven van de
soundbar zelf. Een Chromecast zonder bijbehorende speler krijgt een eigen
kaart.

## Startpagina

Home Assistant biedt een eigen paneel niet aan als startpagina. Onderaan het
overzicht staat daarom de kaart **Startpagina**: *Maak mijn startpagina* zet
Woning als startpagina voor jouw gebruiker (op al je apparaten), *Voor
iedereen* (alleen beheerders) voor alle gebruikers. Terug naar een gewoon
dashboard kan met dezelfde kaart of door in je profiel een ander dashboard te
kiezen.
