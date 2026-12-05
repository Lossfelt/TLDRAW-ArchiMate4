---
name: "archimate4-tldraw"
description: "Use when creating, editing, reviewing, linting or exporting ArchiMate 4 diagrams in tldraw Desktop (tldraw office), including turning an open canvas into an ArchiMate diagram. Gives the ArchiMate4 API that the board script exposes to /exec, a build workflow, and the CLI for lint and Open Group Exchange Format. For which element or relationship to choose, see archimate4-semantics. For the tldraw server itself (ports, tokens, /exec, screenshots), see tldraw-offline."
---

# ArchiMate 4 i tldraw Desktop

Biblioteket er et board-script (repoet `TLDRAW-ArchiMate4`). Det tegner alle 42 elementtypene, junctions og de elleve relasjonstypene, validerer mot spesifikasjonens Appendix B.5 og ruter relasjonene automatisk. I hvert lerret der det er installert, legger det ut `globalThis.ArchiMate4`, som `/exec`-snippets kan kalle. Bruk det i stedet for å lage shape-poster for hånd: grensesnittet validerer, setter riktige props og meta og lager bindingene.

Grunnleggende serverbruk (port, token, `tq.mjs`, `/exec`, skjermbilder, `helpers.saveDoc()`) står i skillen `tldraw-offline`. Valg av element og relasjon står i `archimate4-semantics`.

## 1. Gjør lerretet klart

```bash
export MSYS_NO_PATHCONV=1   # Git Bash på Windows: ellers blir /api/... gjort om til en filsti
TQ="$USERPROFILE/skills/tldraw-offline/tq.mjs"   # Windows-form, virker også med MSYS_NO_PATHCONV
node "$TQ" POST /api/doc/DOC_ID/exec 'return globalThis.ArchiMate4?.version ?? null'
```

- Gir det et versjonsnummer, er biblioteket installert.
- Gir det `null`, installerer du det i lerretet brukeren mener: `node "$LOCALAPPDATA/TLDRAW-ArchiMate4/scripts/archimate.mjs" "<docnavn eller doc-id>"`. Uten argument brukes lerretet brukeren sist var i. Er biblioteket utdatert, oppdateres det. Skriptet rører ikke lerreter med et annet board-script, og det som alt er tegnet, blir liggende. Vent ett sekund og sjekk versjonen på nytt.
- Finnes ikke `%LOCALAPPDATA%\TLDRAW-ArchiMate4`, er oppsettet ikke kjørt på maskinen. Be brukeren kjøre `npm run setup` i repoet.
- Trenger du et nytt lerret, lag det med `POST /api/docs/create` (se `tldraw-offline`) og installer deretter.

Brukeren kan selv gjøre det samme med hurtigtasten Ctrl+Alt+A.

## 2. Grensesnittet `ArchiMate4`

Alle metoder virker på gjeldende side. Ugyldige valg kaster `Error` med en melding som lister de gyldige alternativene. Id-er er tldraw shape-id-er (`shape:...`).

| Metode | Hva den gjør |
|---|---|
| `types()` | `{elements, relations, layers, accessTypes, influenceStrengths}` |
| `add(type, {x, y, name, layer, w, h, parent, nesting})` | Lager et element og returnerer id. `x`/`y` er øverste venstre hjørne i sidekoordinater, eller relativt til `parent`. Med `parent` nestes elementet, med `nesting` som relasjon eller første gyldige |
| `relate(sourceId, targetId, relType, {accessType, strength, directed, route})` | Lager en relasjon hvis den er gyldig etter B.5 (og §5.5 for junctions). Returnerer id |
| `choices(sourceId, targetId)` | Gyldige relasjoner: `[{relType, status: 'direct' \| 'derived'}]` |
| `nest(parentId, childIds, relType?)` | Legger eksisterende elementer inni en forelder. Forelderen vokser så barna får plass |
| `nestChoices(parentId, childIds)` / `unnest(childIds)` | Gyldige nesting-relasjoner, eller ta ut igjen |
| `retype(relationId, relType, reverse?)` | Bytter type på en relasjon, og snur den hvis `reverse` |
| `elements()` / `relations()` | `[{id, type, layer, name, parentId}]` og `[{id, relType, sourceId, targetId}]` |
| `find(name)` | Id til første element med navnet, eller `null` |
| `lint()` | Samme regler som CLI-en: `[{severity, code, message, shapeId, pageId}]` |
| `autoRoute(on?)` | Leser eller setter automatisk ruting for dokumentet (bryteren i rutingpanelet) |
| `routePage({all?})` | Ruter siden på nytt som én handling brukeren kan angre. `all: true` fjerner også manuelle knekkpunkter |

