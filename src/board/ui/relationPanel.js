// Egenskaper for valgt relasjon, øverst på canvas: type, gyldighet og varianter
// (access-retning, influence-styrke, rettet association).
import { useEditor, useValue, stopEventPropagation } from 'tldraw'
import { createElement as h } from 'react'
import { RELATION_SHAPE, relationCheck } from '../shapes/relationShape.js'
import { ACCESS_TYPES, ACCESS_LABEL, INFLUENCE_STRENGTHS } from '../model/notation.js'

const PANEL = {
	position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center',
	gap: 6, background: '#fff', border: '1px solid #ccc', borderRadius: 8, padding: '5px 10px', fontFamily: 'Arial, sans-serif',
	fontSize: 12, pointerEvents: 'all', boxShadow: '0 1px 4px rgba(0,0,0,.15)', whiteSpace: 'nowrap',
}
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
	if (!rel) return null
	const [label, color] = STATUS[check.status] ?? STATUS.unknown
	return h(
		'div',
		{ style: PANEL, onPointerDown: stopEventPropagation, onWheel: stopEventPropagation },
		h('b', null, rel.props.relType),
		h('span', { style: { color }, title: check.reason }, label),
		...variantControls(editor, rel)
	)
}
