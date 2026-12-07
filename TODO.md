# Plan

## Fase 0: Avklaringer (ferdig 2026-12-04, se [docs/fase0-funn.md](docs/fase0-funn.md))
- [x] Kan live scripts i tldraw Desktop registrere egne shapes og bindinger? Ja, via `script/config.js` (spike-01)
- [x] Sjekk lisensvilkår for tldraw SDK. Bare utvikling er gratis. Produksjon krever nøkkel (prøve, kommersiell eller hobby med vannmerke)
- [x] Relasjonstabellen ligger i `data/relationships.json` (B.5, uten Table B-1)
- [x] Plattform: board-scripts i tldraw Desktop (besluttet 2026-12-04)

## Fase 1: Prototype (go/no-go)
- [x] Prosjektoppsett: `src/board/` som kilde, `scripts/install-board.mjs`, `node --test` (ingen avhengigheter)
- [x] Fast prop-modell og `migrations` for shapes (element: AddLayer v1, relasjon: tom sekvens)
- [x] Element-shape for 6 typer med v4-navn, opprettet fra palett
- [x] Relasjonsverktøy i UI: velg type i paletten, dra fra kilde til mål. Alle 11 typene
- [x] Validering mot `data/relationships.json`: ugyldige blokkeres ved opprettelse, eksisterende relasjoner blir røde hvis de blir ugyldige
- [x] Redigerbart navn (dobbeltklikk). Første versjon lukket feltet ved blur; rettet 2026-12-04
- [x] Bruker har prøvd prototypen for hånd og vil gå videre
- [ ] **Bruker:** åpne fila på en annen maskin. Må scriptet godkjennes?
- [ ] **Bruker:** evaluer mot draw.io-forken: go/no-go for fase 2

Kjente svakheter:
- Paletten ligger over canvas og kan dekke elementer (zoomToFit tar ikke hensyn til den)
- Manuelle knekkpunkter ligger fast i sidekoordinater og følger ikke med når elementene flyttes (som i draw.io). Ruten tilpasser bare endene
- Ruting av hele siden etter optimalisering i v0.12.1 (før i parentes): 33 ms (57) ved 50 relasjoner, 92 ms (227) ved 100 og 330 ms (1 100) ved 200, med relasjoner mellom naboer (`scripts/bench-routing.mjs`). Lange relasjoner på tvers er fortsatt dyre: 0,8 s (3,7 s) ved 100 og 8 s (over 45 s) ved 200. Det som gjenstår, er hvor stor del av rutenettet søket går gjennom. Å begrense søket til området rundt endene ville hjulpet, men kan gi andre ruter. Avbøtet: under dragning rutes bare elementets relasjoner, og automatisk ruting kan slås av

## Fase 2: Full notasjon og draw.io-lignende redigering
- [x] Shape-picker: forhåndsvisninger gruppert etter domene, søk, klikk eller dra inn (v0.2.0)
- [x] Koblingshåndtak på elementer: dra til et element og velg blant gyldige relasjoner, eller slipp på tomt canvas og velg nytt element (v0.2.0)
- [x] Ortogonal ruting (Z-form, rett linje ved overlapp) med hopp der linjene krysser (v0.3.0)
- [x] Alle 42 ArchiMate 4-elementer med riktige former (avrundet for atferd, skrå hjørner for motivasjon, sky, ellipse, objekt, produkt, leveranse, grouping) og ikoner, også i eksport (v0.5.0). Galleri: `examples/alle-elementer.tldraw`
- [x] Alle relasjoner, inkludert access-varianter (write, read, read/write, uspesifisert), influence-styrke, rettet association og And/Or-junction med validering av kjeden (Table B-1, §5.5). Varianter velges i panelet øverst når en relasjon er markert (v0.6.0). Demo: siden «Relasjoner og junctions» i `examples/alle-elementer.tldraw`
- [x] Bytte type og snu retning på en eksisterende relasjon fra panelet (gyldige typer i begge retninger). Koblingsmenyen viser også gyldige relasjoner fra mål til kilde, og holdes innenfor skjermen (v0.6.1)
- [x] Ruting rundt elementer (A* på ortogonalt rutenett) og fordeling av relasjoner langs samme side (v0.4.0)
- [x] Ruter som ville delt kanal, får hver sin fil (straff for overlapp, med toleranse for nesten like linjer)
- [x] Rett linje når sidene vender mot hverandre og overlapper, også når fordelingen ellers ville gitt en liten knekk. Midtsegmenter legges midt mellom endene (v0.4.1)
- [x] Segmenter snapper til linjen til andre segmenter innenfor 8 skjermpiksler, så knekker kan fjernes (v0.4.1)
- [x] Flytte segmenter på valgt relasjon (manuelle knekkpunkter) og «Auto-rute» for å tilbakestille (v0.4.0)
- [x] Tooltips med kort beskrivelse for alle elementer, junctions og relasjoner i paletten, koblingsmenyen og relasjonspanelet (v0.6.2). Elementtekstene er hentet fra draw.io-forken
- [x] Valg mellom rett og ortogonal linje per relasjon i panelet (v0.7.0). Rette linjer har ikke hopp
- [x] Nesting med semantisk tolkning: slipp et element inni et annet og velg blant gyldige relasjoner fra forelder til barn. Relasjonen lagres i barnets `meta.nesting` og valideres mot B.5. Klikk utenfor menyen eller «Ta ut» fjerner nestingen, og elementer uten gyldig nesting-relasjon får rød markør. Ruter til nestede elementer går gjennom forelderen (v0.8.0). Ved resize ligger barna i ro, og forelderen kan ikke bli mindre enn barna (v0.8.1)
- [x] Navn på relasjoner (dobbeltklikk eller Enter), med Exchange-støtte (v0.13.0). Navnet kan dras til en annen plass og beholder den relativt til linjen; «↺» flytter det tilbake (v0.14.0)
- [x] Fanen på Grouping vokser med navnet, først i bredden og så i høyden, så hele navnet vises (v0.14.1)
- [x] Tekst, notater og figurer fra tldraw får Sans som standardfont i stedet for «Draw» (v0.15.0)
- [x] Koblingsmenyen viser elementets symbol (ikon på flis i domenefargen, eller miniatyr av formen) i stedet for en fargerute (v0.15.1)
- [x] Valg av lag (Common, Business, Application, Technology) i panelet for markerte Common-elementer. De arver fortsatt laget til kilden fra koblingsmenyen. Nesting vises i samme panel (v0.16.0)

