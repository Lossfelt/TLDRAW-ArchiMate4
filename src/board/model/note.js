// Notater og koblinger til dem, som «Note» og «Connection» i Archi. De hører til
// visningen, ikke ArchiMate-modellen: de valideres ikke mot B.5, lint og junction-sjekken
// ser bort fra dem, og Exchange Format skriver dem som Label-noder og Line-koblinger.
// Ren logikk.

export const NOTE = 'Note'
export const CONNECTION = 'Connection'
export const NOTE_DEF = { domain: 'note', label: 'Note', outline: 'note', icon: null }
export const NOTE_FILL = '#fff7b8'

export const isNote = (type) => type === NOTE
export const isConnection = (relType) => relType === CONNECTION

/** Valg når en av endene er et notat: bare Connection. Ellers null (vanlig validering). */
export function noteChoices(sourceType, targetType) {
	return isNote(sourceType) || isNote(targetType) ? [{ relType: CONNECTION, status: 'direct' }] : null
}
