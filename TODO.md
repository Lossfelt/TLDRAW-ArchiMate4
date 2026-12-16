# Plan

Fase 0, 1 og 4 er ferdige. Fase 2 er i praksis ferdig, og to punkter i fase 3 gjenstår.

## Gjenstår
- [ ] Konverter for `.drawio` til og fra `.tldraw`
- [ ] Auto-layout med ELK (utsatt 2026-12-05). elkjs gjør hver `.tldraw`-fil 1,5 til 2 MB større, og nytten er usikker. Et alternativ er å bare ha det i CLI
- [ ] **Bruker:** sammenlign med draw.io-forken i daglig bruk, og meld fra om det som mangler

## Kjente svakheter
- Paletten ligger over lerretet og kan dekke elementer, og `zoomToFit` tar ikke hensyn til den. Det avbøtes av at paletten kan foldes sammen (v0.12.0)
- Manuelle knekkpunkter ligger fast i sidekoordinater, som i draw.io. Flyttes bare den ene enden, følger bare endene med. Flyttes begge endene like langt, følger hele relasjonen med
- Ruting av hele siden: 33 ms ved 50 relasjoner, 92 ms ved 100 og 330 ms ved 200, med relasjoner mellom naboer (`scripts/bench-routing.mjs`, v0.12.1). Lange relasjoner på tvers er dyrere: 0,8 s ved 100 og 8 s ved 200. Avbøtes av at bare elementets relasjoner rutes under dragning, og av at automatisk ruting kan slås av
- Et langt navn på et element med nestede barn kan legge seg bak barna. Containeren gir ikke automatisk plass til navnet
- Tekstbredden i fanen på Grouping anslås, så fanen kan bli litt bredere enn teksten

## Åpne spørsmål
- Exchange Format er ikke prøvd mot Archi eller andre verktøy, bare mot XSD 3.1 og egen rundtur. Elementer og relasjoner som bare finnes i modellen (ikke i noe view), importeres ikke. Labels, containere og linjer til linjer hoppes over
- Når Open Group publiserer Exchange Format for ArchiMate 4, må typene i `src/convert/exchangeTypes.js` oppdateres
- Lint varsler om junctions med færre enn tre relasjoner, eller uten både inn og ut. Det er en egen antakelse om at junctionen da er overflødig, ikke en regel fra §5.5
- En egen app på tldraw SDK krever kommersiell lisens, hvis vi en gang vil gå bort fra board-scripts

## Ferdig

### Fase 0: Avklaringer (2026-12-04, se [docs/fase0-funn.md](docs/fase0-funn.md))
- [x] Board-scripts i tldraw Desktop kan registrere egne shapes og bindinger via `script/config.js`
- [x] Lisens: tldraw SDK er gratis bare til utvikling. Board-scripts trenger ingen nøkkel
- [x] Relasjonstabellen ligger i `data/relationships.json` (B.5)
- [x] Plattform: board-scripts i tldraw Desktop

### Fase 1: Prototype
- [x] Prosjektoppsett: `src/board/` som kilde, installasjonsscript og `node --test`, uten avhengigheter
- [x] Shapes med faste props og migreringer, relasjonsverktøy, validering mot B.5 og redigerbart navn
- [x] Fila virker på en annen maskin. tldraw ber om godkjenning for å kjøre scriptet første gang (bekreftet 2026-12-15)
- [x] Go for fase 2

### Fase 2: Full notasjon og redigering som i draw.io
- [x] Alle 42 ArchiMate 4-elementer med riktige former og ikoner, også i eksport (v0.5.0). Galleri: `examples/alle-elementer.tldraw`
- [x] Alle relasjoner med varianter: access, influence-styrke, rettet association, og And/Or-junction med validering av kjeden (v0.6.0)
- [x] Palett med forhåndsvisninger, søk, klikk eller dra inn (v0.2.0). Den kan foldes sammen (v0.12.0)
- [x] Koblingshåndtak med meny over gyldige relasjoner, eller et nytt element når du slipper på tomt lerret (v0.2.0). Menyen viser elementets symbol (v0.15.1)
- [x] Bytte type og snu retning på en relasjon fra panelet (v0.6.1). Valg mellom rett og ortogonal linje (v0.7.0)
- [x] Ortogonal ruting rundt elementer (A*), fordeling langs sidene, egne filer der ruter ellers ville delt kanal, og hopp der linjer krysser (v0.3.0 til v0.4.1)
- [x] Flytte segmenter, med snapping til andre segmenter, og «Auto-rute» (v0.4.0)
- [x] Nesting med semantisk tolkning og validering. Ved resize ligger barna i ro (v0.8.0, v0.8.1)
- [x] Rutingpanel med automatisk ruting av og på, og ruting av siden på nytt som kan angres. Under dragning rutes bare elementets relasjoner (v0.11.0)
- [x] Flytter begge endene like langt, følger hele relasjonen med (v0.11.0)
- [x] Navn på relasjoner (v0.13.0), som kan dras til en annen plass (v0.14.0)
- [x] Multiplicity på relasjonsendene, i panel, API, lint og Exchange (v0.18.0)
- [x] Tooltips med beskrivelse for elementer, junctions og relasjoner (v0.6.2)
- [x] Fanen på Grouping vokser med navnet (v0.14.1), og navn på containere flyter nedover. Shift+Enter gir linjeskift (v0.16.3)
- [x] Valg av lag for Common-elementer i panelet (v0.16.0)
- [x] Notater (Note) med fri størrelse, koblet til elementer med Association. Eksporteres som Label og Line i Exchange Format (v0.17.0, oransje og Association i v0.17.1)
- [x] Sans som standardfont for tldraws egne shapes (v0.15.0)
- [x] Scrolling over håndtak (v0.16.1, v0.16.2)

### Fase 3: Verktøy
- [x] Lint (CLI) mot `.tldraw` og `.tldr`: `npm run lint -- <fil>`
- [x] Eksport og import av Open Group Exchange Format 3.1, validert mot XSD. Rundturen er tapsfri

### Brukervennlighet
- [x] Gjør et åpent lerret til ArchiMate-diagram med hurtigtasten Ctrl+Alt+A (`npm run setup`). Prøvd i daglig bruk (2026-12-15)

### Fase 4: Skills
- [x] Skillen `archimate4-tldraw` (v0.10.0) i llm-config, med grensesnittet `globalThis.ArchiMate4`. Prøvd med en LLM som tegnet i lerretet (2026-12-15)
- [x] Utvide `tldraw-offline` er droppet. Den skillen eies av tldraw-appen og ville blitt overskrevet
