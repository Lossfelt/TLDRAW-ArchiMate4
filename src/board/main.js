// Kjører når lerretet åpnes: ruting av relasjoner (routing.js), opprydding i nesting og
// grensesnittet globalThis.ArchiMate4 for agenter og panelene.
import { DefaultFontStyle } from 'tldraw'
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { createAgentApi } from './agentApi.js'
import { startRouting } from './routing.js'
import { LEGACY_CONNECTION, NOTE_RELATION } from './model/note.js'
import { RELATION_SHAPE } from './shapes/relationShape.js'

export { rerouteAll } from './routing.js'

// Nesting-relasjonen (meta.nesting) gjelder bare så lenge elementet ligger i et element.
// tldraw kan selv flytte barn ut (f.eks. når de ikke lenger overlapper forelderen).
function staleNesting(editor, shape) {
	return shape.type === ELEMENT_SHAPE && shape.meta?.nesting && editor.getShape(shape.parentId)?.type !== ELEMENT_SHAPE
}

function clearStaleNesting(editor, shapes) {
	const updates = shapes
		.filter((s) => staleNesting(editor, s))
		.map((s) => ({ id: s.id, type: s.type, meta: { ...s.meta, nesting: null } }))
	if (updates.length) editor.updateShapes(updates)
}

export default function ({ editor, signal, app }) {
	// På delte boards ruter bare verten, så klientene ikke skriver om hverandre.
	const host = !(app?.board && app.board.isHost === false)
	const routing = host ? startRouting(editor, signal) : null

	// Hvert lerret har sitt eget vindu, så én global per lerret.
	// Tekst, notater og figurer fra tldraw får Sans i stedet for håndskriftsfonten «Draw».
	// Velger brukeren en annen font, beholdes den.
	if (editor.getStyleForNextShape(DefaultFontStyle) === 'draw') editor.setStyleForNextShapes(DefaultFontStyle, 'sans', { history: 'ignore' })

	globalThis.ArchiMate4 = createAgentApi(editor, routing)
	signal.addEventListener('abort', () => delete globalThis.ArchiMate4)
	if (!host) return

	const off = editor.sideEffects.registerAfterChangeHandler('shape', (prev, next) => {
		if (prev.parentId !== next.parentId && staleNesting(editor, next)) clearStaleNesting(editor, [next])
	})
	signal.addEventListener('abort', off)
	const allShapes = editor.getPages().flatMap((p) => [...editor.getPageShapeIds(p)].map((id) => editor.getShape(id)))
	clearStaleNesting(editor, allShapes.filter(Boolean))
	// Koblinger til notater het Connection i v0.17.0.
	const legacy = allShapes.filter((s) => s?.type === RELATION_SHAPE && s.props.relType === LEGACY_CONNECTION)
	if (legacy.length) {
		const relType = NOTE_RELATION
		editor.run(() => editor.updateShapes(legacy.map((s) => ({ id: s.id, type: s.type, props: { relType }, meta: { ...s.meta, relType } }))), { history: 'ignore' })
	}
}
