// Menyer etter koblingsdragning: gyldige relasjoner, eller elementtype for nytt mål.
import { stopEventPropagation } from 'tldraw'
import { createElement as h } from 'react'
import { ELEMENT_TYPES, fillFor, defaultLayer } from '../model/elements.js'
import { JUNCTION_TYPES } from '../model/junction.js'
import { addElement, createRelation, relationChoicesFor, newTargetChoices } from '../actions.js'
import { menuAtom } from '../state.js'

const MENU = {
	position: 'absolute', minWidth: 180, maxHeight: 320, overflowY: 'auto', background: '#fff', border: '1px solid #bbb',
	borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,.2)', padding: 4, fontFamily: 'Arial, sans-serif', fontSize: 12,
	pointerEvents: 'all',
}
const ITEM = { display: 'flex', justifyContent: 'space-between', gap: 8, padding: '5px 8px', cursor: 'pointer', borderRadius: 4 }
const TITLE = { padding: '4px 8px', color: '#666', fontSize: 11 }

function item(key, label, hint, onClick, swatch) {
	return h(
		'div',
		{
			key,
			style: ITEM,
			onClick,
			onMouseEnter: (e) => (e.currentTarget.style.background = '#eef4ff'),
			onMouseLeave: (e) => (e.currentTarget.style.background = ''),
		},
		h('span', null, swatch && h('span', { style: { display: 'inline-block', width: 10, height: 10, marginRight: 6, border: '1px solid #000', background: swatch } }), label),
		hint && h('span', { style: { color: '#888', fontStyle: 'italic' } }, hint)
	)
}

function relationItems(editor, menu) {
	const source = editor.getShape(menu.sourceId)
	const target = editor.getShape(menu.targetId)
	if (!source || !target) return [h('div', { key: 'x', style: TITLE }, 'Elementet finnes ikke lenger')]
	const choices = relationChoicesFor(editor, source, target)
	const title = h('div', { key: 't', style: TITLE }, `${source.props.elementType} → ${target.props.elementType}`)
	if (!choices.length) return [title, h('div', { key: 'n', style: TITLE }, 'Ingen gyldige relasjoner')]
	return [
		title,
		...choices.map((c) =>
			item(c.relType, c.relType, c.status === 'derived' ? 'utledet' : '', () => {
				createRelation(editor, source, target, c.relType)
				menuAtom.set(null)
			})
		),
	]
}

function elementItems(editor, menu) {
	const source = editor.getShape(menu.sourceId)
	if (!source) return []
	const all = [...Object.entries(ELEMENT_TYPES), ...Object.entries(JUNCTION_TYPES).map(([t, d]) => [t, { ...d, domain: 'junction' }])]
	const choices = all.filter(([type]) => newTargetChoices(editor, source, type).length)
	return [
		h('div', { key: 't', style: TITLE }, 'Nytt element'),
		...choices.map(([type, def]) => {
			// Common-elementer arver laget til kilden.
			const layer = def.domain === 'common' ? source.props.layer || defaultLayer(type) : defaultLayer(type)
			return item(type, def.label, '', () => {
				const id = addElement(editor, type, menu.page, layer)
				menuAtom.set({ kind: 'relation', x: menu.x, y: menu.y, sourceId: source.id, targetId: id })
			}, fillFor(type, layer))
		}),
	]
}

export function ConnectMenu({ editor, menu }) {
	const close = (e) => {
		stopEventPropagation(e)
		menuAtom.set(null)
	}
	const items = menu.kind === 'relation' ? relationItems(editor, menu) : elementItems(editor, menu)
	return h(
		'div',
		{ style: { position: 'absolute', inset: 0, pointerEvents: 'all' }, onPointerDown: close, onContextMenu: close },
		h('div', { style: { ...MENU, left: menu.x + 4, top: menu.y + 4 }, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation }, ...items)
	)
}
