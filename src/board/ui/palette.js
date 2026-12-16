// Shape-picker til venstre: forhåndsvisninger gruppert etter domene, søk, klikk eller dra inn.
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h, useState, useRef } from 'react'
import { ELEMENT_TYPES, DOMAINS, defaultLayer, typeDef } from '../model/elements.js'
import { JUNCTION_TYPES } from '../model/junction.js'
import { NOTE } from '../model/note.js'
import { ELEMENT_INFO, RELATION_INFO, tooltip } from '../model/descriptions.js'
import { RELATION_TYPES } from '../model/notation.js'
import { ElementSvg } from '../shapes/elementSvg.js'
import { RELATION_TOOL } from '../tools/relationTool.js'
import { addElement } from '../actions.js'
import { relTypeAtom, messageAtom, say } from '../state.js'

export const LIB_VERSION = '0.18.0'

const PANEL = {
	position: 'absolute', top: 56, left: 8, width: 210, maxHeight: 'calc(100% - 140px)', overflowY: 'auto', overflowX: 'hidden',
	background: '#fff', border: '1px solid #ccc', borderRadius: 8, padding: 8, fontFamily: 'Arial, sans-serif',
	fontSize: 12, pointerEvents: 'all', boxShadow: '0 1px 4px rgba(0,0,0,.15)',
}
const HEADER = { color: '#666', margin: '8px 0 4px', fontWeight: 'bold', fontSize: 11 }
const GRID = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }
const TILE = { cursor: 'grab', textAlign: 'center', fontSize: 9, lineHeight: 1.1, color: '#333', userSelect: 'none', touchAction: 'none' }
const MINI = { w: 52, h: 30 }
const JUNCTION_MINI = 16
function mini(type, layer, scale = 1) {
	const w = MINI.w * scale
	const height = MINI.h * scale
	// Junctions er små sirkler: tegn dem i ekte størrelse, midt i ruten.
	const j = typeDef(type)?.outline === 'junction'
	const svg = j
		? h('div', { style: { position: 'absolute', left: (w - JUNCTION_MINI) / 2, top: (height - JUNCTION_MINI) / 2, width: JUNCTION_MINI, height: JUNCTION_MINI } },
			h(ElementSvg, { elementType: type, layer, w: JUNCTION_MINI, h: JUNCTION_MINI }))
		: h(ElementSvg, { elementType: type, layer, w, h: height })
	return h('div', { style: { position: 'relative', width: w, height, margin: '0 auto 2px' } }, svg)
}
const MSG_COLOR = { info: '#333', warn: '#8a5a00', error: '#d40000' }

function Tile({ editor, type, def, panelRef }) {
	const [ghost, setGhost] = useState(null)
	const start = useRef(null)
	const layer = defaultLayer(type)
	const finish = (e) => {
		const moved = start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 5
		start.current = null
		setGhost(null)
		const panel = panelRef.current?.getBoundingClientRect()
		const inPanel = panel && e.clientX >= panel.left && e.clientX <= panel.right && e.clientY >= panel.top && e.clientY <= panel.bottom
		if (moved && inPanel) return
		const at = moved ? editor.screenToPage({ x: e.clientX, y: e.clientY }) : editor.getViewportPageBounds().center
		const id = addElement(editor, type, at)
		editor.setCurrentTool('select')
		editor.select(id)
	}
	return h(
		'div',
		{
			style: TILE,
			title: tooltip(def.label, ELEMENT_INFO[type]),
			onPointerDown: (e) => {
				stopEventPropagation(e)
				try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
				start.current = { x: e.clientX, y: e.clientY }
			},
			onPointerMove: (e) => start.current && setGhost({ x: e.clientX, y: e.clientY }),
			onPointerUp: finish,
		},
		mini(type, layer),
		def.label,
		ghost && h('div', { style: { position: 'fixed', left: ghost.x - 40, top: ghost.y - 23, opacity: 0.7, pointerEvents: 'none', zIndex: 1000 } }, mini(type, layer, 1.6))
	)
}

