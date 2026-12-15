// Menyer etter koblingsdragning: gyldige relasjoner, eller elementtype for nytt mål.
import { stopEventPropagation } from 'tldraw'
import { createElement as h, useLayoutEffect, useRef, useState } from 'react'
import { ELEMENT_TYPES, defaultLayer } from '../model/elements.js'
import { ElementSymbol } from '../shapes/elementSymbol.js'
import { JUNCTION_TYPES } from '../model/junction.js'
import { NOTE, NOTE_DEF } from '../model/note.js'
import { ELEMENT_INFO, RELATION_INFO, tooltip } from '../model/descriptions.js'
import { addElement, createRelation, relationChoicesFor, newTargetChoices } from '../actions.js'
import { menuAtom } from '../state.js'
import { nestingItems, cancelNesting } from './nesting.js'

const MENU = {
	position: 'absolute', minWidth: 180, maxHeight: 'min(420px, calc(100% - 140px))', overflowY: 'auto', background: '#fff', border: '1px solid #bbb',
	borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,.2)', padding: 4, fontFamily: 'Arial, sans-serif', fontSize: 12,
	pointerEvents: 'all',
}
const ITEM = { display: 'flex', justifyContent: 'space-between', gap: 8, padding: '5px 8px', cursor: 'pointer', borderRadius: 4 }
const TITLE = { padding: '4px 8px', color: '#666', fontSize: 11 }
const MARGIN = 8

function item(key, label, hint, onClick, mark, title) {
	return h(
		'div',
		{
			key,
			title,
			style: ITEM,
			onClick,
			onMouseEnter: (e) => (e.currentTarget.style.background = '#eef4ff'),
			onMouseLeave: (e) => (e.currentTarget.style.background = ''),
		},
		h('span', { style: { display: 'flex', alignItems: 'center', gap: 6 } }, mark, label),
		hint && h('span', { style: { color: '#888', fontStyle: 'italic' } }, hint)
	)
}

function relationItems(editor, menu) {
	const source = editor.getShape(menu.sourceId)
	const target = editor.getShape(menu.targetId)
	if (!source || !target) return [h('div', { key: 'x', style: TITLE }, 'Elementet finnes ikke lenger')]
	// Vis gyldige relasjoner i begge retninger: dragningen bestemmer bare standardretningen.
	const name = (s) => s.props.name || s.props.elementType
	const section = (from, to, key) => {
		const choices = relationChoicesFor(editor, from, to)
		return [
			h('div', { key: key + 't', style: { ...TITLE, fontWeight: 'bold', borderTop: key === 'b' ? '1px solid #eee' : 'none', marginTop: key === 'b' ? 4 : 0 } }, `${name(from)} → ${name(to)}`),
			...(choices.length
				? choices.map((c) =>
					item(key + c.relType, c.relType, c.status === 'derived' ? 'utledet' : '', () => {
						createRelation(editor, from, to, c.relType)
						menuAtom.set(null)
					}, null, tooltip(c.relType, RELATION_INFO[c.relType]))
				)
				: [h('div', { key: key + 'n', style: TITLE }, 'Ingen gyldige relasjoner')]),
		]
	}
	return [...section(source, target, 'f'), ...section(target, source, 'b')]
}

function elementItems(editor, menu) {
	const source = editor.getShape(menu.sourceId)
	if (!source) return []
	const all = [...Object.entries(ELEMENT_TYPES), ...Object.entries(JUNCTION_TYPES).map(([t, d]) => [t, { ...d, domain: 'junction' }]), [NOTE, NOTE_DEF]]
	const choices = all.filter(([type]) => newTargetChoices(editor, source, type).length)
	return [
		h('div', { key: 't', style: TITLE }, 'Nytt element'),
		...choices.map(([type, def]) => {
			// Common-elementer arver laget til kilden.
			const layer = def.domain === 'common' ? source.props.layer || defaultLayer(type) : defaultLayer(type)
			return item(type, def.label, '', () => {
				const id = addElement(editor, type, menu.page, layer)
				menuAtom.set({ kind: 'relation', x: menu.x, y: menu.y, sourceId: source.id, targetId: id })
			}, h(ElementSymbol, { elementType: type, layer }), tooltip(def.label, ELEMENT_INFO[type]))
		}),
	]
}

// Området menyen kan bruke: canvas minus paletten til venstre og verktøylinjen i bunnen.
function freeArea(box) {
	const area = { left: MARGIN, top: MARGIN, right: box.width - MARGIN, bottom: box.height - MARGIN }
	const palette = document.querySelector('[data-archimate-palette]')?.getBoundingClientRect()
	if (palette?.width) area.left = Math.max(area.left, palette.right - box.left + MARGIN)
	const toolbar = document.querySelector('.tlui-main-toolbar__inner')?.getBoundingClientRect()
	if (toolbar?.height) area.bottom = Math.min(area.bottom, toolbar.top - box.top - MARGIN)
	return area
}

export function ConnectMenu({ editor, menu }) {
	const close = (e) => {
		stopEventPropagation(e)
		if (menu.kind === 'nesting') cancelNesting(editor, menu)
		menuAtom.set(null)
	}
	const items =
		menu.kind === 'relation' ? relationItems(editor, menu)
		: menu.kind === 'nesting' ? nestingItems(editor, menu, { item, TITLE })
		: elementItems(editor, menu)
	// Hold menyen innenfor canvas: flytt den til venstre/opp hvis den ville gått utenfor.
	const ref = useRef(null)
	const [pos, setPos] = useState({ left: menu.x + 4, top: menu.y + 4 })
	useLayoutEffect(() => {
		const el = ref.current
		const box = el?.parentElement?.getBoundingClientRect()
		if (!el || !box) return
		const area = freeArea(box)
		const w = el.offsetWidth
		const hgt = el.offsetHeight
		const left = menu.x + 4 + w > area.right ? Math.max(area.left, menu.x - 4 - w) : Math.max(area.left, menu.x + 4)
		const top = Math.max(area.top, Math.min(menu.y + 4, area.bottom - hgt))
		if (left !== pos.left || top !== pos.top) setPos({ left, top })
	}, [menu, items.length])
	return h(
		'div',
		{ style: { position: 'absolute', inset: 0, pointerEvents: 'all' }, onPointerDown: close, onContextMenu: close },
		h('div', { ref, style: { ...MENU, ...pos }, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation }, ...items)
	)
}
