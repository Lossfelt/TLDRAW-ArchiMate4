// Panel for et markert element, øverst på canvas: lag for Common-elementer (gir fargen
// og typen ved Exchange-eksport) og nesting-relasjonen når elementet ligger i et annet.
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h } from 'react'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { nestingChoicesFor, setNesting, unnest } from '../actions.js'
import { nestingStatus } from '../model/nesting.js'
import { hasLayerChoice, LAYER_FILL } from '../model/elements.js'
import TABLE from '../model/relationships.js'
import { RELATION_INFO, tooltip } from '../model/descriptions.js'
import { PANEL, ROW, LABEL, STATUS, button } from './relationPanel.js'

const LAYER_CHOICES = [
	['common', 'Common', 'Nøytral, uten lag'],
	['business', 'Business', 'Forretningslaget'],
	['application', 'Application', 'Applikasjonslaget'],
	['technology', 'Technology', 'Teknologilaget'],
]
const LAYER_NAME = { motivation: 'Motivation', strategy: 'Strategy', implementation: 'Implementation' }

/** Lag for et Common-element. Et lag utenfor standardvalgene (arvet fra kilden) vises også. */
function layerRow(editor, el) {
	const current = el.props.layer || 'common'
	const choices = LAYER_CHOICES.some(([l]) => l === current) ? LAYER_CHOICES : [...LAYER_CHOICES, [current, LAYER_NAME[current] ?? current, '']]
	const choose = (layer) => {
		if (layer === current) return
		editor.markHistoryStoppingPoint('archimate-layer')
		editor.updateShape({ id: el.id, type: ELEMENT_SHAPE, props: { layer }, meta: { ...el.meta, layer } })
	}
	const swatch = (layer) => h('span', { style: { display: 'inline-block', width: 8, height: 8, marginRight: 4, border: '1px solid #888', background: LAYER_FILL[layer] } })
	return h('div', { key: 'layer', style: ROW },
		h('span', { style: LABEL }, `${el.props.name || el.props.elementType}, lag:`),
		...choices.map(([layer, label, title]) => button(layer, h('span', null, swatch(layer), label), layer === current, () => choose(layer), title))
	)
}

export function ElementPanel() {
	const editor = useEditor()
	const el = useValue(
		'archimate.panelElement',
		() => {
			const s = editor.getOnlySelectedShape()
			return s?.type === ELEMENT_SHAPE ? s : null
		},
		[editor]
	)
	if (!el) return null
	const nested = editor.getShape(el.parentId)?.type === ELEMENT_SHAPE
	const rows = [hasLayerChoice(el.props.elementType) && layerRow(editor, el), ...(nested ? nestingRows(editor, el) : [])].filter(Boolean)
	if (!rows.length) return null
	return h('div', { style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation }, ...rows)
}

const NEST_STATUS = { ...STATUS, missing: ['mangler relasjon', '#d40000'] }

/** Nesting-relasjonen for et element som ligger i et annet: vis og bytt den. */
function nestingRows(editor, child) {
	const parent = editor.getShape(child.parentId)
	const current = child.meta?.nesting?.relType
	const status = nestingStatus(TABLE, parent.props.elementType, child.props.elementType, child.meta?.nesting)
	const [label, color] = NEST_STATUS[status] ?? STATUS.unknown
	const name = (s) => s.props.name || s.props.elementType
	const choices = nestingChoicesFor(editor, parent.id, [child.id])
	return [
		h('div', { key: 'nt', style: ROW },
			h('b', null, 'Nesting'),
			current && h('span', { title: tooltip(current, RELATION_INFO[current]) }, current),
			h('span', { style: { color } }, label)
		),
		h('div', { key: 'nc', style: ROW },
			h('span', { style: LABEL }, `${name(parent)} → ${name(child)}:`),
			...choices.map((c) =>
				button(c.relType, c.relType, c.relType === current, () => {
					editor.markHistoryStoppingPoint('archimate-nesting')
					setNesting(editor, [child.id], c.relType)
				}, tooltip(c.relType + (c.status === 'derived' ? ' (utledet)' : ''), RELATION_INFO[c.relType]))
			),
			button('out', 'Ta ut', false, () => {
				editor.markHistoryStoppingPoint('archimate-unnest')
				unnest(editor, [child.id])
			}, 'Flytt elementet ut av forelderen og fjern nesting-relasjonen')
		),
	]
}