function ElementPicker({ editor, query, panelRef }) {
	const q = query.trim().toLowerCase()
	const all = [...Object.entries(ELEMENT_TYPES), ...[...Object.keys(JUNCTION_TYPES), NOTE].map((t) => [t, typeDef(t)])]
	return [...DOMAINS, ['junction', 'Junctions'], ['note', 'Annet']].map(([domain, title]) => {
		const items = all.filter(([, d]) => d.domain === domain && d.label.toLowerCase().includes(q))
		if (!items.length) return null
		return h(
			'div',
			{ key: domain },
			h('div', { style: HEADER }, title),
			h('div', { style: GRID }, ...items.map(([type, def]) => h(Tile, { key: type, editor, type, def, panelRef })))
		)
	})
}

function RelationButtons({ editor }) {
	const relType = useValue('relType', () => relTypeAtom.get(), [])
	const tool = useValue('tool', () => editor.getCurrentToolId(), [editor])
	return h(
		'div',
		{ style: { ...GRID, gridTemplateColumns: '1fr 1fr', gap: 3 } },
		...RELATION_TYPES.map((t) => {
			const active = tool === RELATION_TOOL && relType === t
			return h(
				'button',
				{
					key: t,
					title: tooltip(t, RELATION_INFO[t]),
					style: { fontSize: 10, padding: '3px 4px', border: '1px solid #aaa', borderRadius: 4, cursor: 'pointer', background: active ? '#cfe3ff' : '#fff', fontWeight: active ? 'bold' : 'normal' },
					onClick: () => {
						relTypeAtom.set(t)
						editor.setCurrentTool(RELATION_TOOL)
						say(`${t}: dra fra kilde til mål`)
					},
				},
				t
			)
		})
	)
}

// Sammenfoldet eller ikke huskes for brukeren på denne maskinen, på tvers av lerreter.
const COLLAPSED_KEY = 'archimate.paletteCollapsed'
const readCollapsed = () => {
	try {
		return localStorage.getItem(COLLAPSED_KEY) === '1'
	} catch {
		return false
	}
}
const FOLD_BTN = { border: '1px solid #aaa', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: 12, padding: '1px 6px' }

export function Palette() {
	const editor = useEditor()
	const msg = useValue('msg', () => messageAtom.get(), [])
	const [query, setQuery] = useState('')
	const [collapsed, setCollapsedState] = useState(readCollapsed)
	const panelRef = useRef(null)
	const setCollapsed = (v) => {
		setCollapsedState(v)
		try {
			localStorage.setItem(COLLAPSED_KEY, v ? '1' : '0')
		} catch {}
	}
	const message = msg.text && h('div', { style: { marginTop: 8, color: MSG_COLOR[msg.kind], whiteSpace: 'normal' } }, msg.text)
	if (collapsed) {
		return h(
			'div',
			{ 'data-archimate-palette': '', style: { ...PANEL, width: 'auto', maxWidth: 210, padding: '5px 8px' }, onPointerDown: stopEventPropagation },
			h('button', { style: { ...FOLD_BTN, fontWeight: 'bold' }, title: 'Vis ArchiMate-paletten', onClick: () => setCollapsed(false) }, 'ArchiMate ›'),
			message
		)
	}
	return h(
		'div',
		{ ref: panelRef, 'data-archimate-palette': '', style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 } },
			h('b', null, `ArchiMate 4 (v${LIB_VERSION})`),
			h('button', { style: FOLD_BTN, title: 'Fold sammen paletten', onClick: () => setCollapsed(true) }, '‹')
		),
		h('input', {
			value: query,
			placeholder: 'Søk element …',
			onChange: (e) => setQuery(e.currentTarget.value),
			onKeyDown: (e) => e.stopPropagation(),
			style: { width: '100%', boxSizing: 'border-box', padding: '4px 6px', fontSize: 12, border: '1px solid #aaa', borderRadius: 4 },
		}),
		h(ElementPicker, { editor, query, panelRef }),
		h('div', { style: HEADER }, 'Relasjoner (eller dra fra håndtak på et element)'),
		h(RelationButtons, { editor }),
		message
	)
}
