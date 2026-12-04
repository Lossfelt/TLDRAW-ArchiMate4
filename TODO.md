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
- Alle elementer er rektangler (atferd skal ha avrundede hjørner osv.)
- Ruting unngår ikke andre elementer, og flere relasjoner til samme side deler punkt (overlapper)
- Ingen manuelle knekkpunkter

## Fase 2: Full notasjon og draw.io-lignende redigering
- [x] Shape-picker: forhåndsvisninger gruppert etter domene, søk, klikk eller dra inn (v0.2.0)
- [x] Koblingshåndtak på elementer: dra til et element og velg blant gyldige relasjoner, eller slipp på tomt canvas og velg nytt element (v0.2.0)
- [x] Ortogonal ruting (Z-form, rett linje ved overlapp) med hopp der linjene krysser (v0.3.0)
- [ ] Alle 42 ArchiMate 4-elementer med riktige former (avrundet for atferd, skrå hjørner for motivasjon osv.) og ikoner
- [ ] Alle relasjoner, inkludert access-varianter, influence-styrke og junction (Table B-1)
- [ ] Bytte type på en eksisterende relasjon (meny med gyldige typer)
- [ ] Ruting rundt elementer og fordeling av flere relasjoner langs samme side
- [ ] Manuelle knekkpunkter og valg mellom rett og ortogonal linje per relasjon
- [ ] Nesting med semantisk tolkning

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
