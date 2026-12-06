# TLDRAW-ArchiMate4

Mål: tegne korrekte ArchiMate 4-diagrammer i [tldraw](https://tldraw.dev), med riktige elementer og riktig utseende, riktige relasjoner og gyldige koblinger. Diagrammene skal også være maskinlesbare, slik at LLM-agenter kan lage, validere og endre dem.

Prosjektet er et alternativ og et supplement til den eksisterende [draw.io-forken](https://github.com/Lossfelt/drawio-desktop) og skillsene `archimate4-semantics` og `archimate4-drawio-styles`.

Status: fase 1 er ferdig, og fase 2 er i gang (v0.8.1). Se [TODO.md](TODO.md).

## Kom i gang

Krever at tldraw Desktop kjører, og Node 22 eller nyere.

### Gjør et lerret til ArchiMate-diagram

Kjør oppsettet én gang per maskin, etter at repoet er klonet:

```bash
npm run setup           # eller: powershell -ExecutionPolicy Bypass -File scripts\windows\install-shortcut.ps1 -Hotkey 'Ctrl+Alt+M'
```

Trykk så **Ctrl+Alt+A**, eller søk etter «ArchiMate i tldraw» i Start-menyen. Lerretet du sist var i, får ArchiMate-paletten. Det som alt er tegnet, blir liggende. Har lerretet en annen versjon av biblioteket, oppdateres det. Et lerret med et annet board-script blir ikke rørt. Feil vises i en meldingsboks. Installasjonen kopierer biblioteket til `%LOCALAPPDATA%\TLDRAW-ArchiMate4`, så repoet kan flyttes eller slettes etterpå. Kjør `npm run setup` på nytt etter en ny versjon av biblioteket. Node må være installert. `npm run archimate` gjør det samme fra repoet.

### Kommandoer

```bash
npm test                                         # enhetstester for modell og validering
npm run install-board -- --create mitt-diagram --dir "C:/sti/til/mappe"   # nytt board med biblioteket
npm run install-board -- mitt-diagram            # oppdater biblioteket i et åpent board
npm run archimate                                # det samme som snarveien: lerretet du sist var i
npm run lint -- examples/alle-elementer.tldraw   # lint av en lagret fil (trenger ikke appen)
npm run export-exchange -- examples/alle-elementer.tldraw [ut.xml]   # Open Group Exchange Format
npm run import-exchange -- modell.xml [--name navn] [--dir mappe] [--dry-run]   # nytt board fra XML
```

Lint leser `.tldraw` (zip med SQLite, via `node:sqlite`) og `.tldr` (JSON). Den gir feil for ugyldige relasjoner og junction-kjeder (B.5, §5.5), nesting uten eller med ugyldig relasjon, ukjente typer og løse relasjoner. Advarsler gis for elementer uten navn, duplikater, ufullstendige junctions, gammel nesting og løse bindinger. Med `--verbose` vises også utledede relasjoner, og `--json` gir maskinlesbar utdata. Exit-koden er 1 hvis det finnes feil. Lint leser det som er lagret, så lagre i appen først.

Exchange Format: det finnes ingen publisert ArchiMate 4-utgave, så eksporten følger 3.1/3.2 (namespace `http://www.opengroup.org/xsd/archimate/3.0/`) og er gyldig mot XSD-en. Hver side blir ett view, og nesting blir en relasjon i modellen og et nestet node. Generiske v4-elementer eksporteres med lagprefiks (Process i applikasjonslaget blir ApplicationProcess, Role blir BusinessRole). Når 3.1-typen ikke er nok til å finne tilbake til v4-typen og laget, lagres de som egenskapene «ArchiMate 4 type» og «ArchiMate 4 layer». Importen gjør v3-typer om etter Appendix E.4 (for eksempel Constraint til Requirement og BusinessInteraction til Process) og skriver en rapport over det som er endret eller hoppet over. Den oppretter et nytt board i tldraw Desktop, så appen må kjøre.

### For agenter

I hvert lerret med biblioteket finnes `globalThis.ArchiMate4`, som `/exec`-snippets mot tldraw-serveren kan kalle: `add`, `relate` (med `name`), `nest`, `retype`, `choices`, `elements`, `relations`, `find` og `lint`. Det bruker samme validering som paletten og kaster feil med de gyldige alternativene. Skillen `archimate4-tldraw` (i det private repoet llm-config) beskriver grensesnittet og arbeidsflyten for å bygge, kontrollere og eksportere diagrammer.

### I boardet

- Shape-pickeren til venstre: klikk eller dra et element inn på canvas. Søkefeltet filtrerer.
- Koblingshåndtak (blå prikker) vises på elementet du holder over eller har valgt. Dra til et annet element og velg blant de gyldige relasjonene, eller slipp på tomt canvas og velg et nytt element.
- Relasjonsknappene i paletten: velg type, og dra fra kilde til mål. Ugyldige relasjoner blokkeres.
- Relasjoner rutes ortogonalt rundt elementene, fordeles langs sidene og hopper over hverandre der de krysser.
- Rutingpanelet nede til venstre (hold musepekeren over «Ruting: …»): bryter for automatisk ruting i dokumentet, og knapper for å rute auto-relasjonene eller alle relasjonene på nytt. Ctrl+Z angrer knappene. Med automatisk ruting rutes hele siden når du slipper et element, og bare relasjonene til elementet mens du drar. Uten beholder linjene formen, og bare endene følger med.
- Marker en relasjon for å få håndtak midt på hvert segment. Dra for å flytte segmentet. «Auto-rute» tilbakestiller.
- Dobbeltklikk på et element eller en relasjon for å gi det navn. Navnet på en relasjon står midt på det lengste segmentet og følger med når den rutes på nytt. Enter på en markert shape starter også redigering. Markér relasjonen og dra i teksten for å flytte den; den beholder plasseringen relativt til linjen, og «↺» flytter den tilbake. Eksempel: `examples/fase1-prototype.tldraw`.

## Struktur

```
src/board/          board-script som installeres i .tldraw-filer
  config.js         registrerer shapes, binding, verktøy og UI
  main.js           starter rutingen og lager globalThis.ArchiMate4
  routing.js        når og hvordan relasjonene rutes (automatisk, under dragning, manuelt)
  model/            ren logikk uten tldraw (elementtyper, notasjon, validering, geometri, ruting)
  shapes/           ShapeUtil og BindingUtil for elementer og relasjoner
  tools/            relasjonsverktøyet
  ui/               shape-picker, koblingshåndtak og menyer
  actions.js        opprette elementer og relasjoner (deles av UI og verktøy)
  agentApi.js       globalThis.ArchiMate4 for agenter og /exec
data/               relasjonstabell (B.5), kilde for model/relationships.js
scripts/            CLI-er: build-data, install-board, lint, export-exchange, import-exchange
  lib/              lesing av .tldraw/.tldr og kall mot tldraw-serveren
  windows/          oppsett (npm run setup) og snarveien «ArchiMate i tldraw»
src/convert/        konvertere (ren logikk): Exchange Format og XML
test/               node:test
spikes/, docs/      fase 0
```

## Hvorfor tldraw

- Fri tavlefølelse, godt egnet til workshops og skisser
- Sanntidssamarbeid
- Agenter kan operere direkte på canvas via tldraw Desktop sin lokale server (exec og live scripts, se skillen `tldraw-offline`)
- SDK-et lar oss lage egne shapes, bindinger og regler for validering

## Hva innebygd tldraw kan og ikke kan

| Område | Innebygd tldraw | Med SDK-tilpasninger |
|---|---|---|
| Elementer (form, lagfarge, ikon) | Bare tilnærmet: geo-shapes og tekst | Nøyaktig: egen `ShapeUtil` per elementfamilie med SVG |
| Relasjoner | Delvis: mangler hul trekant, skillet mellom hul og fylt diamant, og sirkel ved kilden (assignment) | Nøyaktig: egen relasjons-shape eller tilpasset pil |
| Koble pil til element | God: bindinger følger når elementer flyttes | Bedre: egen `BindingUtil`, kantforankring og ortogonal ruting |
| Gyldige relasjoner | Ingen | Håndheves med relasjonstabellen i spesifikasjonen (side-effect-handler før opprettelse) |
| Nesting (composition/aggregation) | Parent/child finnes | Tolkes semantisk og gir varsler |
| Junctions (and/or) | Nei | Egen shape |
| Modellrepository (samme element i flere views) | Nei | `meta.elementId` og synk på tvers av sider |
| Auto-layout | Nei | ELK.js eller dagre |

Konklusjon: Innebygd tldraw gir omtrent 60–70 % av veien. For nøyaktig notasjon og validering trengs en egen SDK-app.

## Planlagte komponenter

1. **`tldraw-archimate`-pakke** (React/TypeScript):
   - shapes for alle ArchiMate 4-elementer
   - relasjons-shape med korrekt notasjon
   - junction
   - palett gruppert per lag
   - typevelger som bare viser gyldige relasjoner mellom to valgte elementer
2. **Validator**: kjøres live i editoren og som eget lint-script. Sjekker ugyldige relasjoner, feil retning, elementer uten type og nesting uten relasjon.
3. **Konvertere**:
   - Open Group Exchange Format (XML) til og fra `.tldr`, for utveksling med Archi og andre verktøy
   - `.drawio` til og fra `.tldr`, med mapping fra draw.io-forken
4. **Layout-script** med ELK.
5. **Skill `archimate4-tldraw`**: mapping fra ArchiMate-type til shape-type, props og `meta`, med oppskrifter for å opprette, koble og validere via tldraw-serveren. Gjenbruker `archimate4-semantics` for semantikk.

## Datamodell (kjernebeslutning)

Hver shape bærer semantikken i `meta`, uavhengig av utseendet:

```ts
// element: archimateType er en av de 42 ArchiMate 4-typene (Role, Process, Service, ...),
// layer er bare et fargehint
meta: { archimateType: 'Role', elementId: 'id-…', layer: 'business',
        // når elementet ligger nestet i et annet (shapens parentId): relasjonen fra forelder til barn
        nesting?: { relType: 'Composition', relationshipId: 'id-…' } }
// relasjon (endene er bindinger av typen archimate-rel med terminal start/end)
meta: { relType: 'Serving', relationshipId: 'id-…' }
// varianter ligger i relasjonens props: accessType ('write' | 'read' | 'readwrite' | 'access'),
// strength (influence: '', '++', '+', '0', '-', '--'), directed (association), route ('orthogonal' | 'straight')
// junctions er archimate-element med elementType 'AndJunction' eller 'OrJunction'
```

Validator, eksport og agenter jobber mot `meta`, ikke mot hvordan elementet ser ut.

## Status for avklaringene

Fase 0 er ferdig, se [docs/fase0-funn.md](docs/fase0-funn.md):
- tldraw Desktop støtter egne shapes og bindinger via board-scripts (`script/config.js`). Det er verifisert med `spikes/spike-01`.
- En egen SDK-app krever lisensnøkkel i produksjon. Board-scripts gjør ikke det.
- Anbefalt plattform for fase 1 og 2 er board-scripts i tldraw Desktop. Beslutningen gjenstår.

## Lisens

Apache-2.0, se [LICENSE](LICENSE). Relasjonstabellen i `data/relationships.json` er hentet fra ArchiMate 4-spesifikasjonen (The Open Group), Appendix B.5.
