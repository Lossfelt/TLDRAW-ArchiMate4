# Instruksjoner for agenter

Les [README.md](README.md) for mål og arkitektur, og [TODO.md](TODO.md) for plan og status.

## Kilder

- ArchiMate-semantikk: bruk skillen `archimate4-semantics` (ArchiMate 4-spesifikasjonen, april 2026). Ikke gjett hvilke relasjoner som er gyldige.
- Visuell referanse: skillen `archimate4-drawio-styles` og [draw.io-forken](https://github.com/Lossfelt/drawio-desktop)
- tldraw-API: https://tldraw.dev/docs. Sjekk versjon før du bruker API-er, siden de endres mellom major-versjoner.
- Live canvas: skillen `tldraw-offline`

## Prinsipper

- Semantikken ligger i shapen, ikke i utseendet: type, lag og varianter i `props`, ID-er og nesting i `meta` (se README, Datamodell). Utseendet utledes fra semantikken, aldri omvendt.
- Relasjonstabellen er data (JSON) som er generert eller hentet fra spesifikasjonen. Den skal ikke være hardkodet logikk spredt rundt i koden.
- Små, testbare steg. Validator og konvertere skal ha enhetstester.
- Skill tydelig mellom det som er verifisert mot spesifikasjonen eller tldraw-dokumentasjonen og det som er antatt. Antakelser føres i TODO.md under «Åpne spørsmål».

## Verktøy

- Node 22+ og npm, uten avhengigheter så langt. Tester: `npm test` (node:test). Board-koden er ren JS (ESM, `createElement` i stedet for JSX), fordi board-scripts ikke har noe byggesteg.
- Ren logikk ligger i `src/board/model/` og importerer ikke `tldraw`, slik at den kan testes i Node. Alt som bruker `tldraw` eller `react`, ligger i `shapes/`, `tools/` og `ui/`.
- `src/board/model/relationships.js` genereres med `npm run build:data`. En test feiler hvis den ikke er i synk.
- Ikke installer globale verktøy uten å spørre brukeren.
- `tq` fra Git Bash: sett `MSYS_NO_PATHCONV=1` og bruk stien `C:/Users/<bruker>/skills/tldraw-offline/tq.mjs`. Ellers gjør Git Bash om `/api/...` til en Windows-sti.
- Board-scriptet redigeres i `src/board/` og installeres med `npm run archimate -- <docnavn>` (eller `npm run install-board`). Rediger aldri boardets `scriptDir` direkte. Endres props på en shape, må eksisterende shapes migreres eller slettes først.
