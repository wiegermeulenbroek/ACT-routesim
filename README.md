# ACT Routesimulator

## Online delen

Na het inschakelen van GitHub Pages is de webapp beschikbaar op
https://wiegermeulenbroek.github.io/ACT-routesim/. Alleen de webapp wordt gepubliceerd; de
Electron-bronbestanden en project-JSON's worden niet naar de Pages-site gekopieerd.

Deel een project door in de app een JSON-bestand te exporteren en dat bestand apart naar de
ontvanger te sturen. Die opent de Pages-link en importeert de JSON. De kaart en externe
webbibliotheken vereisen een internetverbinding.

## Installeren als app op al je apparaten (aanbevolen)

De webapp is een installeerbare app (PWA). Open https://wiegermeulenbroek.github.io/ACT-routesim/ en:

- **Chrome / Brave / Edge (computer):** klik op het installatie-icoon rechts in de adresbalk, of
  menu > "App installeren" / "Installeren als app".
- **Android (Chrome):** menu > "App installeren" of "Toevoegen aan startscherm".
- **iPhone / iPad (Safari):** deelknop > "Zet op beginscherm".

Na de eerste keer laden start de app ook snel en opent hij zonder internet (de kaart zelf heeft wel
internet nodig; recent bekeken kaarttegels blijven beperkt beschikbaar). Na een nieuwe versie op
GitHub verschijnt die automatisch bij de volgende start.

## Kaarttegels geblokkeerd bij lokaal openen?

OpenStreetMap weigert kaarttegels als de pagina als los bestand (`file://`) wordt geopend, omdat de
browser dan geen Referer meestuurt. Als je het bestand gewoon dubbelklikt, begint de app daarom met een
andere kaartbron (OpenStreetMap Frankrijk) en schakelt zelf over naar een volgende als er geen enkele
tegel laadt. Rechtsboven in de kaart kun je de kaartlaag ook zelf kiezen (OpenStreetMap, OpenStreetMap
Frankrijk of Esri straatkaart); die keuze wordt onthouden. Voor de officiële OpenStreetMap-laag kun je ook:

- de Pages-link hierboven gebruiken, of
- lokaal `npm run serve` draaien en http://localhost:8080 openen (geen `npm install` nodig, alleen Node.js).

De Electron-app lost dit zelf op.

## De webapp gebruiken (altijd beschikbaar, geen installatie nodig)

> Let op: als je het bestand dubbelklikt (`file://`) blokkeert OpenStreetMap de kaarttegels, zie hierboven.

`amsterdam_route_planner.html` is en blijft een losstaand bestand. Dubbelklik erop (of open het
via "Bestand > Openen" in je browser) en de app werkt precies zoals je gewend bent - kaart,
routes, acteurs, muziek, tijdlijn, alles. Dit werkt **onafhankelijk van de Electron-app hieronder**.
Als de desktop-app niet meteen lukt, gebruik gewoon deze HTML-versie; er gaat niets verloren en
niets is stukgemaakt aan de bestaande werking.

De enige nieuwe functie die je in de browserversie niet kunt gebruiken is het **uploaden** van een
360°-video (dat vereist bestandstoegang die alleen de desktop-app heeft). Klik je daar toch op,
dan krijg je gewoon een nette melding - geen crash.

## De desktop-app (Electron) lokaal draaien

Dit is optioneel, alleen nodig als je de 360°-video-functie en/of een losse desktop-app wilt.

### Stap 1: Node.js installeren (eenmalig)

1. Ga naar https://nodejs.org
2. Download de knop met "LTS" erop (niet "Current").
3. Open de gedownloade `.pkg` en doorloop de installatie (gewoon overal "Doorgaan"/"Installeer").
4. Controleer of het gelukt is: open de **Terminal**-app (Spotlight: Cmd+Spatie, typ "Terminal") en typ:
   ```
   node -v
   ```
   Je moet iets zien als `v20.x.x` of hoger. Zie je `command not found: node`? Dan is de installatie
   niet gelukt of moet je Terminal even opnieuw opstarten (sluit het venster helemaal en open opnieuw).

### Stap 2: Naar de juiste map gaan

Dit is de meest voorkomende fout: het commando moet uitgevoerd worden **in de map van dit project**,
niet in je home-map of Downloads.

1. Zoek in Finder de map waarin dit project staat (waar dit `README.md`-bestand en
   `amsterdam_route_planner.html` samen in staan).
2. Sleep die map vanuit Finder in het Terminal-venster - Terminal vult automatisch het pad in na
   `cd ` als je eerst `cd ` (met spatie erachter) typt en dan de map sleept.
3. Druk op Enter. Typ dan:
   ```
   pwd
   ```
   Dit toont het huidige pad; controleer dat daar `amsterdam_route_planner.html` in staat:
   ```
   ls
   ```

### Stap 3: Installeren en starten

In diezelfde Terminal, in die map:
```
npm install
npm start
```

`npm install` kan de eerste keer 1-3 minuten duren (het downloadt Electron zelf, dat is een groot
bestand). Zolang er geen rode `npm ERR!`-tekst verschijnt en het terugkeert naar een prompt, is het
gelukt. Daarna opent `npm start` een apart app-venster met de planner erin.

### Veelvoorkomende foutmeldingen

- **`command not found: npm` of `node`**: Node.js is niet (goed) geïnstalleerd, of Terminal is niet
  herstart na installatie. Herhaal stap 1, sluit Terminal helemaal af en open opnieuw.
- **`npm ERR! code ENOENT ... package.json`**: je staat niet in de juiste map. Herhaal stap 2.
- **`npm ERR! code EACCES` (permissiefout)**: vaak veroorzaakt door een eerdere, niet-standaard
  Node-installatie. Meld dit met de volledige foutmelding, dan kijken we samen wat er precies mis is.
- **Installatie hangt lang of geeft een netwerk/`ETIMEDOUT`/`403`-fout tijdens het downloaden van
  Electron**: dit kan gebeuren achter een strikte firewall/VPN (bv. werk-wifi). Probeer het op een
  ander netwerk (bv. thuis-wifi of mobiele hotspot).
- **Bij `npm start`: macOS-melding dat de app niet vertrouwd is / van een "niet-geverifieerde
  ontwikkelaar" komt**: klik met de rechtermuisknop op het venster/icoon in het Dock in plaats van
  te dubbelklikken, en kies "Open". Dit hoeft maar één keer.

Kom je een andere foutmelding tegen? Kopieer de volledige tekst uit Terminal (selecteer met de
muis, Cmd+C) en stuur die door - dan kunnen we gericht kijken wat er misgaat, in plaats van gokken.

### Een installeerbare `.dmg` bouwen

```
npm run dist:mac
```
Het resultaat komt in de map `release/`. Dit is alleen nodig als je de app als apart bestand wilt
kunnen delen/installeren buiten deze projectmap. Voor Windows en Linux zijn er ook
`npm run dist:win` en `npm run dist:linux` (die zijn nog niet getest; bouw ze bij voorkeur op het
betreffende besturingssysteem).
