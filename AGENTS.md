# Instruksjoner for agenter

Les [README.md](README.md) for mål og arkitektur, og [TODO.md](TODO.md) for plan og status.

## Kilder

- ArchiMate-semantikk: bruk skillen `archimate4-semantics` (ArchiMate 4-spesifikasjonen, april 2026). Ikke gjett hvilke relasjoner som er gyldige.
- Visuell referanse: skillen `archimate4-drawio-styles` og draw.io-forken i `C:\Repositories\drawio-desktop`
- tldraw-API: https://tldraw.dev/docs. Sjekk versjon før du bruker API-er, siden de endres mellom major-versjoner.
- Live canvas: skillen `tldraw-offline`

## Prinsipper

- All semantikk ligger i `shape.meta` (se README, Datamodell). Utseendet utledes fra semantikken, aldri omvendt.
- Relasjonstabellen er data (JSON) som er generert eller hentet fra spesifikasjonen. Den skal ikke være hardkodet logikk spredt rundt i koden.
- Små, testbare steg. Validator og konvertere skal ha enhetstester.
- Skill tydelig mellom det som er verifisert mot spesifikasjonen eller tldraw-dokumentasjonen og det som er antatt. Antakelser føres i TODO.md under «Åpne spørsmål».

## Verktøy

- Node/TypeScript. Velg pakkebehandler ved oppstart av fase 1, og dokumenter valget her.
- Ikke installer globale verktøy uten å spørre brukeren.
- `tq` fra Git Bash: sett `MSYS_NO_PATHCONV=1` og bruk stien `C:/Users/<bruker>/skills/tldraw-offline/tq.mjs`. Ellers gjør Git Bash om `/api/...` til en Windows-sti.
- Board-scriptet redigeres i `spikes/.../script/` (eller senere `src/`) og kopieres til boardets `scriptDir`. Endres props på en shape, må eksisterende shapes migreres eller slettes først.
