# TLDRAW-ArchiMate4

Mål: tegne korrekte ArchiMate 4-diagrammer i [tldraw](https://tldraw.dev), med riktige elementer og riktig utseende, riktige relasjoner og gyldige koblinger. Diagrammene skal også være maskinlesbare, slik at LLM-agenter kan lage, validere og endre dem.

Prosjektet er et alternativ og et supplement til den eksisterende draw.io-forken (`C:\Repositories\drawio-desktop`) og skillsene `archimate4-semantics` og `archimate4-drawio-styles`.

Status: planlegging. Se [TODO.md](TODO.md).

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
meta: { archimateType: 'Role', elementId: 'id-…', layer: 'business', specialization?: 'Business Role' }
// relasjon
meta: { relType: 'Serving', relationshipId: 'id-…', accessType?: 'read' | 'write' | 'readwrite' | 'access', influenceStrength?: string }
```

Validator, eksport og agenter jobber mot `meta`, ikke mot hvordan elementet ser ut.

## Status for avklaringene

Fase 0 er ferdig, se [docs/fase0-funn.md](docs/fase0-funn.md):
- tldraw Desktop støtter egne shapes og bindinger via board-scripts (`script/config.js`). Det er verifisert med `spikes/spike-01`.
- En egen SDK-app krever lisensnøkkel i produksjon. Board-scripts gjør ikke det.
- Anbefalt plattform for fase 1 og 2 er board-scripts i tldraw Desktop. Beslutningen gjenstår.