Elementtyper (nøklene i B.5): ApplicationComponent ApplicationInterface Artifact Assessment BusinessActor BusinessInterface BusinessObject Capability Collaboration CommunicationNetwork CourseofAction DataObject Deliverable Device DistributionNetwork Driver Equipment Event Facility Function Goal Grouping Location Material Meaning Node Outcome Path Plateau Principle Process Product Requirement Resource Role Service Stakeholder SystemSoftware TechnologyInterface Value ValueStream WorkPackage, pluss AndJunction og OrJunction.

- **Generiske typer i v4:** Role, Collaboration, Process, Function, Event, Service og Path er felles for alle lag. Det finnes ingen BusinessProcess eller ApplicationService. Laget angis med `layer`: `business`, `application`, `technology`, `strategy`, `motivation`, `implementation` eller `common`. Standard er `business` for de generiske typene. Laget styrer fargen og forteller leseren hvilket lag elementet hører til.
- **Skrivemåte:** `CourseofAction` har liten o.
- **Varianter:** `accessType` er `write` (standard), `read`, `readwrite` eller `access` (uspesifisert). `strength` for Influence er `''`, `'++'`, `'+'`, `'0'`, `'-'` eller `'--'`. `directed: true` gir rettet Association. `route` er `'orthogonal'` (standard) eller `'straight'`.
- **Størrelser:** Elementer er 160×70 og Grouping 320×200 (legges bakerst). Junctions er 18×18, og x/y er da hjørnet, så trekk fra 9 for å sentrere.
- **Utledet:** Status `derived` betyr at relasjonen er tillatt som utledet etter B.5. Den tegnes på vanlig måte, og lint gir et info-funn.

## 3. Bygg et diagram

1. Velg elementer og relasjoner med `archimate4-semantics`. Si fra om tolkninger du er usikker på.
2. Planlegg plasseringen før du skriver kode. Det finnes ikke automatisk layout. En vanlig oppstilling er lag ovenfra og ned: motivasjon og strategi, forretning, applikasjon, teknologi, implementering. Bruk omtrent 200 px mellom kolonner og 130 px mellom rader. Legg elementer som skal relateres, nær hverandre, og la det være luft mellom radene til linjene.
3. Gjør forelderen stor nok fra start når du nester. Den vokser selv om barna ikke får plass, og kan da dekke naboer.
4. Bygg alt i én snippet, og samle feil i stedet for å stoppe på den første. Er automatisk ruting på, rutes hele siden etter hver relasjon. Det blir tregt fra noen titalls relasjoner, så slå den av mens du bygger, rut siden én gang og sett den tilbake slik brukeren hadde den:

```js
const A = ArchiMate4, errors = [], wasAuto = A.autoRoute()
A.autoRoute(false)
const tryDo = (f) => { try { return f() } catch (e) { errors.push(e.message) } }
const crm = A.add('ApplicationComponent', { x: 0, y: 300, name: 'CRM', w: 400, h: 180 })
const fn = A.add('Function', { parent: crm, x: 20, y: 50, name: 'Kundeoppfølging', layer: 'application' })
const svc = A.add('Service', { x: 40, y: 80, name: 'Kundeinfo', layer: 'application' })
const obj = A.add('DataObject', { x: 520, y: 350, name: 'Kunde' })
tryDo(() => A.relate(fn, svc, 'Realization'))
tryDo(() => A.relate(fn, obj, 'Access', { accessType: 'read' }))
A.routePage()
A.autoRoute(wasAuto)
editor.zoomToFit()
await helpers.saveDoc()
return { errors, lint: A.lint().filter((l) => l.severity !== 'info') }
```

