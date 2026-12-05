// Egenskaper for valgt relasjon, øverst på canvas: type, gyldighet og varianter
// (access-retning, influence-styrke, rettet association).
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h } from 'react'
import { RELATION_SHAPE, relationCheck, endpoints } from '../shapes/relationShape.js'
import { relationChoicesFor, changeRelation, nestingChoicesFor, setNesting, unnest } from '../actions.js'
import { ELEMENT_SHAPE } from '../shapes/elementShape.js'
import { nestingStatus } from '../model/nesting.js'
import TABLE from '../model/relationships.js'
import { ACCESS_TYPES, ACCESS_LABEL, INFLUENCE_STRENGTHS } from '../model/notation.js'
import { RELATION_INFO, tooltip } from '../model/descriptions.js'

const PANEL = {
	// Under vinduets dra-område i tldraw Desktop (40 px), som ellers fanger klikkene.
	position: 'absolute', top: 48, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center',
	flexDirection: 'column', gap: 4, background: '#fff', border: '1px solid #ccc', borderRadius: 8, padding: '5px 10px', fontFamily: 'Arial, sans-serif',
	fontSize: 12, pointerEvents: 'all', boxShadow: '0 1px 4px rgba(0,0,0,.15)', maxWidth: 'calc(100% - 480px)',
}
const ROW = { display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }
const LABEL = { color: '#666', fontSize: 11, marginRight: 2 }
const STATUS = { direct: ['direkte', '#2a7a2a'], derived: ['utledet', '#8a5a00'], invalid: ['ugyldig', '#d40000'], unknown: ['ukjent', '#666'] }

function button(key, label, active, onClick, title) {
	return h(
		'button',
		{
			key,
			title,
			onClick,
			style: {
				fontSize: 11, padding: '2px 6px', border: '1px solid #aaa', borderRadius: 4, cursor: 'pointer',
				background: active ? '#cfe3ff' : '#fff', fontWeight: active ? 'bold' : 'normal',
			},
		},
		label
	)
}

function variantControls(editor, rel) {
	const set = (props) => editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props })
	const p = rel.props
	if (p.relType === 'Access') {
		return ACCESS_TYPES.map((a) => button(a, ACCESS_LABEL[a], p.accessType === a, () => set({ accessType: a })))
	}
	if (p.relType === 'Influence') {
		return INFLUENCE_STRENGTHS.map((s) =>
			button(s || 'none', s || 'uspes.', p.strength === s, () => set({ strength: s }), s ? `Styrke ${s}` : 'Fortegn og styrke uspesifisert')
		)
	}
	if (p.relType === 'Association') {
		return [button('d', 'Rettet', p.directed, () => set({ directed: !p.directed }), 'Rettet association (halv pilspiss)')]
	}
	return []
}

const ROUTES = [
	['orthogonal', 'Ortogonal', 'Rette vinkler, rutes rundt elementer, med hopp der linjer krysser'],
	['straight', 'Rett', 'Rett linje mellom elementene (senter mot senter)'],
]

/** Linjeform. Rett linje har ingen knekkpunkter, så manuelle punkter fjernes ved bytte. */
function routeControls(editor, rel) {
	const choose = (route) => {
		if (route === rel.props.route) return
		editor.markHistoryStoppingPoint('archimate-route')
		editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props: { route, waypoints: [] } })
	}
	return [
		h('span', { key: 'sep', style: { ...LABEL, marginLeft: 6 } }, 'Linje:'),
		...ROUTES.map(([route, label, title]) => button(route, label, rel.props.route === route, () => choose(route), title)),
	]
}

/** Knapper for alle gyldige typer, i relasjonens retning og motsatt. */
function typeControls(editor, rel) {
	const ends = endpoints(editor, rel)
	if (!ends) return []
	const { source, target } = ends
	const fwd = relationChoicesFor(editor, source, target, rel.id)
	const back = relationChoicesFor(editor, target, source, rel.id)
	const name = (s) => s.props.name || s.props.elementType
	const hint = (c) => (c.status === 'derived' ? ' (utledet)' : '')
	const rows = [
		h('div', { key: 'f', style: ROW },
			h('span', { style: LABEL }, `${name(source)} → ${name(target)}:`),
			...fwd.map((c) => button(c.relType, c.relType, c.relType === rel.props.relType, () => changeRelation(editor, rel, c.relType), tooltip(c.relType + hint(c), RELATION_INFO[c.relType])))
		),
	]
	if (back.length) {
		rows.push(
			h('div', { key: 'b', style: ROW },
				h('span', { style: LABEL }, `Snu: ${name(target)} → ${name(source)}:`),
				...back.map((c) => button('b' + c.relType, c.relType, false, () => changeRelation(editor, rel, c.relType, true), tooltip(`Snu og bruk ${c.relType}${hint(c)}`, RELATION_INFO[c.relType])))
			)
		)
	}
	return rows
}

export function RelationPanel() {
	const editor = useEditor()
	const rel = useValue(
		'archimate.panelRelation',
		() => {
			const s = editor.getOnlySelectedShape()
			return s?.type === RELATION_SHAPE ? s : null
		},
		[editor]
	)
	const check = useValue('archimate.panelCheck', () => (rel ? relationCheck(editor, rel) : null), [editor, rel])
	// Bindingene kan endres (snuing) uten at shapen endres: les dem reaktivt.
	useValue('archimate.panelBindings', () => rel && editor.getBindingsFromShape(rel.id, 'archimate-rel').map((b) => b.props.terminal + b.toId).join(), [editor, rel])
	if (!rel) return null
	const [label, color] = STATUS[check.status] ?? STATUS.unknown
	return h(
		'div',
		{ style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('div', { style: ROW },
			h('b', { title: tooltip(rel.props.relType, RELATION_INFO[rel.props.relType]) }, rel.props.relType),
			h('span', { style: { color }, title: check.reason }, label),
			check.reason && h('span', { style: { color, fontSize: 11 } }, check.reason),
			...variantControls(editor, rel),
			...routeControls(editor, rel)
		),
		...typeControls(editor, rel)
	)
}

const NEST_STATUS = { ...STATUS, missing: ['mangler relasjon', '#d40000'] }

/** Panel for et markert element som ligger nestet i et annet: vis og bytt nesting-relasjonen. */
export function NestingPanel() {
	const editor = useEditor()
	const child = useValue(
		'archimate.panelNested',
		() => {
			const s = editor.getOnlySelectedShape()
			if (s?.type !== ELEMENT_SHAPE) return null
			return editor.getShape(s.parentId)?.type === ELEMENT_SHAPE ? s : null
		},
		[editor]
	)
	if (!child) return null
	const parent = editor.getShape(child.parentId)
	const current = child.meta?.nesting?.relType
	const status = nestingStatus(TABLE, parent.props.elementType, child.props.elementType, child.meta?.nesting)
	const [label, color] = NEST_STATUS[status] ?? STATUS.unknown
	const name = (s) => s.props.name || s.props.elementType
	const choices = nestingChoicesFor(editor, parent.id, [child.id])
	return h(
		'div',
		{ style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('div', { style: ROW },
			h('b', null, 'Nesting'),
			current && h('span', { title: tooltip(current, RELATION_INFO[current]) }, current),
			h('span', { style: { color } }, label)
		),
		h('div', { style: ROW },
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
		)
	)
}
