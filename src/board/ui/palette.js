// Palett til venstre på canvas: elementtyper, relasjonstyper og meldinger.
import { useEditor, useValue, stopEventPropagation, createShapeId } from 'tldraw'
import { createElement as h } from 'react'
import { ELEMENT_TYPES, fillFor, defaultLayer } from '../model/elements.js'
import { RELATION_TYPES } from '../model/notation.js'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { RELATION_TOOL } from '../tools/relationTool.js'
import { relTypeAtom, messageAtom, say } from '../state.js'

export const LIB_VERSION = '0.1.0'

const PANEL = {
	position: 'absolute',
	top: 56,
	left: 8,
	width: 190,
	maxHeight: 'calc(100% - 140px)',
	overflowY: 'auto',
	background: '#fff',
	border: '1px solid #ccc',
	borderRadius: 8,
	padding: 8,
	fontFamily: 'Arial, sans-serif',
	fontSize: 12,
	pointerEvents: 'all',
	boxShadow: '0 1px 4px rgba(0,0,0,.15)',
}
const BTN = { display: 'block', width: '100%', textAlign: 'left', margin: '2px 0', padding: '4px 6px', border: '1px solid #aaa', borderRadius: 4, cursor: 'pointer', fontSize: 12 }
const MSG_COLOR = { info: '#333', warn: '#8a5a00', error: '#d40000' }

function addElement(editor, elementType) {
	const c = editor.getViewportPageBounds().center
	const id = createShapeId()
	const layer = defaultLayer(elementType)
	editor.createShape({
		id,
		type: ELEMENT_SHAPE,
		x: c.x - 80,
		y: c.y - 35,
		props: { elementType, layer, name: '' },
		meta: { archimateType: elementType, elementId: `id-${id.slice(6)}`, layer },
	})
	editor.setCurrentTool('select')
	editor.select(id)
	say(`${ELEMENT_TYPES[elementType].label} lagt til. Dobbeltklikk for å gi navn.`)
}

export function Palette() {
	const editor = useEditor()
	const relType = useValue('relType', () => relTypeAtom.get(), [])
	const msg = useValue('msg', () => messageAtom.get(), [])
	const tool = useValue('tool', () => editor.getCurrentToolId(), [editor])

	const elementButtons = Object.entries(ELEMENT_TYPES).map(([type, def]) =>
		h('button', { key: type, style: { ...BTN, background: fillFor(type, defaultLayer(type)) }, onClick: () => addElement(editor, type) }, def.label)
	)
	const relationButtons = RELATION_TYPES.map((t) => {
		const active = tool === RELATION_TOOL && relType === t
		return h(
			'button',
			{
				key: t,
				style: { ...BTN, background: active ? '#cfe3ff' : '#fff', fontWeight: active ? 'bold' : 'normal' },
				onClick: () => {
					relTypeAtom.set(t)
					editor.setCurrentTool(RELATION_TOOL)
					say(`${t}: dra fra kilde til mål`)
				},
			},
			t
		)
	})

	return h(
		'div',
		{ style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('div', { style: { fontWeight: 'bold', marginBottom: 4 } }, `ArchiMate 4 (v${LIB_VERSION})`),
		h('div', { style: { color: '#666', margin: '6px 0 2px' } }, 'Elementer'),
		...elementButtons,
		h('div', { style: { color: '#666', margin: '8px 0 2px' } }, 'Relasjoner'),
		...relationButtons,
		msg.text && h('div', { style: { marginTop: 8, color: MSG_COLOR[msg.kind], whiteSpace: 'normal' } }, msg.text)
	)
}
