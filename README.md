# TLDRAW-ArchiMate4

ArchiMate 4-diagrammer i [tldraw Desktop](https://tldraw.dev): riktige elementer og notasjon, bare gyldige relasjoner, og diagrammer som LLM-agenter kan lage, validere og endre.

Prosjektet er et alternativ og et supplement til [draw.io-forken](https://github.com/Lossfelt/drawio-desktop) og skillsene `archimate4-semantics` og `archimate4-drawio-styles`.

Status: v0.18.0, i daglig bruk. Plan og kjente svakheter står i [TODO.md](TODO.md).

## Kom i gang

Krever at tldraw Desktop kjører, og Node 22 eller nyere.

Kjør oppsettet én gang per maskin, etter at repoet er klonet:

```bash
npm run setup           # eller: powershell -ExecutionPolicy Bypass -File scripts\windows\install-shortcut.ps1 -Hotkey 'Ctrl+Alt+M'
```

Trykk så **Ctrl+Alt+A**, eller søk etter «ArchiMate i tldraw» i Start-menyen. Lerretet du sist var i, får ArchiMate-paletten.

- Det som alt er tegnet, blir liggende.
- Har lerretet en eldre versjon av biblioteket, oppdateres den. Et lerret med et annet board-script blir ikke rørt.
- Feil vises i en meldingsboks.
- Oppsettet kopierer biblioteket til `%LOCALAPPDATA%\TLDRAW-ArchiMate4`, så repoet kan flyttes eller slettes etterpå. Kjør `npm run setup` på nytt når biblioteket har fått en ny versjon.

Biblioteket ligger i selve `.tldraw`-fila. Åpnes fila på en annen maskin, ber tldraw om godkjenning for å kjøre scriptet. Etter det virker alt, uten oppsett på den maskinen.

### Kommandoer

```bash
npm test                                         # enhetstester
npm run archimate [-- docnavn]                   # som hurtigtasten, eller for et navngitt lerret
npm run install-board -- --create mitt-diagram --dir "C:/sti/til/mappe"   # nytt lerret med biblioteket
npm run lint -- examples/alle-elementer.tldraw   # lint av en lagret fil (trenger ikke appen)
npm run export-exchange -- examples/alle-elementer.tldraw [ut.xml]   # Open Group Exchange Format
npm run import-exchange -- modell.xml [--name navn] [--dir mappe] [--dry-run]   # nytt lerret fra XML
```

**Lint** leser `.tldraw` (zip med SQLite, via `node:sqlite`) og `.tldr` (JSON).
- Feil: ugyldige relasjoner og junction-kjeder (B.5, §5.5), nesting som mangler relasjon eller har en ugyldig en, ukjente typer og relasjoner med en løs ende.
- Advarsler: elementer uten navn, duplikater, ufullstendige junctions, gammel nesting og løse bindinger.
- `--verbose` viser også utledede relasjoner, og `--json` gir maskinlesbar utdata.
- Exit-koden er 1 hvis det finnes feil.
- Lint leser det som er lagret, så lagre i appen først.

**Exchange Format:** det finnes ingen publisert ArchiMate 4-utgave, så eksporten følger 3.1/3.2 (namespace `http://www.opengroup.org/xsd/archimate/3.0/`) og er gyldig mot XSD-en.
- Hver side blir ett view. Nesting blir en relasjon i modellen og en nestet node i viewet.
- Common-elementer eksporteres med laget som prefiks: Process i applikasjonslaget blir ApplicationProcess, og Role blir BusinessRole.
- Kan ikke 3.1-typen alene gi tilbake v4-typen og laget, lagres disse som egenskapene «ArchiMate 4 type» og «ArchiMate 4 layer».
- Importen gjør v3-typer om etter Appendix E.4, for eksempel Constraint til Requirement og BusinessInteraction til Process. Den skriver en rapport over det som er endret eller hoppet over.
- Importen oppretter et nytt lerret i tldraw Desktop, så appen må kjøre.
- Notater blir Label-noder og koblingene til dem Line-koblinger i viewet, og importen gjør dem tilbake til notater.

### For agenter

Hvert lerret med biblioteket har `globalThis.ArchiMate4`, som `/exec`-snippets mot tldraw-serveren kan kalle:
- bygge: `add`, `relate`, `update`, `nest`, `unnest`, `retype`
- spørre: `types`, `choices`, `nestChoices`, `elements`, `relations`, `find`, `lint`
- ruting: `autoRoute`, `routePage`

Grensesnittet bruker samme validering som paletten, og ved feil kaster det en melding som lister de gyldige alternativene. Skillen `archimate4-tldraw` i llm-config beskriver grensesnittet og arbeidsflyten for å bygge, kontrollere og eksportere diagrammer.

## I lerretet

**Elementer**
- **Paletten til venstre:** Klikk eller dra et element inn på lerretet. Søkefeltet filtrerer, og «‹» folder paletten sammen.
- **Navn:** Dobbeltklikk, eller trykk Enter på en markert shape, for å skrive navn. Shift+Enter gir linjeskift.
- **Grouping:** Fanen vokser med navnet.
- **Lag:** Common-elementer får laget fra elementet du koblet fra. Du kan bytte lag i panelet øverst når elementet er markert.
- **Nesting:** Slipp et element inni et annet og velg relasjonen fra forelder til barn. Panelet viser og bytter relasjonen, og «Ta ut» fjerner nestingen. Elementer som mangler en gyldig nesting-relasjon, får en rød markør.
- **Notater:** «Note» under «Annet» i paletten er en oransje lapp med brettet hjørne og midtstilt tekst, som kan få hvilken som helst størrelse. Dra fra koblingshåndtaket til et element for å koble notatet til det med en Association. Notater og koblingene til dem hører til visningen, ikke modellen, så lint og validering ser bort fra dem.

**Relasjoner**
- **Koblingshåndtak:** De blå prikkene vises på elementet du holder over eller har markert. Dra til et annet element og velg blant de gyldige relasjonene, eller slipp på tomt lerret og velg et nytt element.
- **Relasjonsknappene i paletten:** Velg type, og dra fra kilde til mål. Ugyldige relasjoner blokkeres.
- **Panelet for en markert relasjon:** Her kan du bytte type, snu retningen, velge variant (access, influence-styrke, rettet association) og velge mellom ortogonal og rett linje.
- **Ruting:** Relasjoner rutes ortogonalt rundt elementene, fordeles langs sidene og hopper over hverandre der de krysser.
- **Segmenter:** En markert relasjon får håndtak midt på hvert segment. Dra for å flytte segmentet, og «Auto-rute» tilbakestiller.
- **Multiplicity:** Markér en relasjon og fyll inn feltene for kilde og mål i panelet, for eksempel `1`, `0..1` eller `1..*`. Verdien vises ved enden av linjen. Lint sier fra om ugyldig format, og om multiplicity på en ende som er koblet til en junction. Exchange lagrer den som egenskaper på relasjonen.
- **Navn på relasjoner:** Navnet står midt på det lengste segmentet. Markér relasjonen og dra i teksten for å flytte den. Teksten følger linjen når den rutes på nytt, og «↺» flytter den tilbake.

**Rutingpanelet** nede til venstre (hold pekeren over «Ruting: …»)
- En bryter slår automatisk ruting av og på i dokumentet, og to knapper ruter enten auto-relasjonene eller alle relasjonene på nytt.
- Ctrl+Z angrer knappene.
- Med automatisk ruting rutes hele siden når du slipper et element, og bare elementets egne relasjoner mens du drar.
- Uten automatisk ruting beholder linjene formen, og bare endene følger med.
- Flytter du både kilden og målet like langt, følger hele relasjonen med, også manuelle knekkpunkter.

**Annet:** Tekst, notater og figurer fra tldraw får fonten Sans i stedet for håndskriftsfonten.

## Plattform

Biblioteket er et board-script i tldraw Desktop (`script/config.js` og `main.js` i hver `.tldraw`-fil). Det krever ingen lisensnøkkel, i motsetning til en egen app bygget på tldraw SDK. Bakgrunnen for valget står i [docs/fase0-funn.md](docs/fase0-funn.md). Board-koden er ren JavaScript uten byggesteg og uten avhengigheter.

## Struktur

```
src/board/          board-scriptet som installeres i .tldraw-filer
  config.js         registrerer shapes, binding, verktøy og UI
  main.js           starter rutingen og lager globalThis.ArchiMate4
  routing.js        når og hvordan relasjonene rutes (automatisk, under dragning, manuelt)
  model/            ren logikk uten tldraw: elementtyper, notasjon, validering, geometri, ruting
  shapes/           ShapeUtil og BindingUtil for elementer og relasjoner
  tools/            relasjonsverktøyet
  ui/               palett, koblingshåndtak, menyer og paneler
  actions.js        opprette og endre elementer og relasjoner (deles av UI, verktøy og agenter)
  agentApi.js       globalThis.ArchiMate4
src/convert/        Exchange Format og XML (ren logikk)
data/               relasjonstabell (B.5), kilde for model/relationships.js
scripts/            CLI-er: archimate, install-board, lint, export-exchange, import-exchange, build-data, bench-routing
  lib/              lesing av .tldraw/.tldr og kall mot tldraw-serveren
  windows/          oppsett (npm run setup) og snarveien «ArchiMate i tldraw»
examples/           alle-elementer.tldraw: galleri med alle elementer, relasjoner og junctions
test/               node:test
docs/               funn fra fase 0
```

## Datamodell

Semantikken ligger i shapen, uavhengig av utseendet:

```ts
// element (archimate-element)
props: { elementType: 'Process', name: '…', layer: 'application', w, h }   // elementType er en av de 42 ArchiMate 4-typene, AndJunction/OrJunction eller Note
meta:  { archimateType: 'Process', elementId: 'id-…', layer: 'application',
         // når elementet ligger nestet i et annet (shapens parentId): relasjonen fra forelder til barn
         nesting?: { relType: 'Composition', relationshipId: 'id-…' } }

// relasjon (archimate-relation). Endene er bindinger av typen archimate-rel med terminal start/end
props: { relType: 'Serving', name: '', route: 'orthogonal' | 'straight', points, waypoints, nameOffset,
         sourceMult: '', targetMult: '',                       // multiplicity: '1', '0..1', '1..*', '*'
         accessType: 'write' | 'read' | 'readwrite' | 'access',   // Access
         strength: '' | '++' | '+' | '0' | '-' | '--',          // Influence
         directed: false }                                       // Association
meta:  { relType: 'Serving', relationshipId: 'id-…' }
```

`props` er kilden. Notater (`Note`) og relasjonene til dem (alltid `Association`) bruker de samme shapene, men er ikke en del av modellen. `meta.archimateType` og `meta.layer` er kopier for lesere som bare ser på `meta`. `points` er avledet av rutingen. `waypoints` er manuelle knekkpunkter, og en tom liste betyr automatisk ruting. Validator, eksport og agenter leser semantikken, ikke utseendet.

## Lisens

Apache-2.0, se [LICENSE](LICENSE). Relasjonstabellen i `data/relationships.json` er hentet fra ArchiMate 4-spesifikasjonen (The Open Group), Appendix B.5.
