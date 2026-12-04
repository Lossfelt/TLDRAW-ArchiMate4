// Delt UI-tilstand mellom palett, verktøy og koblingshåndtak (samme modulgraf som config.js).
import { atom } from 'tldraw'

export const relTypeAtom = atom('archimate.relType', 'Serving')
export const messageAtom = atom('archimate.message', { text: '', kind: 'info' })

// Åpen meny etter en koblingsdragning, eller null.
// { kind: 'relation', x, y, sourceId, targetId } | { kind: 'element', x, y, sourceId, page }
// x, y er viewport-koordinater; page er sidekoordinater.
export const menuAtom = atom('archimate.menu', null)

export function say(text, kind = 'info') {
	messageAtom.set({ text, kind })
}
