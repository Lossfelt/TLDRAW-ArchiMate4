# Plan

## Fase 0: Avklaringer (ferdig 2026-12-04, se [docs/fase0-funn.md](docs/fase0-funn.md))
- [x] Kan live scripts i tldraw Desktop registrere egne shapes og bindinger? Ja, via `script/config.js` (spike-01)
- [x] Sjekk lisensvilkår for tldraw SDK. Bare utvikling er gratis. Produksjon krever nøkkel (prøve, kommersiell eller hobby med vannmerke)
- [x] Relasjonstabellen ligger i `data/relationships.json` (B.5, uten Table B-1)
- [ ] **Beslutning (bruker):** plattform. Anbefalt: board-scripts i tldraw Desktop for fase 1 og 2

## Fase 1: Prototype (go/no-go)
- [ ] Prosjektoppsett: `src/` som kilde, installasjonsscript som kopierer til et boards script-workspace, testrammeverk
- [ ] Fast prop-modell og `migrations` for shapes, før vi lager reelle diagrammer
- [ ] Element-shape for de 6 typene fra spiken, med v4-navn (`BusinessActor`, `Role`, `Process`, `ApplicationComponent`, `Service`, `Node`)
- [ ] Relasjoner Serving, Assignment og Realization, opprettet med verktøy i UI (ikke bare via exec)
- [ ] Live validering mot `data/relationships.json`: blokker eller varsle ved ugyldig relasjon
- [ ] Redigerbart navn på elementene (dobbeltklikk)
- [ ] Test om andre maskiner må godkjenne scriptet når de åpner filen
- [ ] Evaluer mot draw.io-forken: utseende, brukervennlighet og innsats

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
