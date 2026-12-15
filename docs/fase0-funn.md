# Fase 0: funn (2026-12-04)

## 1. Egne shapes og bindinger i tldraw Desktop: ja

Verifisert med `spikes/spike-01-custom-shape.tldraw` og koden i `spikes/spike-01/script/`. Spiken er fjernet fra repoet, men finnes i commit `f1490b2`.

- `script/config.js` registrerer egne `ShapeUtil` og `BindingUtil` per board. Kilde: tldraw Desktop-recipes `custom-shape-config-js` og `custom-binding-config-js` (via `api.recipes`).
- Element-shape (`archimate-element`): lagfarge og SVG-ikon øverst til høyre. Seks typer er testet.
- Relasjons-shape (`archimate-relation`) med egen binding (`archimate-rel`, `terminal: start|end`). Notasjonen blir korrekt for Assignment (prikk og fylt pil), Serving (åpen pil), Realization (stiplet linje og hul trekant) og Composition (fylt diamant ved kilden). Alle elleve relasjonstypene er definert i `NOTATION`, men bare disse fire er sett på skjerm.
- Relasjonen følger med når et element flyttes, og klippes mot kanten av elementet (`onAfterChangeToShape`).
- `toSvg()` må implementeres. Ellers klipper eksport og skjermbilder bort linjer og hoder som ligger utenfor geometrien.
- `helpers.getLints()` gir ingen funn.

### Begrensninger oppdaget
- **Scriptet ligger i hvert board.** Hver `.tldraw`-fil bærer sin egen kopi av koden. Uten scriptet vises shapene som inerte plassholdere. Vi trenger et installasjonsverktøy som kopierer biblioteket inn i boardet, og en versjon i `meta`.
- **Endrede props bryter eksisterende shapes.** Da jeg la til `layer`-propen, måtte boardet tømmes. Før vi har reelle diagrammer, trengs migrasjoner (`migrations` i ShapeUtil) eller en fast prop-modell.
- **Script-tillit.** README for tldraw Desktop nevner at script-digest «trustes på denne maskinen». Om andre maskiner må godkjenne scriptet når de åpner filen, er ikke testet.
- Fungerer bare i tldraw Desktop, ikke på tldraw.com.

## 2. Lisens for tldraw SDK (gjelder bare en egen SDK-app)

Kilde: https://tldraw.dev/community/license og https://tldraw.dev/pricing, lest 2026-12-04.

- «Under its default terms, the tldraw SDK license permits use only in development.»
- «The tldraw SDK will not work in production without a valid license key.»
- Alternativene er en 100-dagers prøvelisens, en kommersiell lisens med pris etter avtale, eller en hobbylisens for ikke-kommersielle prosjekter. Hobbylisensen tildeles etter skjønn og krever vannmerket «made with tldraw».
- Antakelse, ikke avklart: Intern bruk i Veterinærinstituttet regnes neppe som «hobby». En egen SDK-app i produksjon krever da trolig kommersiell lisens.

Board-scripts i tldraw Desktop bruker appens egen tldraw-instans. Lisenskravet over gjelder derfor ikke dem.

## 3. Relasjonstabell: finnes

`data/relationships.json` er kopiert fra `archimate4-semantics/references/b5/` (transkribert Appendix B.5, se README der for verifisering og kjente anomalier). Formatet er `{kilde: {mål: bokstaver}}`, med stor bokstav for direkte relasjon og liten for utledet. `g` dekker både aggregation og composition. Junctions og relasjoner til relasjoner (Table B-1) mangler.

Rask test mot spike-boardet, med `meta` lest ut via exec:

```
BusinessActor Assignment Role                  => Direkte
Role Assignment Process                        => Direkte
Service Serving Process                        => Direkte
ApplicationComponent Realization Service       => Utledet
Node Composition ApplicationComponent          => UGYLDIG
```

Den siste er en reell feil i testdiagrammet mitt. Valideringen fanger altså noe nyttig allerede nå.

## 4. ArchiMate 4-typer, ikke 3.x-typer

ArchiMate 4 har 42 elementtyper. Atferd og roller er generiske Common-elementer (`Role`, `Process`, `Function`, `Event`, `Service`, `Collaboration`, ...), ikke `BusinessRole` eller `ApplicationService`. Fargen etter lag er bare en konvensjon og har ingen semantikk (se `archimate4-semantics`, Common Domain). Datamodellen bruker derfor:

- `meta.archimateType`: en av de 42 nøklene i `data/relationships.json`
- `meta.layer`: hint for fargen (`business`, `application`, `technology`, `common`, ...)
- eventuelt `meta.specialization`, for eksempel «Business Role» (§14.2)

## Anbefaling om plattform

Bruk **board-scripts i tldraw Desktop** for fase 1 og 2:
- ingen lisensavklaring nødvendig
- agenter kan styre canvas direkte
- verifisert at alt vi trenger, fungerer

Vurder en egen SDK-app først hvis vi trenger distribusjon utenfor tldraw Desktop, nettleserbruk eller sentral versjonsstyring. Det krever lisensavklaring.

Beslutningen er brukerens. Se TODO.md.