5. Kontroller resultatet:
   - `lint()` skal ikke gi `error`.
   - Ta et skjermbilde (`api.getScreenshot`) og se etter elementer som overlapper, navn som ikke får plass, og linjer som går gjennom elementer. Rutingen går rundt elementer når det er plass, men trange oppsett gir rotete linjer.
   - Rett opp ved å flytte elementer, ikke ved å legge inn knekkpunkter.
6. Lagre med `helpers.saveDoc()` hvis dokumentet har en `filePath`.

## 4. Endre et eksisterende diagram

- **Finn:** Bruk `elements()`, `relations()` eller `find('navn')`. Navn kan inneholde linjeskift, men `find` normaliserer mellomrom.
- **Endre navn, størrelse eller lag:**
  ```js
  editor.updateShape({ id, type: 'archimate-element', props: { name, w, h, layer } })
  ```
  Bytt ikke `elementType` på denne måten, for relasjonene blir ikke validert på nytt. Lag heller et nytt element og flytt relasjonene.
- **Flytt:** `editor.updateShape({ id, type: 'archimate-element', x, y })`. Relasjonene rutes på nytt av seg selv.
- **Slett:** `editor.deleteShapes([id])`. Relasjoner til et slettet element slettes også.
- **Endre relasjonstype:** `retype`. Gyldige typer i begge retninger får du med `choices(a, b)` og `choices(b, a)`.
- **Andres lerreter:** Les før du skriver, og ikke slett noe du ikke har laget. Gjelder særlig delte lerreter (`shared: true`).

## 5. Lagrede filer og Exchange Format (CLI)

Kommandoene kjører fra `%LOCALAPPDATA%\TLDRAW-ArchiMate4`, eller fra repoet med `npm run <navn> --`:

```bash
L="$LOCALAPPDATA/TLDRAW-ArchiMate4/scripts"
node "$L/lint.mjs" fil.tldraw [--json] [--verbose]   # exit 1 ved feil. Leser det som er lagret
node "$L/export-exchange.mjs" fil.tldraw [ut.xml]    # Open Group Exchange Format 3.1
node "$L/import-exchange.mjs" modell.xml [--name navn] [--dir mappe] [--dry-run]   # nytt lerret
```

- **Versjon:** Exchange Format finnes bare for ArchiMate 3.1/3.2. Eksporten skriver v4-type og lag som egenskaper når 3.1 ikke kan uttrykke dem. Importen gjør v3-typer om etter Appendix E.4 og skriver en rapport. Vis rapporten til brukeren.
- **Avgrensning:** Importen tar bare med det som ligger i views. Bendpoints ignoreres, og relasjonene rutes på nytt.

## 6. Postformat (til lesing av filer og feilsøking)

- **Element:** `type: 'archimate-element'`, `props: {elementType, layer, name, w, h}` og `meta: {archimateType, elementId, layer, nesting?, properties?, documentation?}`. `meta.nesting = {relType, relationshipId}` er relasjonen fra forelderen (`parentId`) til elementet.
- **Relasjon:** `type: 'archimate-relation'`, `props: {relType, route, points, waypoints, accessType, strength, directed}` og `meta: {relType, relationshipId}`. `points` er avledet av rutingen, så sett dem aldri selv.
- **Bindinger:** to stykker av typen `'archimate-rel'` fra relasjonen til elementene, med `props.terminal` lik `'start'` (kilde) eller `'end'` (mål).
- **Ruting:** med automatisk ruting på rutes hele siden etter hver endring, og under dragning bare relasjonene til det som dras. Med den av beholder linjene formen, og bare endene følger med. Bryteren lagres i dokumentets `meta.archimateAutoRoute`. Bare gjeldende side rutes. Andre sider rutes når de vises, og på delte lerreter er det bare verten som ruter.
