// Delt UI-tilstand mellom palett og verktøy (samme modulgraf som config.js).
import { atom } from 'tldraw'

export const relTypeAtom = atom('archimate.relType', 'Serving')
export const messageAtom = atom('archimate.message', { text: '', kind: 'info' })

export function say(text, kind = 'info') {
	messageAtom.set({ text, kind })
}
