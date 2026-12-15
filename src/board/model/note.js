// Notater, som «Note» i Archi, kobles til elementer med Association. Notatet og koblingene
// til det hører til visningen, ikke ArchiMate-modellen: koblingene kjennes igjen på at en av
// endene er et notat, og lint, junction-sjekken og Exchange-modellen ser bort fra dem.
// Exchange Format skriver dem som Label-noder og Line-koblinger. Ren logikk.

export const NOTE = 'Note'
export const NOTE_RELATION = 'Association'
// Koblinger fra v0.17.0, gjøres om til Association når lerretet åpnes (main.js).
export const LEGACY_CONNECTION = 'Connection'
export const NOTE_DEF = { domain: 'note', label: 'Note', outline: 'note', icon: null }
// Oransje, så notatet ikke forveksles med Business (gul) eller Strategy (lys brun).
export const NOTE_FILL = '#ffc285'

export const isNote = (type) => type === NOTE

/** Valg når en av endene er et notat: bare Association. Ellers null (vanlig validering). */
export function noteChoices(sourceType, targetType) {
	return isNote(sourceType) || isNote(targetType) ? [{ relType: NOTE_RELATION, status: 'direct' }] : null
}
