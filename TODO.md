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
- [x] Redigerbart navn (dobbeltklikk), verifisert via `setEditingShape`
- [ ] **Bruker:** prøv `examples/fase1-prototype.tldraw` for hånd (dobbeltklikk, dra relasjoner, flytt elementer)
- [ ] **Bruker:** åpne fila på en annen maskin. Må scriptet godkjennes?
- [ ] **Bruker:** evaluer mot draw.io-forken: go/no-go for fase 2

Kjente svakheter i prototypen:
- Paletten ligger over canvas og kan dekke elementer (zoomToFit tar ikke hensyn til den)
- Ingen forhåndsvisning av linjen mens man drar en relasjon
- Relasjoner går rett mellom sentrene, uten knekkpunkter og ruting
- Alle elementer er rektangler (atferd skal ha avrundede hjørner osv., fase 2)
- Meldingen om ugyldig relasjon ligger i paletten og forsvinner ved neste handling

## Fase 2: Full notasjon
- [ ] Alle 42 ArchiMate 4-elementer med riktige former (avrundet for atferd, skrå hjørner for motivasjon osv.) og ikoner
- [ ] Alle relasjoner, inkludert access-varianter, influence-styrke og junction (Table B-1)
- [ ] Palett og typevelger for relasjoner som bare viser gyldige typer
- [ ] Nesting med semantisk tolkning
- [ ] Ortogonal ruting, kantforankring og knekkpunkter

## Fase 3: Verktøy
- [ ] Lint-script (CLI) mot `.tldraw`
- [ ] Eksport og import av Open Group Exchange Format
- [ ] Konverter for `.drawio` til og fra `.tldraw`
- [ ] Auto-layout med ELK

## Fase 4: Skills
- [ ] Skill `archimate4-tldraw` (mapping og oppskrifter via tldraw-serveren)
- [ ] Utvid `tldraw-offline` med en lint- og layout-arbeidsflyt for ArchiMate

## Åpne spørsmål
- Må andre maskiner godkjenne board-scriptet? (fase 1)
- Kommersiell SDK-lisens hvis vi senere går over til en egen app
