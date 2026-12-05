// Delt UI-tilstand mellom palett, verktøy og koblingshåndtak (samme modulgraf som config.js).
import { atom } from 'tldraw'

export const relTypeAtom = atom('archimate.relType', 'Serving')
export const messageAtom = atom('archimate.message', { text: '', kind: 'info' })

// Åpen meny etter en koblingsdragning, eller null.
// { kind: 'relation', x, y, sourceId, targetId } | { kind: 'element', x, y, sourceId, page }
// | { kind: 'nesting', x, y, parentId, childIds }
// x, y er viewport-koordinater; page er sidekoordinater.
export const menuAtom = atom('archimate.menu', null)

// Elementer som nettopp er dratt inn i et annet element og venter på valg av relasjon.
// { parentId, childIds } | null. Menyen åpnes når dragningen er ferdig.
export const pendingNestAtom = atom('archimate.pendingNest', null)

export function say(text, kind = 'info') {
	messageAtom.set({ text, kind })
}
