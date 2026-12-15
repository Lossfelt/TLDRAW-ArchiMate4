// Nesting i UI: åpner relasjonsmenyen når et element er sluppet inni et annet,
// og lager menyvalgene (gyldige relasjoner fra forelder til barn, eller ta ut igjen).
import { useEditor, useValue } from 'tldraw'
import { shapeLabel } from '../model/elements.js'
import { createElement as h, useEffect } from 'react'
import { menuAtom, pendingNestAtom, say } from '../state.js'
import { nestingChoicesFor, setNesting, unnest } from '../actions.js'
import { RELATION_INFO, tooltip } from '../model/descriptions.js'

/** Venter til dragningen er ferdig, og åpner da menyen ved det nestede elementet. */
export function NestingWatcher() {
	const editor = useEditor()
	const pending = useValue('archimate.pendingNest', () => pendingNestAtom.get(), [])
	const dragging = useValue('archimate.dragging', () => editor.isIn('select.translating'), [editor])
	useEffect(() => {
		if (!pending || dragging) return
		pendingNestAtom.set(null)
		const kids = pending.childIds.map((id) => editor.getShape(id)).filter((k) => k && k.parentId === pending.parentId)
		if (!kids.length) return
		const b = editor.getShapePageBounds(kids[0])
		const at = editor.pageToViewport({ x: b.maxX, y: b.minY })
		menuAtom.set({ kind: 'nesting', x: at.x, y: at.y, parentId: pending.parentId, childIds: kids.map((k) => k.id) })
	}, [pending, dragging])
	return null
}

/** Menyvalg for nesting. `item` og stilene kommer fra connectMenu. */
export function nestingItems(editor, menu, { item, TITLE }) {
	const parent = editor.getShape(menu.parentId)
	const kids = menu.childIds.map((id) => editor.getShape(id)).filter(Boolean)
	if (!parent || !kids.length) return [h('div', { key: 'x', style: TITLE }, 'Elementet finnes ikke lenger')]
	const name = shapeLabel
	const what = kids.length === 1 ? name(kids[0]) : `${kids.length} elementer`
	const choices = nestingChoicesFor(editor, menu.parentId, menu.childIds)
	const done = (fn) => () => {
		fn()
		menuAtom.set(null)
	}
	return [
		h('div', { key: 't', style: { ...TITLE, fontWeight: 'bold' } }, `Nesting: ${name(parent)} → ${what}`),
		...(choices.length
			? choices.map((c) =>
				item(c.relType, c.relType, c.status === 'derived' ? 'utledet' : '', done(() => setNesting(editor, menu.childIds, c.relType)), null, tooltip(c.relType, RELATION_INFO[c.relType]))
			)
			: [h('div', { key: 'n', style: TITLE }, 'Ingen gyldige relasjoner for nesting')]),
		h('div', { key: 'sep', style: { borderTop: '1px solid #eee', margin: '4px 0' } }),
		item('out', 'Ta ut igjen', '', done(() => cancelNesting(editor, menu)), null, 'Legg elementet tilbake på siden uten nesting'),
	]
}

/** Avbrutt nesting: elementet tas ut, så det aldri ligger nestet uten relasjon. */
export function cancelNesting(editor, menu) {
	const missing = menu.childIds.filter((id) => !editor.getShape(id)?.meta?.nesting)
	if (!missing.length) return
	unnest(editor, missing)
	say('Ingen relasjon valgt: elementet ble tatt ut igjen', 'warn')
}
