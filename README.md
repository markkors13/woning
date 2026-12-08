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
- **Instellingen**: de afvalmelding en de startpagina (zie hieronder).

De tv's, soundbars en streamers staan in een eigen paneel: de integratie
**Media** (`Projecten/Media`), met een tabblad per kamer.

## Ventilatie

De stand komt uit twee relais: "midden" aan is midden, "hoog" aan is hoog,
geen van beide is laag. Bij het wisselen zet het paneel eerst het andere relais
uit, zodat ze nooit allebei aan staan. Dat is hetzelfde als de scènes
`scene.wtw_low`, `scene.wtw_medium` en `scene.wtw_hard`.

## Afvalmelding

Een dag voor elke lediging uit de afvalkalender (Omrin) krijgen de gekozen
telefoons een pushbericht, bijvoorbeeld "Morgen wordt GFT opgehaald." Zijn er
op één dag meer soorten, dan staan ze in één bericht.

In het tabblad **Instellingen** zet je de melding aan, kies je het tijdstip
(standaard 19:00) en welke telefoons hem krijgen: alle telefoons met de
Companion-app (`notify.mobile_app_…`). *Testmelding sturen* stuurt meteen een
bericht met de eerstvolgende lediging. Wijzigen kan alleen een beheerder.

De instellingen staan in `.storage/woning.afvalmelding`; de afvalkalender is
die uit de opties van de integratie.

## Testen

```
pip install -r requirements_test.txt
pytest
```

De tests dekken de pure afvallogica (`afval.py`) en draaien zonder Home
Assistant.

## Installeren

Kopieer `custom_components/woning` naar `config/custom_components`, herstart
Home Assistant en voeg de integratie toe via Settings → Devices & services →
Add integration → Woning. De entiteiten en lampen zijn vooraf ingevuld; in de
opties van de integratie kun je ze wijzigen of leegmaken om een onderdeel te
verbergen.

## Startpagina

Home Assistant biedt een eigen paneel niet aan als startpagina. In het tabblad
**Instellingen** staat daarom de kaart **Startpagina**: *Maak mijn startpagina* zet
Woning als startpagina voor jouw gebruiker (op al je apparaten), *Voor
iedereen* (alleen beheerders) voor alle gebruikers. Terug naar een gewoon
dashboard kan met dezelfde kaart of door in je profiel een ander dashboard te
kiezen.