## Fase 3: Verktøy
- [x] Lint-script (CLI) mot `.tldraw` og `.tldr`: `npm run lint -- <fil>`. Sjekker relasjoner (B.5), junction-kjeder, nesting, ukjente typer, navn, duplikater og løse bindinger. Exit-kode 1 ved feil
- [x] Eksport og import av Open Group Exchange Format 3.1 (siste publiserte versjon, ingen v4-utgave finnes): `npm run export-exchange -- <fil>` og `npm run import-exchange -- <modell.xml>`. Eksporten valideres mot XSD 3.1. v3-typer gjøres om etter E.4 ved import. v4-type og lag som 3.1 ikke kan uttrykke, lagres som egenskaper, så rundtur er tapsfri
- [ ] Konverter for `.drawio` til og fra `.tldraw`
- [ ] Auto-layout med ELK (utsatt 2026-12-05: elkjs gjør hver .tldraw-fil 1,5 til 2 MB større, og nytten er usikker. Alternativ: bare i CLI)

## Brukervennlighet
- [x] Gjøre et åpent lerret til ArchiMate-diagram med én handling: snarvei i Start-menyen med hurtigtast Ctrl+Alt+A (`scripts/windows/install-shortcut.ps1`). Installerer eller oppdaterer biblioteket i lerretet du sist var i. tldraw Desktop har ingen utvidelser på appnivå, så knappen må ligge utenfor appen
- [ ] **Bruker:** prøv hurtigtasten i det daglige

## Fase 4: Skills
- [x] Skill `archimate4-tldraw` (v0.10.0): grensesnittet `globalThis.ArchiMate4` i boardet (add, relate, nest, retype, choices, lint m.m., med samme validering som paletten), arbeidsflyt for å bygge og kontrollere diagrammer, og CLI for lint og Exchange Format. Ligger i llm-config (flyttet 2026-12-06) og synkes derfra til alle maskiner
- [x] ~~Utvid `tldraw-offline`~~: droppet. Den skillen eies og oppdateres av tldraw-appen, så endringer ville blitt overskrevet. ArchiMate-arbeidsflyten ligger i `archimate4-tldraw`, som viser til `tldraw-offline` for serverbruk
- [ ] **Bruker:** prøv skillen i en ny sesjon, for eksempel «tegn applikasjonsarkitekturen for X i tldraw»

## Åpne spørsmål
- Exchange Format: import og eksport er ikke prøvd mot Archi eller andre verktøy, bare mot XSD 3.1 og egen rundtur. Elementer og relasjoner som bare finnes i modellen (ikke i noe view) importeres ikke. Labels, containere og linjer til linjer hoppes over
- Når Open Group publiserer Exchange Format for ArchiMate 4, må typene i `src/convert/exchangeTypes.js` oppdateres
- Lint varsler om junctions med færre enn tre relasjoner (eller uten både inn og ut). Det er en egen antakelse om at junctionen da er overflødig, ikke en regel fra §5.5
- Må andre maskiner godkjenne board-scriptet? (fase 1)
- Kommersiell SDK-lisens hvis vi senere går over til en egen app
